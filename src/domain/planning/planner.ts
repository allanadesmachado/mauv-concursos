import type { CardState, ISODate, PlanSettings, SessionType, StudySession, StudyState } from "../types";
import { addDays, weekdayOf } from "@/lib/date";
import { uid } from "@/lib/id";
import { getSubject, SUBJECTS } from "@/data/demo/subjects";
import { computeSubjectMastery, computeTopicMastery } from "../learning/mastery";

/**
 * PLANEJADOR DE ESTUDOS
 * Distribui blocos de estudo considerando: peso da disciplina nos concursos,
 * nível de conhecimento informado, domínio medido, prioridades e revisões pendentes.
 */

export function relevantSubjectIds(state: Pick<StudyState, "plan" | "contests">): string[] {
  const ids = new Set<string>();
  const contestIds = state.plan?.contestIds?.length
    ? state.plan.contestIds
    : state.contests.filter((c) => c.favorite).map((c) => c.id);
  for (const c of state.contests) if (contestIds.includes(c.id)) c.subjects.forEach((s) => ids.add(s.subjectId));
  state.plan?.prioritySubjectIds.forEach((s) => ids.add(s));
  if (ids.size === 0) SUBJECTS.forEach((s) => ids.add(s.id));
  return [...ids];
}

export interface SubjectPriority {
  subjectId: string;
  score: number;
  weight: number;
  mastery: number;
  reasons: string[];
  topicIds: string[];
}

export function subjectPriorities(state: StudyState, settings: PlanSettings, today: ISODate): SubjectPriority[] {
  const weights = new Map<string, number>();
  const topics = new Map<string, Set<string>>();
  for (const c of state.contests) {
    if (!settings.contestIds.includes(c.id)) continue;
    for (const cs of c.subjects) {
      weights.set(cs.subjectId, (weights.get(cs.subjectId) ?? 0) + cs.weight);
      const set = topics.get(cs.subjectId) ?? new Set<string>();
      cs.topicIds.forEach((t) => set.add(t));
      topics.set(cs.subjectId, set);
    }
  }
  for (const sid of settings.prioritySubjectIds) if (!weights.has(sid)) weights.set(sid, 10);
  if (weights.size === 0) SUBJECTS.forEach((s) => weights.set(s.id, 10));

  return [...weights.entries()]
    .map(([subjectId, weight]) => {
      const subject = getSubject(subjectId);
      const mastery = computeSubjectMastery(subject, state.attempts, today).mastery;
      const knowledge = settings.knowledge[subjectId] ?? 3;
      const priority = settings.prioritySubjectIds.includes(subjectId);
      const reasons: string[] = [`Peso ${weight} nos concursos selecionados`];
      if (knowledge <= 2) reasons.push("Você indicou conhecimento inicial");
      if (mastery < 50) reasons.push(`Domínio atual de ${mastery}%`);
      if (priority) reasons.push("Marcada como prioritária");
      const score =
        weight * (1 + ((5 - knowledge) / 4) * 0.6) * (1 + ((100 - mastery) / 100) * 0.6) * (priority ? 1.4 : 1);
      const topicIds = topics.get(subjectId)?.size ? [...topics.get(subjectId)!] : subject.topics.map((t) => t.id);
      return { subjectId, score, weight, mastery, reasons, topicIds };
    })
    .sort((a, b) => b.score - a.score);
}

function topicsNeedingReview(state: StudyState, topicIds: string[], today: ISODate): string[] {
  return topicIds.filter((t) => computeTopicMastery(t, state.attempts, today).needsReview);
}

export function dueCardCount(cardStates: Record<string, CardState>, today: ISODate): number {
  return Object.values(cardStates).filter((c) => c.due <= today).length;
}

/**
 * Gera o cronograma de `days` dias a partir de `from`. Sessões já concluídas ou
 * perdidas antes de `from` são preservadas por quem chama esta função.
 */
export function generateSchedule(state: StudyState, settings: PlanSettings, from: ISODate, days = 14): StudySession[] {
  const priorities = subjectPriorities(state, settings, from);
  if (priorities.length === 0) return [];
  const allocated = new Map<string, number>(priorities.map((p) => [p.subjectId, 0]));
  const topicCursor = new Map<string, number>();
  const orderedTopics = new Map<string, string[]>(
    priorities.map((p) => [
      p.subjectId,
      [...p.topicIds].sort((a, b) => {
        const ma = computeTopicMastery(a, state.attempts, from);
        const mb = computeTopicMastery(b, state.attempts, from);
        return ma.mastery - mb.mastery;
      }),
    ]),
  );
  const reviewTopics = priorities.flatMap((p) => topicsNeedingReview(state, p.topicIds, from));
  const hasDueCards = dueCardCount(state.cardStates, from) > 0;
  let reviewIdx = 0;

  const sessions: StudySession[] = [];
  const block = Math.max(25, settings.blockMinutes);

  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    if (!settings.weekdays.includes(weekdayOf(date))) continue;
    let remaining = settings.minutesPerDay;
    let order = 0;
    let lastSubject: string | undefined;

    // Um bloco curto de revisão por dia quando há algo para revisar.
    if ((reviewTopics.length > 0 || hasDueCards) && remaining >= block + 15) {
      const topicId = reviewTopics.length ? reviewTopics[reviewIdx++ % reviewTopics.length] : orderedTopics.get(priorities[0].subjectId)![0];
      const subjectId = getSubjectIdOfTopic(topicId);
      sessions.push(makeSession(date, subjectId, topicId, "revisao", 20, order++));
      remaining -= 20;
    }

    while (remaining >= 25) {
      const minutes = Math.min(block, remaining);
      const candidates = priorities.filter((p) => p.subjectId !== lastSubject || priorities.length === 1);
      const pick = candidates.reduce((best, p) =>
        allocated.get(p.subjectId)! / p.score < allocated.get(best.subjectId)! / best.score ? p : best,
      );
      const list = orderedTopics.get(pick.subjectId)!;
      const cursor = topicCursor.get(pick.subjectId) ?? 0;
      const topicId = list[cursor % list.length];
      topicCursor.set(pick.subjectId, cursor + 1);
      const tm = computeTopicMastery(topicId, state.attempts, from);
      const type: SessionType = tm.attempts === 0 || (cursor % 2 === 0 && tm.mastery < 60) ? "teoria" : "questoes";
      sessions.push(makeSession(date, pick.subjectId, topicId, type, minutes, order++));
      allocated.set(pick.subjectId, allocated.get(pick.subjectId)! + minutes);
      remaining -= minutes;
      lastSubject = pick.subjectId;
    }
  }
  return sessions;
}

function getSubjectIdOfTopic(topicId: string): string {
  return SUBJECTS.find((s) => s.topics.some((t) => t.id === topicId))!.id;
}

function makeSession(date: ISODate, subjectId: string, topicId: string, type: SessionType, minutes: number, order: number): StudySession {
  return { id: uid("ses"), date, subjectId, topicId, type, minutes, status: "planejada", order };
}

// ---------------- Replanejamento ----------------

export interface ReplanMove {
  sessionId: string;
  fromDate: ISODate;
  toDate: ISODate;
}

export interface ReplanPreview {
  moves: ReplanMove[];
  unplaced: string[];
  missedIds: string[];
}

/**
 * Redistribui sessões perdidas nos próximos dias de estudo, respeitando a
 * capacidade diária (com tolerância de um bloco extra) e evitando repetir a
 * mesma disciplina no mesmo dia quando possível.
 */
export function previewReplan(
  sessions: StudySession[],
  settings: PlanSettings,
  missedIds: string[],
  startFrom: ISODate,
  horizonDays = 10,
): ReplanPreview {
  const load = new Map<ISODate, number>();
  const subjectsOnDay = new Map<ISODate, Set<string>>();
  for (const s of sessions) {
    if (s.status !== "planejada" || missedIds.includes(s.id)) continue;
    load.set(s.date, (load.get(s.date) ?? 0) + s.minutes);
    const set = subjectsOnDay.get(s.date) ?? new Set();
    set.add(s.subjectId);
    subjectsOnDay.set(s.date, set);
  }
  const studyDays: ISODate[] = [];
  for (let i = 0; i < horizonDays; i++) {
    const d = addDays(startFrom, i);
    if (settings.weekdays.includes(weekdayOf(d))) studyDays.push(d);
  }
  const moves: ReplanMove[] = [];
  const unplaced: string[] = [];
  const tolerance = settings.blockMinutes;

  for (const id of missedIds) {
    const s = sessions.find((x) => x.id === id);
    if (!s) continue;
    const fits = (d: ISODate, extra: number) => (load.get(d) ?? 0) + s.minutes <= settings.minutesPerDay + extra;
    const target =
      studyDays.find((d) => fits(d, 0) && !subjectsOnDay.get(d)?.has(s.subjectId)) ??
      studyDays.find((d) => fits(d, 0)) ??
      studyDays.find((d) => fits(d, tolerance));
    if (!target) {
      unplaced.push(id);
      continue;
    }
    moves.push({ sessionId: id, fromDate: s.date, toDate: target });
    load.set(target, (load.get(target) ?? 0) + s.minutes);
    const set = subjectsOnDay.get(target) ?? new Set();
    set.add(s.subjectId);
    subjectsOnDay.set(target, set);
  }
  return { moves, unplaced, missedIds };
}

/** Aplica o replanejamento: originais ficam como "perdidas" e novas sessões são criadas. */
export function applyReplan(sessions: StudySession[], preview: ReplanPreview): StudySession[] {
  const next = sessions.map((s) => (preview.missedIds.includes(s.id) ? { ...s, status: "perdida" as const } : s));
  for (const mv of preview.moves) {
    const original = sessions.find((s) => s.id === mv.sessionId)!;
    const order = next.filter((s) => s.date === mv.toDate).length;
    next.push({ ...original, id: uid("ses"), date: mv.toDate, status: "planejada", order, rescheduledFrom: original.id });
  }
  return next;
}

/** Sessões planejadas de dias que já passaram e não foram concluídas. */
export function overdueSessions(sessions: StudySession[], today: ISODate): StudySession[] {
  return sessions.filter((s) => s.status === "planejada" && s.date < today);
}
