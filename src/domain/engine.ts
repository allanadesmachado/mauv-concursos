import type {
  AttemptSource,
  CardGrade,
  ExamAttempt,
  Mission,
  PlanSettings,
  QuestionAttempt,
  StudyState,
  XpEntry,
} from "./types";
import { addDays, toDateKey } from "@/lib/date";
import { uid } from "@/lib/id";
import { getQuestion } from "@/data/demo/questions";
import { computeTopicMastery, type MasteryBand } from "./learning/mastery";
import { newCardState, scheduleCard } from "./learning/spaced-repetition";
import { grantXp, STREAK_MILESTONES, totalXp } from "./gamification/xp";
import { activeDays, currentStreak } from "./gamification/streak";
import { ACHIEVEMENTS } from "./gamification/achievements";
import { levelForXp, type Level } from "./gamification/levels";
import {
  dailyKey,
  generateDailyMissions,
  generateWeeklyMissions,
  missionProgress,
  weeklyKey,
} from "./gamification/missions";
import { BOSSES } from "./exams/catalog";
import { applyReplan, generateSchedule, type ReplanPreview } from "./planning/planner";

/**
 * MOTOR DE REGRAS
 * Cada ação do aluno passa por uma função daqui. As funções recebem uma cópia
 * do estado (que podem alterar) e devolvem o que aconteceu: XP ganho,
 * conquistas desbloqueadas e mudança de nível. A interface só exibe o resultado.
 */

export interface Outcome {
  xp: XpEntry[];
  unlocked: string[];
  levelUp?: Level;
}

const BAND_RANK: Record<MasteryBand, number> = { nunca: 0, iniciando: 1, progresso: 2, dominado: 3 };

function begin(state: StudyState) {
  return { ledgerStart: state.xpLedger.length, levelBefore: levelForXp(totalXp(state)).level, unlockedBefore: new Set(Object.keys(state.achievements)) };
}

function finish(state: StudyState, ctx: ReturnType<typeof begin>, at: string): Outcome {
  postProcess(state, at);
  const levelAfter = levelForXp(totalXp(state)).level;
  return {
    xp: state.xpLedger.slice(ctx.ledgerStart),
    unlocked: Object.keys(state.achievements).filter((id) => !ctx.unlockedBefore.has(id)),
    levelUp: levelAfter.index > ctx.levelBefore.index ? levelAfter : undefined,
  };
}

/** Verificações que valem para qualquer ação: marcos de sequência e conquistas. */
export function postProcess(state: StudyState, at: string) {
  const today = toDateKey(at);
  const days = activeDays(state);
  const streak = currentStreak(days, today);
  if (streak > 0) {
    const start = addDays(days.has(today) ? today : addDays(today, -1), -(streak - 1));
    for (const [m, amount] of Object.entries(STREAK_MILESTONES)) {
      if (streak >= Number(m)) {
        grantXp(state, "sequencia-marco", `sequencia:${m}:${start}`, at, { amount, label: `Sequência de ${m} dias` });
      }
    }
  }
  for (const a of ACHIEVEMENTS) {
    if (state.achievements[a.id]) continue;
    const p = a.progress(state, today);
    if (p.current >= p.target) {
      state.achievements[a.id] = at;
      grantXp(state, "conquista-desbloqueada", `conquista:${a.id}`, at, { label: `Conquista: ${a.name}` });
    }
  }
}

function recordAttempt(state: StudyState, questionId: string, selectedId: string, source: AttemptSource, at: string): QuestionAttempt {
  const q = getQuestion(questionId);
  const today = toDateKey(at);
  const before = computeTopicMastery(q.topicId, state.attempts, today);
  const previous = [...state.attempts].reverse().find((a) => a.questionId === questionId);
  const attempt: QuestionAttempt = {
    id: uid("att"),
    questionId,
    subjectId: q.subjectId,
    topicId: q.topicId,
    selectedId,
    correct: selectedId === q.answerId,
    at,
    source,
  };
  state.attempts.push(attempt);

  // Recuperar um erro vale mais do que acertar de primeira.
  if (attempt.correct && previous && !previous.correct) {
    grantXp(state, "erro-recuperado", `recuperado:${previous.id}`, at);
  }
  // Subir de faixa de domínio é recompensado uma vez por faixa e assunto.
  const after = computeTopicMastery(q.topicId, state.attempts, today);
  if (source !== "diagnostico" && BAND_RANK[after.band] > BAND_RANK[before.band] && BAND_RANK[after.band] >= 2) {
    grantXp(state, "dominio-evoluiu", `dominio:${q.topicId}:${after.band}`, at, {
      label: after.band === "dominado" ? "Assunto dominado" : "Domínio em progresso",
    });
  }
  return attempt;
}

export function answerQuestion(state: StudyState, questionId: string, selectedId: string, at: string) {
  const ctx = begin(state);
  const attempt = recordAttempt(state, questionId, selectedId, "banco", at);
  const key = `questao:${questionId}:${toDateKey(at)}`;
  grantXp(state, attempt.correct ? "questao-acerto" : "questao-erro", key, at);
  return { attempt, outcome: finish(state, ctx, at) };
}

export function finishExam(state: StudyState, exam: Omit<ExamAttempt, "correct" | "id"> & { id?: string }) {
  const at = exam.finishedAt;
  const ctx = begin(state);
  let correct = 0;
  for (const qid of exam.questionIds) {
    const sel = exam.answers[qid];
    if (!sel) continue;
    const source: AttemptSource = exam.kind;
    if (recordAttempt(state, qid, sel, source, at).correct) correct++;
  }
  const record: ExamAttempt = { ...exam, id: exam.id ?? uid("exam"), correct };
  state.examAttempts.push(record);
  const score = exam.questionIds.length ? correct / exam.questionIds.length : 0;
  const key = `exame:${record.id}`;
  if (exam.kind === "diagnostico") {
    // Avaliação inicial: alimenta o domínio, mas não gera XP.
  } else if (exam.kind === "simulado") {
    grantXp(state, "simulado-concluido", key, at, { amount: 60 + correct * 2 });
  } else if (exam.kind === "batalha") {
    grantXp(state, "batalha-concluida", key, at, { amount: 20 + Math.round(score * 30), label: record.title });
  } else {
    grantXp(state, "chefe-concluido", key, at, { label: record.title });
    const boss = BOSSES.find((b) => b.id === exam.templateId);
    if (boss && score >= boss.winThreshold) {
      grantXp(state, "chefe-vencido", `chefe-vitoria:${boss.id}`, at, { label: `Vitória: ${boss.name}` });
    }
  }
  return { exam: record, outcome: finish(state, ctx, at) };
}

export function reviewCard(state: StudyState, cardId: string, grade: CardGrade, at: string): Outcome {
  const ctx = begin(state);
  const today = toDateKey(at);
  const prev = state.cardStates[cardId];
  const onTime = !!prev && prev.due === today;
  state.cardStates[cardId] = scheduleCard(prev ?? newCardState(cardId, today), grade, today, at);
  state.cardReviews.push({ id: uid("rev"), cardId, grade, at });
  grantXp(state, "flashcard-revisado", `flashcard:${cardId}:${today}`, at);
  if (onTime) grantXp(state, "revisao-em-dia", `flashcard-em-dia:${cardId}:${today}`, at);
  return finish(state, ctx, at);
}

export function logStudy(
  state: StudyState,
  input: { subjectId: string; topicId?: string; minutes: number; at: string; sessionId?: string },
): Outcome {
  const ctx = begin(state);
  const minutes = Math.max(1, Math.round(input.minutes));
  const log = { id: uid("log"), ...input, minutes };
  state.studyLogs.push(log);
  state.readingHistory = [
    ...(input.topicId ? [{ topicId: input.topicId, at: input.at }] : []),
    ...state.readingHistory,
  ].slice(0, 30);
  grantXp(state, "estudo-foco", `foco:${log.id}`, input.at, { amount: Math.floor(minutes / 2) });
  return finish(state, ctx, input.at);
}

export function completeSession(state: StudyState, sessionId: string, at: string): Outcome {
  const ctx = begin(state);
  const s = state.sessions.find((x) => x.id === sessionId);
  if (!s || s.status === "concluida") return finish(state, ctx, at);
  s.status = "concluida";
  // Se o aluno não registrou foco nesta sessão, registramos o tempo planejado (sem XP de foco: evita duplicidade).
  const logged = state.studyLogs.some((l) => l.sessionId === s.id);
  if (!logged) {
    state.studyLogs.push({ id: uid("log"), subjectId: s.subjectId, topicId: s.topicId, minutes: s.minutes, at, sessionId: s.id });
  }
  grantXp(state, "sessao-concluida", `sessao:${s.id}`, at);
  return finish(state, ctx, at);
}

export function undoSession(state: StudyState, sessionId: string) {
  const s = state.sessions.find((x) => x.id === sessionId);
  if (!s || s.status !== "concluida") return;
  s.status = "planejada";
  state.xpLedger = state.xpLedger.filter((e) => e.key !== `sessao:${s.id}`);
  state.studyLogs = state.studyLogs.filter((l) => !(l.sessionId === s.id && !state.xpLedger.some((e) => e.key === `foco:${l.id}`)));
}

export function ensureMissions(state: StudyState, today: string) {
  const dk = dailyKey(today);
  const wk = weeklyKey(today);
  if (!state.missions[dk]) state.missions[dk] = generateDailyMissions(state, today);
  if (!state.missions[wk]) state.missions[wk] = generateWeeklyMissions(state, today);
}

function findMission(state: StudyState, id: string): Mission | undefined {
  for (const list of Object.values(state.missions)) {
    const m = list.find((x) => x.id === id);
    if (m) return m;
  }
}

export function startMission(state: StudyState, id: string, at: string) {
  const m = findMission(state, id);
  if (m && !m.startedAt) m.startedAt = at;
}

export function claimMission(state: StudyState, id: string, at: string): Outcome | null {
  const m = findMission(state, id);
  if (!m || m.completedAt) return null;
  if (missionProgress(state, m) < m.goal.target) return null;
  const ctx = begin(state);
  m.completedAt = at;
  grantXp(state, "missao-concluida", `missao:${m.id}`, at, { amount: m.xp, label: `Missão: ${m.title}` });
  return finish(state, ctx, at);
}

/** Cria (ou recria) o cronograma a partir de hoje, preservando o histórico passado. */
export function buildPlan(state: StudyState, settings: PlanSettings, today: string) {
  state.plan = settings;
  const kept = state.sessions.filter((s) => s.date < today || s.status === "concluida");
  state.sessions = [...kept, ...generateSchedule(state, settings, today, 14)];
}

export function replan(state: StudyState, preview: ReplanPreview) {
  state.sessions = applyReplan(state.sessions, preview);
}
