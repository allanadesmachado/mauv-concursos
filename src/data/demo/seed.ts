import type { CardGrade, KnowledgeLevel, PlanSettings, StudyState, UserProfile } from "@/domain/types";
import { addDays, toDateKey, weekdayOf } from "@/lib/date";
import { seededRandom, shuffle } from "@/lib/id";
import { QUESTIONS } from "./questions";
import { FLASHCARDS } from "./content";
import { buildDemoContests } from "./contests";
import {
  answerQuestion,
  claimMission,
  completeSession,
  ensureMissions,
  finishExam,
  logStudy,
  reviewCard,
} from "@/domain/engine";
import { generateSchedule } from "@/domain/planning/planner";
import { dailyKey, weeklyKey } from "@/domain/gamification/missions";
import { bossSet, BOSSES, pickQuestions, progressiveSet } from "@/domain/exams/catalog";

export const STATE_VERSION = 1;

export const DEFAULT_NOTIFICATIONS = { dailyReminder: true, reviewAlerts: true, weeklyReport: true, achievements: true };

export function emptyState(): StudyState {
  return {
    version: STATE_VERSION,
    isDemo: false,
    onboarded: false,
    user: null,
    contests: [],
    plan: null,
    sessions: [],
    attempts: [],
    studyLogs: [],
    cardStates: {},
    cardReviews: [],
    examAttempts: [],
    missions: {},
    xpLedger: [],
    achievements: {},
    joinedSeasons: [],
    favorites: { questions: [], cards: [], topics: [] },
    readingHistory: [],
  };
}

/**
 * Probabilidade de acerto da estudante fictícia por assunto, evoluindo ao longo
 * das semanas (t de 0 a 1). Assim, os gráficos mostram uma história plausível.
 */
const SKILL: Record<string, [number, number]> = {
  "port-interp": [0.45, 0.85],
  "port-conc": [0.55, 0.65],
  "port-crase": [0.65, 0.75],
  "port-pont": [0.45, 0.7],
  "port-reg": [0.6, 0.65],
  "const-princ": [0.75, 0.85],
  "const-dir": [0.7, 0.82],
  "const-rem": [0.6, 0.75],
  "const-org": [0.7, 0.75],
  "const-adm": [0.7, 0.8],
  "adm-princ": [0.65, 0.75],
  "adm-atos": [0.3, 0.4],
  "adm-poderes": [0.55, 0.65],
  "adm-agentes": [0.7, 0.75],
  "rlm-prop": [0.55, 0.7],
  "rlm-equiv": [0.4, 0.5],
  "rlm-porc": [0.7, 0.8],
  "rlm-comb": [0.45, 0.55],
  "info-seg": [0.8, 0.9],
  "info-redes": [0.8, 0.9],
  "info-plan": [0.75, 0.85],
  "info-so": [0.8, 0.85],
  "admpub-modelos": [0.5, 0.65],
  "admpub-plan": [0.55, 0.65],
};

/** Assuntos que a estudante ainda não praticou (aparecem como "nunca estudados"). */
const NEVER_PRACTICED = new Set(["adm-licit", "admpub-gov", "admpub-qual"]);

export const DEMO_PLAN: PlanSettings = {
  minutesPerDay: 150,
  weekdays: [1, 2, 3, 4, 5, 6],
  contestIds: ["demo-tre", "demo-agencia"],
  prioritySubjectIds: ["adm"],
  knowledge: { port: 3, const: 3, adm: 2, rlm: 2, info: 4, admpub: 1 } as Record<string, KnowledgeLevel>,
  blockMinutes: 50,
};

export function buildDemoState(now = new Date()): StudyState {
  const rand = seededRandom(20261204);
  const today = toDateKey(now);
  const DAYS = 28;
  const start = addDays(today, -DAYS);
  const state = emptyState();
  const user: UserProfile = {
    name: "Ana Beatriz",
    email: "ana.demo@mauv.app",
    avatarColor: "#A982A8",
    goal: "primeira-aprovacao",
    areas: ["tribunais", "administrativa"],
    createdAt: new Date(`${start}T09:00:00`).toISOString(),
    notifications: { ...DEFAULT_NOTIFICATIONS },
  };
  state.user = user;
  state.isDemo = true;
  state.onboarded = true;
  state.contests = buildDemoContests(now);
  state.plan = DEMO_PLAN;
  state.sessions = generateSchedule(state, DEMO_PLAN, start, DAYS + 14);

  const byTopic = new Map<string, string[]>();
  for (const q of QUESTIONS) byTopic.set(q.topicId, [...(byTopic.get(q.topicId) ?? []), q.id]);
  const cursor = new Map<string, number>();
  const skill = (topicId: string, t: number) => {
    const [a, b] = SKILL[topicId] ?? [0.5, 0.6];
    return a + (b - a) * t;
  };
  const answerFor = (qid: string, topicId: string, t: number) => {
    const q = QUESTIONS.find((x) => x.id === qid)!;
    if (rand() < skill(topicId, t)) return q.answerId;
    const wrong = q.options.filter((o) => o.id !== q.answerId);
    return wrong[Math.floor(rand() * wrong.length)].id;
  };
  const nextQuestions = (topicId: string, n: number) => {
    const pool = byTopic.get(topicId) ?? [];
    const out: string[] = [];
    for (let i = 0; i < n && pool.length; i++) {
      const c = cursor.get(topicId) ?? 0;
      out.push(pool[c % pool.length]);
      cursor.set(topicId, c + 1);
    }
    return out;
  };

  for (let d = 0; d < DAYS; d++) {
    const day = addDays(start, d);
    const t = d / DAYS;
    const isYesterday = d === DAYS - 1;
    const forcedActive = d >= DAYS - 9; // sequência recente
    const active = forcedActive || rand() < (weekdayOf(day) === 0 ? 0.3 : 0.82);
    let minute = 0;
    const at = () => new Date(`${day}T19:00:00`).getTime() + (minute += 2) * 60_000;
    const iso = () => new Date(at()).toISOString();
    ensureMissions(state, day);

    if (!active) {
      state.sessions.filter((s) => s.date === day).forEach((s) => (s.status = "perdida"));
      continue;
    }

    // Ontem: só revisou flashcards (as sessões ficaram pendentes para o replanejamento).
    if (!isYesterday) {
      for (const s of state.sessions.filter((x) => x.date === day).sort((a, b) => a.order - b.order)) {
        if (rand() > 0.85) {
          s.status = "perdida";
          continue;
        }
        if (!NEVER_PRACTICED.has(s.topicId)) {
          const n = s.type === "questoes" ? 6 : 3;
          for (const qid of nextQuestions(s.topicId, n)) answerQuestion(state, qid, answerFor(qid, s.topicId, t), iso());
        }
        if (rand() < 0.35) logStudy(state, { subjectId: s.subjectId, topicId: s.topicId, minutes: s.minutes, at: iso(), sessionId: s.id });
        completeSession(state, s.id, iso());
      }
    }

    // Flashcards: revisa os vencidos e alguns novos.
    const due = FLASHCARDS.filter((c) => state.cardStates[c.id]?.due && state.cardStates[c.id].due <= day);
    const fresh = shuffle(FLASHCARDS.filter((c) => !state.cardStates[c.id]), rand).slice(0, 3);
    for (const c of [...due, ...fresh].slice(0, 10)) {
      const p = skill(c.topicId, t);
      const r = rand();
      const grade: CardGrade = r < p - 0.15 ? "sabia" : r < p + 0.1 ? "dificil" : "nao-sabia";
      reviewCard(state, c.id, grade, iso());
    }

    // Eventos especiais da história.
    if (d === DAYS - 12) {
      const qs = pickQuestions(QUESTIONS.filter((q) => !NEVER_PRACTICED.has(q.topicId) && ["port", "const", "adm", "rlm", "info"].includes(q.subjectId)), 15, rand);
      const answers = Object.fromEntries(qs.map((q) => [q.id, answerFor(q.id, q.topicId, t)]));
      finishExam(state, {
        kind: "simulado",
        templateId: "personalizado",
        title: "Simulado misto · Tribunal Exemplo",
        questionIds: qs.map((q) => q.id),
        answers,
        flagged: [],
        durationLimitSec: 1800,
        startedAt: new Date(at() - 26 * 60_000).toISOString(),
        finishedAt: iso(),
        timeUsedSec: 26 * 60 + 40,
      });
    }
    if (d === DAYS - 20 || d === DAYS - 8 || d === DAYS - 3) {
      const qs = d === DAYS - 8 ? progressiveSet(9, rand) : pickQuestions(QUESTIONS.filter((q) => !NEVER_PRACTICED.has(q.topicId)), 5, rand);
      finishExam(state, {
        kind: "batalha",
        templateId: d === DAYS - 8 ? "progressiva" : "rapida",
        title: d === DAYS - 8 ? "Dificuldade progressiva" : "Batalha de 5 questões",
        questionIds: qs.map((q) => q.id),
        answers: Object.fromEntries(qs.map((q) => [q.id, answerFor(q.id, q.topicId, t)])),
        flagged: [],
        startedAt: new Date(at() - 6 * 60_000).toISOString(),
        finishedAt: iso(),
        timeUsedSec: 5 * 60 + 12,
      });
    }
    if (d === DAYS - 6) {
      const boss = BOSSES[0];
      const qs = bossSet(boss, rand);
      finishExam(state, {
        kind: "chefe",
        templateId: boss.id,
        title: boss.name,
        questionIds: qs.map((q) => q.id),
        answers: Object.fromEntries(qs.map((q) => [q.id, answerFor(q.id, q.topicId, Math.max(0, t - 0.25))])),
        flagged: [],
        durationLimitSec: boss.durationSec,
        startedAt: new Date(at() - 28 * 60_000).toISOString(),
        finishedAt: iso(),
        timeUsedSec: 27 * 60 + 5,
      });
    }

    // Fim do dia: resgata missões concluídas.
    for (const m of [...(state.missions[dailyKey(day)] ?? []), ...(state.missions[weeklyKey(day)] ?? [])]) {
      claimMission(state, m.id, iso());
    }
  }

  state.joinedSeasons = ["port-30"];
  state.favorites = { questions: ["q-adm-04", "q-rlm-06"], cards: ["fc-adm-1", "fc-adm-2"], topics: ["adm-atos"] };
  ensureMissions(state, today);
  return state;
}
