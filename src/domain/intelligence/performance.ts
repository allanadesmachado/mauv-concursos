import type { ISODate, StudyState } from "../types";
import { addDays, toDateKey } from "@/lib/date";
import { examScore } from "../exams/catalog";

/** Séries históricas usadas na tela "Meu desempenho". Funções puras. */

export interface WeekPoint {
  start: ISODate;
  end: ISODate;
  attempts: number;
  correct: number;
  accuracy: number | null;
  minutes: number;
}

export function weeklySeries(state: StudyState, today: ISODate, weeks: number): WeekPoint[] {
  return Array.from({ length: weeks }, (_, i) => {
    const end = addDays(today, -7 * (weeks - 1 - i));
    const start = addDays(end, -6);
    const atts = state.attempts.filter((a) => {
      const d = toDateKey(a.at);
      return d >= start && d <= end;
    });
    const correct = atts.filter((a) => a.correct).length;
    const minutes = state.studyLogs
      .filter((l) => {
        const d = toDateKey(l.at);
        return d >= start && d <= end;
      })
      .reduce((s, l) => s + l.minutes, 0);
    return { start, end, attempts: atts.length, correct, accuracy: atts.length ? correct / atts.length : null, minutes };
  });
}

export interface DayPoint {
  date: ISODate;
  minutes: number;
  questions: number;
}

export function dailySeries(state: StudyState, today: ISODate, days: number): DayPoint[] {
  const minutes = new Map<string, number>();
  const questions = new Map<string, number>();
  for (const l of state.studyLogs) minutes.set(toDateKey(l.at), (minutes.get(toDateKey(l.at)) ?? 0) + l.minutes);
  for (const a of state.attempts) questions.set(toDateKey(a.at), (questions.get(toDateKey(a.at)) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, -(days - 1 - i));
    return { date, minutes: minutes.get(date) ?? 0, questions: questions.get(date) ?? 0 };
  });
}

export interface SubjectPerf {
  subjectId: string;
  attempts: number;
  correct: number;
  accuracy: number;
  minutes: number;
}

export function subjectTotals(state: StudyState, subjectIds: string[], from?: ISODate): SubjectPerf[] {
  return subjectIds.map((id) => {
    const atts = state.attempts.filter((a) => a.subjectId === id && (!from || toDateKey(a.at) >= from));
    const correct = atts.filter((a) => a.correct).length;
    const minutes = state.studyLogs.filter((l) => l.subjectId === id && (!from || toDateKey(l.at) >= from)).reduce((s, l) => s + l.minutes, 0);
    return { subjectId: id, attempts: atts.length, correct, accuracy: atts.length ? correct / atts.length : 0, minutes };
  });
}

export function examHistory(state: StudyState) {
  return [...state.examAttempts]
    .filter((e) => e.kind !== "diagnostico")
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
    .map((e) => ({ ...e, score: examScore(e) }));
}
