"use client";

import { useMemo } from "react";
import type { ISODate, Mission, StudyState } from "@/domain/types";
import { useAppStore } from "./app-store";
import { addDays, startOfWeek, toDateKey } from "@/lib/date";
import { totalXp } from "@/domain/gamification/xp";
import { levelForXp } from "@/domain/gamification/levels";
import { activeDays, currentStreak, longestStreak } from "@/domain/gamification/streak";
import { computeSubjectMastery } from "@/domain/learning/mastery";
import { getSubject } from "@/data/demo/subjects";
import { FLASHCARDS } from "@/data/demo/content";
import { relevantSubjectIds } from "@/domain/planning/planner";
import { dailyKey, missionProgress, missionStatus, weeklyKey } from "@/domain/gamification/missions";

export function useToday(): ISODate {
  // A data é lida no navegador; a interface só renderiza no cliente (ver AppShell).
  return toDateKey(new Date());
}

export function useMemoState<T>(fn: (s: StudyState, today: ISODate) => T): T {
  const state = useAppStore((s) => s.state);
  const today = useToday();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => fn(state, today), [state, today]);
}

export function selectStats(state: StudyState, today: ISODate) {
  const xp = totalXp(state);
  const level = levelForXp(xp);
  const days = activeDays(state);
  const weekStart = startOfWeek(today);
  const weekMinutes = state.studyLogs.filter((l) => toDateKey(l.at) >= weekStart).reduce((s, l) => s + l.minutes, 0);
  const correct = state.attempts.filter((a) => a.correct).length;
  // Evolução: domínio médio atual × domínio médio há 14 dias (mesmas disciplinas).
  const ids = relevantSubjectIds(state);
  const past = addDays(today, -14);
  const pastAttempts = state.attempts.filter((a) => toDateKey(a.at) <= past);
  const avg = (atts: typeof state.attempts, day: ISODate) =>
    ids.length ? ids.reduce((s, id) => s + computeSubjectMastery(getSubject(id), atts, day).mastery, 0) / ids.length : 0;
  const masteryNow = avg(state.attempts, today);
  const masteryPast = avg(pastAttempts, past);
  return {
    xp,
    level,
    streak: currentStreak(days, today),
    bestStreak: longestStreak(days),
    activeDayCount: days.size,
    weekMinutes,
    questions: state.attempts.length,
    accuracy: state.attempts.length ? correct / state.attempts.length : 0,
    masteryNow: Math.round(masteryNow),
    /** null quando ainda não há histórico de 14 dias para comparar. */
    evolution: pastAttempts.length ? Math.round(masteryNow - masteryPast) : null,
    xpToday: state.xpLedger.filter((e) => toDateKey(e.at) === today).reduce((s, e) => s + e.amount, 0),
  };
}

export interface MissionView extends Mission {
  progress: number;
  status: ReturnType<typeof missionStatus>;
}

export function selectMissions(state: StudyState, today: ISODate) {
  const view = (m: Mission): MissionView => ({ ...m, progress: missionProgress(state, m), status: missionStatus(state, m) });
  return {
    daily: (state.missions[dailyKey(today)] ?? []).map(view),
    weekly: (state.missions[weeklyKey(today)] ?? []).map(view),
  };
}

export function selectReviews(state: StudyState, today: ISODate) {
  const due = FLASHCARDS.filter((c) => state.cardStates[c.id] && state.cardStates[c.id].due <= today);
  const overdue = due.filter((c) => state.cardStates[c.id].due < today);
  const fresh = FLASHCARDS.filter((c) => !state.cardStates[c.id]);
  const upcoming = FLASHCARDS.filter((c) => state.cardStates[c.id] && state.cardStates[c.id].due > today).sort((a, b) =>
    state.cardStates[a.id].due.localeCompare(state.cardStates[b.id].due),
  );
  // Questões cujo último resultado foi erro.
  const lastByQuestion = new Map<string, boolean>();
  for (const a of state.attempts) lastByQuestion.set(a.questionId, a.correct);
  const wrongQuestionIds = [...lastByQuestion.entries()].filter(([, ok]) => !ok).map(([id]) => id);
  return { due, overdue, fresh, upcoming, wrongQuestionIds };
}

export interface AgendaItem {
  date: ISODate;
  kind: "sessao" | "revisao";
  title: string;
  detail: string;
  minutes: number;
  href: string;
}

export function selectAgenda(state: StudyState, today: ISODate, days = 7): AgendaItem[] {
  const until = addDays(today, days - 1);
  const items: AgendaItem[] = [];
  for (const s of state.sessions) {
    if (s.status !== "planejada" || s.date < today || s.date > until) continue;
    const subject = getSubject(s.subjectId);
    const topic = subject.topics.find((t) => t.id === s.topicId);
    items.push({
      date: s.date,
      kind: s.type === "revisao" ? "revisao" : "sessao",
      title: `${s.type === "teoria" ? "Teoria" : s.type === "questoes" ? "Questões" : "Revisão"} · ${subject.short}`,
      detail: topic?.name ?? "",
      minutes: s.minutes,
      href: "/planejamento",
    });
  }
  const cardsByDay = new Map<ISODate, number>();
  for (const c of Object.values(state.cardStates)) {
    const d = c.due < today ? today : c.due;
    if (d <= until) cardsByDay.set(d, (cardsByDay.get(d) ?? 0) + 1);
  }
  for (const [d, n] of cardsByDay) {
    items.push({ date: d, kind: "revisao", title: `Flashcards`, detail: `${n} ${n === 1 ? "cartão programado" : "cartões programados"}`, minutes: Math.max(5, n), href: "/revisoes" });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === "revisao" ? -1 : 1));
}
