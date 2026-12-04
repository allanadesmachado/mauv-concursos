import type { ISODate, QuestionAttempt, Subject } from "../types";
import { diffDays, toDateKey } from "@/lib/date";

/**
 * DOMÍNIO DE CONTEÚDO
 * O domínio de um assunto (0 a 100) combina:
 *  - taxa de acerto ponderada pela recência (respostas recentes valem mais);
 *  - confiança: poucas respostas não bastam para "dominar" um assunto.
 */

export type MasteryBand = "nunca" | "iniciando" | "progresso" | "dominado";

export interface TopicMastery {
  topicId: string;
  attempts: number;
  correct: number;
  /** Acerto bruto (0–1). */
  accuracy: number;
  /** Domínio estimado (0–100). */
  mastery: number;
  band: MasteryBand;
  lastAttemptAt?: string;
  daysSinceLast?: number;
  /** Erros nas últimas 10 tentativas. */
  recentErrorRate: number;
  needsReview: boolean;
}

const HALF_LIFE_DAYS = 21;
const MIN_ATTEMPTS_FOR_CONFIDENCE = 8;
export const MASTERED_THRESHOLD = 75;
export const PROGRESS_THRESHOLD = 40;
export const REVIEW_AFTER_DAYS = 14;

export function bandFor(mastery: number, attempts: number): MasteryBand {
  if (attempts === 0) return "nunca";
  if (mastery >= MASTERED_THRESHOLD && attempts >= 6) return "dominado";
  if (mastery >= PROGRESS_THRESHOLD) return "progresso";
  return "iniciando";
}

export function computeTopicMastery(topicId: string, attempts: QuestionAttempt[], today: ISODate): TopicMastery {
  const list = attempts.filter((a) => a.topicId === topicId).sort((a, b) => a.at.localeCompare(b.at));
  if (list.length === 0) {
    return { topicId, attempts: 0, correct: 0, accuracy: 0, mastery: 0, band: "nunca", recentErrorRate: 0, needsReview: false };
  }
  let wSum = 0;
  let wCorrect = 0;
  for (const a of list) {
    const age = Math.max(0, diffDays(today, toDateKey(a.at)));
    const w = Math.pow(0.5, age / HALF_LIFE_DAYS);
    wSum += w;
    if (a.correct) wCorrect += w;
  }
  // Suavização bayesiana: começa em 50% com peso de 2 respostas.
  const weightedAcc = (wCorrect + 1) / (wSum + 2);
  const confidence = Math.min(1, list.length / MIN_ATTEMPTS_FOR_CONFIDENCE);
  const mastery = Math.round(weightedAcc * 100 * (0.55 + 0.45 * confidence));
  const correct = list.filter((a) => a.correct).length;
  const last = list[list.length - 1];
  const daysSinceLast = diffDays(today, toDateKey(last.at));
  const recent = list.slice(-10);
  const recentErrorRate = recent.filter((a) => !a.correct).length / recent.length;
  const band = bandFor(mastery, list.length);
  const needsReview =
    (band !== "iniciando" && daysSinceLast >= REVIEW_AFTER_DAYS) || (recent.length >= 4 && recentErrorRate >= 0.5);
  return {
    topicId,
    attempts: list.length,
    correct,
    accuracy: correct / list.length,
    mastery,
    band,
    lastAttemptAt: last.at,
    daysSinceLast,
    recentErrorRate,
    needsReview,
  };
}

export interface SubjectMastery {
  subjectId: string;
  mastery: number;
  attempts: number;
  accuracy: number;
  topics: TopicMastery[];
  studiedTopics: number;
}

export function computeSubjectMastery(subject: Subject, attempts: QuestionAttempt[], today: ISODate): SubjectMastery {
  const topics = subject.topics.map((t) => computeTopicMastery(t.id, attempts, today));
  const totalImportance = subject.topics.reduce((s, t) => s + t.importance, 0);
  const mastery = Math.round(
    subject.topics.reduce((s, t, i) => s + topics[i].mastery * t.importance, 0) / totalImportance,
  );
  const n = topics.reduce((s, t) => s + t.attempts, 0);
  const c = topics.reduce((s, t) => s + t.correct, 0);
  return {
    subjectId: subject.id,
    mastery,
    attempts: n,
    accuracy: n ? c / n : 0,
    topics,
    studiedTopics: topics.filter((t) => t.attempts > 0).length,
  };
}

/** Acerto em uma janela de dias [from, to] (inclusive). */
export function accuracyInWindow(
  attempts: QuestionAttempt[],
  from: ISODate,
  to: ISODate,
  filter?: (a: QuestionAttempt) => boolean,
): { n: number; accuracy: number } {
  const list = attempts.filter((a) => {
    const d = toDateKey(a.at);
    return d >= from && d <= to && (!filter || filter(a));
  });
  return { n: list.length, accuracy: list.length ? list.filter((a) => a.correct).length / list.length : 0 };
}
