import type { CardGrade, CardState, ISODate } from "../types";
import { addDays } from "@/lib/date";

/**
 * REVISÃO ESPAÇADA (variação simplificada do algoritmo SM-2)
 * - "Não sabia": o cartão volta amanhã e fica um pouco mais "difícil".
 * - "Difícil": o intervalo cresce devagar.
 * - "Sabia": o intervalo cresce multiplicado pela facilidade do cartão.
 */

export const GRADE_LABEL: Record<CardGrade, string> = {
  "nao-sabia": "Não sabia",
  dificil: "Difícil",
  sabia: "Sabia",
};

export function newCardState(cardId: string, today: ISODate): CardState {
  return { cardId, ease: 2.5, intervalDays: 0, reps: 0, due: today };
}

export function scheduleCard(state: CardState, grade: CardGrade, today: ISODate, at: string): CardState {
  let { ease, intervalDays, reps } = state;
  if (grade === "nao-sabia") {
    reps = 0;
    intervalDays = 1;
    ease = Math.max(1.3, ease - 0.2);
  } else if (grade === "dificil") {
    reps += 1;
    intervalDays = reps === 1 ? 1 : Math.max(2, Math.round(intervalDays * 1.2));
    ease = Math.max(1.3, ease - 0.15);
  } else {
    reps += 1;
    intervalDays = reps === 1 ? 2 : reps === 2 ? 5 : Math.round(intervalDays * ease);
    ease = Math.min(3, ease + 0.05);
  }
  return { ...state, ease, intervalDays, reps, due: addDays(today, intervalDays), lastGrade: grade, lastReviewedAt: at };
}

export function isDue(state: CardState | undefined, today: ISODate): boolean {
  return !state || state.due <= today;
}

/** Um cartão está "maduro" quando já tem intervalo longo: indicador de memória consolidada. */
export function isMature(state: CardState | undefined): boolean {
  return !!state && state.intervalDays >= 10;
}
