import type { ISODate, StudyState } from "../types";
import { getSubject } from "@/data/demo/subjects";
import { accuracyInWindow, computeSubjectMastery, type SubjectMastery, type TopicMastery } from "../learning/mastery";
import { relevantSubjectIds } from "../planning/planner";
import { addDays } from "@/lib/date";

/** Diagnóstico de aprendizagem calculado a partir das respostas do aluno. */
export interface Diagnosis {
  subjects: SubjectMastery[];
  strong: SubjectMastery[];
  attention: SubjectMastery[];
  neverStudied: TopicMastery[];
  highError: TopicMastery[];
  needsReview: TopicMastery[];
  /** Tendência semanal de acerto (últimas 6 semanas). */
  weeklyTrend: { weekStart: ISODate; accuracy: number; n: number }[];
  overallAccuracy: number;
  totalAttempts: number;
}

export function buildDiagnosis(state: StudyState, today: ISODate): Diagnosis {
  const ids = relevantSubjectIds(state);
  const subjects = ids.map((id) => computeSubjectMastery(getSubject(id), state.attempts, today));
  const studied = subjects.filter((s) => s.attempts >= 5);
  const avg = studied.length ? studied.reduce((s, x) => s + x.mastery, 0) / studied.length : 0;
  const allTopics = subjects.flatMap((s) => s.topics);
  const weeklyTrend = Array.from({ length: 6 }, (_, i) => {
    const end = addDays(today, -7 * (5 - i));
    const start = addDays(end, -6);
    const w = accuracyInWindow(state.attempts, start, end);
    return { weekStart: start, accuracy: w.accuracy, n: w.n };
  });
  const total = state.attempts.length;
  return {
    subjects,
    strong: studied.filter((s) => s.mastery >= Math.max(60, avg + 5)).sort((a, b) => b.mastery - a.mastery),
    attention: subjects
      .filter((s) => s.attempts > 0 && (s.mastery < avg - 5 || s.mastery < 45))
      .sort((a, b) => a.mastery - b.mastery),
    neverStudied: allTopics.filter((t) => t.attempts === 0),
    highError: allTopics.filter((t) => t.attempts >= 4 && t.recentErrorRate >= 0.5).sort((a, b) => b.recentErrorRate - a.recentErrorRate),
    needsReview: allTopics.filter((t) => t.needsReview),
    weeklyTrend,
    overallAccuracy: total ? state.attempts.filter((a) => a.correct).length / total : 0,
    totalAttempts: total,
  };
}
