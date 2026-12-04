import type { ISODate, StudyState } from "../types";
import { addDays, toDateKey } from "@/lib/date";

/** Dias em que houve qualquer atividade de estudo. */
export function activeDays(state: Pick<StudyState, "attempts" | "studyLogs" | "cardReviews" | "examAttempts">): Set<ISODate> {
  const days = new Set<ISODate>();
  for (const a of state.attempts) days.add(toDateKey(a.at));
  for (const l of state.studyLogs) days.add(toDateKey(l.at));
  for (const r of state.cardReviews) days.add(toDateKey(r.at));
  for (const e of state.examAttempts) days.add(toDateKey(e.finishedAt));
  return days;
}

/**
 * Sequência atual: dias consecutivos com estudo terminando hoje (ou ontem, para não
 * "zerar" a sequência logo de manhã). A sequência nunca remove XP já conquistado.
 */
export function currentStreak(days: Set<ISODate>, today: ISODate): number {
  let cursor = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(cursor)) {
    n += 1;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function longestStreak(days: Set<ISODate>): number {
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let prev: ISODate | null = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}
