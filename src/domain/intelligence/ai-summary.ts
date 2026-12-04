import { z } from "zod";
import type { ISODate, StudyState } from "../types";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { daysUntil } from "../exams/compare";
import { buildDiagnosis } from "./diagnosis";
import { generateRuleInsights } from "./insights";

/**
 * RESUMO ENVIADO À IA
 * Só números de desempenho, nomes de disciplinas e as recomendações por regras.
 * Nome, e-mail e outros dados pessoais da pessoa NÃO são enviados.
 */

export const aiSummarySchema = z.object({
  overallAccuracy: z.number().min(0).max(100),
  totalAttempts: z.number().int().min(0),
  minutesPerDay: z.number().int().min(0).max(1440).nullable(),
  subjects: z
    .array(z.object({ name: z.string().max(80), mastery: z.number(), accuracy: z.number(), attempts: z.number().int() }))
    .max(30),
  weakTopics: z.array(z.object({ subject: z.string().max(80), topic: z.string().max(120), mastery: z.number(), attempts: z.number().int() })).max(15),
  weeklyAccuracy: z.array(z.object({ weekStart: z.string().max(10), accuracy: z.number(), answers: z.number().int() })).max(8),
  contests: z
    .array(z.object({ role: z.string().max(120), daysToExam: z.number().int().nullable(), fictional: z.boolean() }))
    .max(10),
  ruleInsights: z.array(z.object({ title: z.string().max(200), body: z.string().max(600) })).max(12),
});

export type AISummary = z.infer<typeof aiSummarySchema>;

const pct = (v: number) => Math.round(v * 100);

export function buildAISummary(state: StudyState, today: ISODate): AISummary {
  const dx = buildDiagnosis(state, today);
  const selected = state.plan?.contestIds?.length ? state.contests.filter((c) => state.plan!.contestIds.includes(c.id)) : state.contests.filter((c) => c.favorite);
  return {
    overallAccuracy: pct(dx.overallAccuracy),
    totalAttempts: dx.totalAttempts,
    minutesPerDay: state.plan?.minutesPerDay ?? null,
    subjects: dx.subjects.map((s) => ({ name: getSubject(s.subjectId).name, mastery: s.mastery, accuracy: pct(s.accuracy), attempts: s.attempts })),
    weakTopics: [...dx.highError, ...dx.needsReview]
      .filter((t, i, all) => all.findIndex((x) => x.topicId === t.topicId) === i)
      .slice(0, 15)
      .map((t) => {
        const topic = getTopic(t.topicId);
        return { subject: getSubject(topic.subjectId).name, topic: topic.name, mastery: t.mastery, attempts: t.attempts };
      }),
    weeklyAccuracy: dx.weeklyTrend.map((w) => ({ weekStart: w.weekStart, accuracy: pct(w.accuracy), answers: w.n })),
    contests: selected.slice(0, 10).map((c) => ({
      role: `${c.name} (${c.organization})`.slice(0, 120),
      daysToExam: daysUntil(c.examDate, today) ?? null,
      fictional: c.isDemo,
    })),
    ruleInsights: generateRuleInsights(state, today)
      .slice(0, 12)
      .map((i) => ({ title: i.title.slice(0, 200), body: i.body.slice(0, 600) })),
  };
}
