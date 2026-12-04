import type { ISODate, Mission, MissionGoal, MissionStatus, StudyState } from "../types";
import { addDays, startOfWeek, toDateKey } from "@/lib/date";
import { getSubject, getTopic, SUBJECTS } from "@/data/demo/subjects";
import { computeTopicMastery } from "../learning/mastery";
import { relevantSubjectIds } from "../planning/planner";

/**
 * MISSÕES
 * São geradas uma vez por período (dia/semana) e guardadas no estado, para não
 * mudarem enquanto o aluno estuda. O progresso é sempre calculado a partir da
 * atividade real registrada — o aluno não precisa "marcar" nada manualmente.
 */

export function dailyKey(today: ISODate): string {
  return `d:${today}`;
}
export function weeklyKey(today: ISODate): string {
  return `w:${startOfWeek(today)}`;
}

/** Assunto mais fraco entre os relevantes (com prioridade para os já iniciados). */
export function weakestTopic(state: StudyState, today: ISODate): string | undefined {
  const subjects = relevantSubjectIds(state);
  let best: { id: string; score: number } | undefined;
  for (const sid of subjects) {
    for (const t of getSubject(sid).topics) {
      const m = computeTopicMastery(t.id, state.attempts, today);
      const score = (m.attempts === 0 ? 55 : m.mastery) - t.importance * 6;
      if (!best || score < best.score) best = { id: t.id, score };
    }
  }
  return best?.id;
}

export function generateDailyMissions(state: StudyState, today: ISODate): Mission[] {
  const periodKey = today;
  const todays = state.sessions.filter((s) => s.date === today && s.status !== "perdida").sort((a, b) => a.order - b.order);
  const focusSubjectId = todays[0]?.subjectId ?? relevantSubjectIds(state)[0] ?? SUBJECTS[0].id;
  const weakTopicId = weakestTopic(state, today) ?? getSubject(focusSubjectId).topics[0].id;
  const weakTopic = getTopic(weakTopicId);
  const focus = getSubject(focusSubjectId);

  const missions: Mission[] = [
    {
      id: `${periodKey}:estudo`,
      period: "diaria",
      periodKey,
      title: `Estudar 30 minutos de ${focus.short}`,
      description: `Use o modo foco do Centro de Estudos. ${todays.length ? "É a primeira disciplina do seu cronograma de hoje." : "Disciplina prioritária nos seus concursos."}`,
      category: "estudo",
      subjectId: focus.id,
      estimatedMinutes: 30,
      xp: 25,
      goal: { kind: "minutos", target: 30, subjectId: focus.id },
    },
    {
      id: `${periodKey}:questoes`,
      period: "diaria",
      periodKey,
      title: `Resolver 10 questões de ${weakTopic.name}`,
      description: "Assunto com maior potencial de evolução segundo seu desempenho recente.",
      category: "questoes",
      subjectId: weakTopic.subjectId,
      estimatedMinutes: 20,
      xp: 30,
      goal: { kind: "questoes", target: 10, topicId: weakTopic.id, subjectId: weakTopic.subjectId },
    },
    {
      id: `${periodKey}:flashcards`,
      period: "diaria",
      periodKey,
      title: "Revisar 10 flashcards",
      description: "A revisão espaçada consolida a memória de longo prazo.",
      category: "revisao",
      estimatedMinutes: 10,
      xp: 20,
      goal: { kind: "flashcards", target: 10 },
    },
    {
      id: `${periodKey}:batalha`,
      period: "diaria",
      periodKey,
      title: "Completar uma batalha de conhecimento",
      description: "Desafio rápido para ativar a memória. Qualquer formato vale.",
      category: "batalha",
      estimatedMinutes: 8,
      xp: 20,
      goal: { kind: "exame", target: 1, examKind: "batalha" },
    },
  ];
  return missions;
}

export function generateWeeklyMissions(state: StudyState, today: ISODate): Mission[] {
  const periodKey = startOfWeek(today);
  const subjects = relevantSubjectIds(state);
  const blockSubject = getSubject(subjects.includes("adm") ? "adm" : subjects[0] ?? "port");
  return [
    {
      id: `${periodKey}:simulado`,
      period: "semanal",
      periodKey,
      title: "Fazer um simulado",
      description: "Treine tempo de prova e visão de conjunto.",
      category: "simulado",
      estimatedMinutes: 40,
      xp: 100,
      goal: { kind: "exame", target: 1, examKind: "simulado" },
    },
    {
      id: `${periodKey}:sessoes`,
      period: "semanal",
      periodKey,
      title: "Concluir 5 sessões do cronograma",
      description: "Consistência vale mais do que maratonas.",
      category: "estudo",
      estimatedMinutes: 250,
      xp: 70,
      goal: { kind: "sessoes", target: 5 },
    },
    {
      id: `${periodKey}:bloco`,
      period: "semanal",
      periodKey,
      title: `Completar um bloco de ${blockSubject.short}`,
      description: `Conclua 2 sessões de ${blockSubject.name} nesta semana.`,
      category: "estudo",
      subjectId: blockSubject.id,
      estimatedMinutes: 100,
      xp: 50,
      goal: { kind: "sessoes", target: 2, subjectId: blockSubject.id },
    },
    {
      id: `${periodKey}:acertos`,
      period: "semanal",
      periodKey,
      title: "Acertar 50 questões",
      description: "Some acertos no banco, em batalhas, simulados e chefes.",
      category: "questoes",
      estimatedMinutes: 120,
      xp: 80,
      goal: { kind: "acertos", target: 50 },
    },
  ];
}

function periodRange(m: Mission): { from: ISODate; to: ISODate } {
  if (m.period === "diaria") return { from: m.periodKey, to: m.periodKey };
  return { from: m.periodKey, to: addDays(m.periodKey, 6) };
}

function inRange(iso: string, r: { from: ISODate; to: ISODate }) {
  const d = toDateKey(iso);
  return d >= r.from && d <= r.to;
}

export function missionProgress(state: StudyState, m: Mission): number {
  const r = periodRange(m);
  const g: MissionGoal = m.goal;
  switch (g.kind) {
    case "questoes":
      return state.attempts.filter(
        (a) => inRange(a.at, r) && (!g.subjectId || a.subjectId === g.subjectId) && (!g.topicId || a.topicId === g.topicId),
      ).length;
    case "acertos":
      return state.attempts.filter((a) => a.correct && inRange(a.at, r) && (!g.subjectId || a.subjectId === g.subjectId)).length;
    case "minutos":
      return state.studyLogs
        .filter((l) => inRange(l.at, r) && (!g.subjectId || l.subjectId === g.subjectId))
        .reduce((s, l) => s + l.minutes, 0);
    case "flashcards":
      return state.cardReviews.filter((c) => inRange(c.at, r)).length;
    case "sessoes":
      return state.sessions.filter(
        (s) => s.status === "concluida" && s.date >= r.from && s.date <= r.to && (!g.subjectId || s.subjectId === g.subjectId),
      ).length;
    case "exame":
      return state.examAttempts.filter((e) => e.kind === g.examKind && inRange(e.finishedAt, r)).length;
  }
}

export function missionStatus(state: StudyState, m: Mission): MissionStatus {
  if (m.completedAt) return "concluida";
  if (missionProgress(state, m) >= m.goal.target) return "pronta";
  if (m.startedAt) return "em-andamento";
  return "disponivel";
}

/** Para onde o botão "Iniciar" leva o aluno. */
export function missionHref(m: Mission): string {
  const g = m.goal;
  switch (g.kind) {
    case "questoes":
    case "acertos":
      return `/questoes${g.subjectId ? `?disciplina=${g.subjectId}` : ""}${"topicId" in g && g.topicId ? `&assunto=${g.topicId}` : ""}`;
    case "minutos":
      return `/estudar?foco=${g.subjectId ?? ""}`;
    case "flashcards":
      return "/revisoes";
    case "sessoes":
      return "/planejamento";
    case "exame":
      return g.examKind === "simulado" ? "/simulados" : "/quest?aba=batalhas";
  }
}
