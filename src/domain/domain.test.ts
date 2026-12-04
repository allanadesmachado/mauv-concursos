import { describe, expect, it } from "vitest";
import { emptyState, buildDemoState, DEMO_PLAN } from "@/data/demo/seed";
import { buildDemoContests } from "@/data/demo/contests";
import { QUESTIONS, getQuestion } from "@/data/demo/questions";
import { FLASHCARDS } from "@/data/demo/content";
import { ALL_TOPICS, SUBJECTS } from "@/data/demo/subjects";
import { answerQuestion, buildPlan, claimMission, completeSession, ensureMissions, finishExam, reviewCard, undoSession } from "./engine";
import { totalXp } from "./gamification/xp";
import { levelForXp, LEVELS } from "./gamification/levels";
import { computeTopicMastery } from "./learning/mastery";
import { scheduleCard, newCardState } from "./learning/spaced-repetition";
import { previewReplan, applyReplan } from "./planning/planner";
import { compareContests } from "./exams/compare";
import { generateRuleInsights } from "./intelligence/insights";
import { dailyKey, missionProgress } from "./gamification/missions";
import { toDateKey } from "@/lib/date";
import { activeDays, currentStreak } from "./gamification/streak";

const AT = "2026-12-04T15:00:00.000Z";

describe("conteúdo demonstrativo", () => {
  it("toda questão tem gabarito válido, assunto existente e é marcada como demo", () => {
    const topicIds = new Set(ALL_TOPICS.map((t) => t.id));
    for (const q of QUESTIONS) {
      expect(q.options.some((o) => o.id === q.answerId), q.id).toBe(true);
      expect(topicIds.has(q.topicId), q.id).toBe(true);
      expect(q.source).toBe("demo");
    }
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  });

  it("cada disciplina tem questões suficientes para os chefes de fase", () => {
    for (const s of SUBJECTS) expect(QUESTIONS.filter((q) => q.subjectId === s.id).length).toBeGreaterThanOrEqual(12);
  });

  it("flashcards apontam para assuntos existentes", () => {
    for (const c of FLASHCARDS) expect(ALL_TOPICS.some((t) => t.id === c.topicId)).toBe(true);
  });
});

describe("XP centralizado e idempotente", () => {
  it("a mesma questão no mesmo dia não pontua duas vezes", () => {
    const s = emptyState();
    const q = getQuestion("q-port-01");
    answerQuestion(s, q.id, q.answerId, AT);
    const after1 = totalXp(s);
    answerQuestion(s, q.id, q.answerId, AT);
    expect(totalXp(s)).toBe(after1);
    expect(s.attempts).toHaveLength(2);
  });

  it("recuperar um erro vale mais do que acertar de primeira", () => {
    const s = emptyState();
    const q = getQuestion("q-adm-06");
    const wrong = q.options.find((o) => o.id !== q.answerId)!.id;
    answerQuestion(s, q.id, wrong, "2026-12-01T12:00:00.000Z");
    const before = totalXp(s);
    const { outcome } = answerQuestion(s, q.id, q.answerId, "2026-12-02T12:00:00.000Z");
    expect(outcome.xp.some((e) => e.rule === "erro-recuperado")).toBe(true);
    expect(totalXp(s) - before).toBeGreaterThan(8);
  });

  it("sessão concluída, desfeita e concluída de novo não duplica XP", () => {
    const s = emptyState();
    s.contests = buildDemoContests(new Date(AT));
    buildPlan(s, DEMO_PLAN, "2026-12-07");
    const ses = s.sessions[0];
    completeSession(s, ses.id, AT);
    const xp = totalXp(s);
    undoSession(s, ses.id);
    expect(totalXp(s)).toBeLessThan(xp);
    completeSession(s, ses.id, AT);
    expect(totalXp(s)).toBe(xp);
  });

  it("missão só pode ser resgatada quando a meta é atingida, e uma única vez", () => {
    const s = emptyState();
    ensureMissions(s, "2026-12-04");
    const m = s.missions[dailyKey("2026-12-04")].find((x) => x.goal.kind === "flashcards")!;
    expect(claimMission(s, m.id, AT)).toBeNull();
    for (const c of FLASHCARDS.slice(0, 10)) reviewCard(s, c.id, "sabia", AT);
    expect(missionProgress(s, m)).toBe(10);
    expect(claimMission(s, m.id, AT)?.xp[0].amount).toBe(m.xp);
    expect(claimMission(s, m.id, AT)).toBeNull();
  });

  it("chefe vencido concede o bônus de vitória apenas na primeira vez", () => {
    const s = emptyState();
    const qs = QUESTIONS.filter((q) => q.subjectId === "const").slice(0, 10);
    const answers = Object.fromEntries(qs.map((q) => [q.id, q.answerId]));
    const exam = { kind: "chefe" as const, templateId: "chefe-const", title: "Chefe", questionIds: qs.map((q) => q.id), answers, flagged: [], startedAt: AT, finishedAt: AT, timeUsedSec: 60 };
    finishExam(s, exam);
    finishExam(s, { ...exam, finishedAt: "2026-12-05T15:00:00.000Z" });
    expect(s.xpLedger.filter((e) => e.rule === "chefe-vencido")).toHaveLength(1);
    expect(s.xpLedger.filter((e) => e.rule === "chefe-concluido")).toHaveLength(2);
  });
});

describe("níveis", () => {
  it("calcula nível e progresso", () => {
    expect(levelForXp(0).level.name).toBe("Iniciante");
    const p = levelForXp(LEVELS[2].minXp + 10);
    expect(p.level.name).toBe("Estrategista");
    expect(p.next?.name).toBe("Especialista");
    expect(levelForXp(999999).progress).toBe(1);
  });
});

describe("domínio e revisão espaçada", () => {
  it("domínio cresce com acertos e exige volume para 'dominado'", () => {
    const s = emptyState();
    const q = getQuestion("q-info-01");
    answerQuestion(s, q.id, q.answerId, AT);
    expect(computeTopicMastery(q.topicId, s.attempts, "2026-12-04").band).not.toBe("dominado");
    for (let i = 0; i < 8; i++) answerQuestion(s, q.id, q.answerId, AT);
    expect(computeTopicMastery(q.topicId, s.attempts, "2026-12-04").band).toBe("dominado");
  });

  it("'não sabia' agenda para amanhã e 'sabia' aumenta o intervalo", () => {
    const base = newCardState("x", "2026-12-04");
    expect(scheduleCard(base, "nao-sabia", "2026-12-04", AT).due).toBe("2026-12-05");
    const one = scheduleCard(base, "sabia", "2026-12-04", AT);
    const two = scheduleCard(one, "sabia", one.due, AT);
    const three = scheduleCard(two, "sabia", two.due, AT);
    expect(three.intervalDays).toBeGreaterThan(two.intervalDays);
  });

  it("a sequência considera ontem para não zerar de manhã", () => {
    const days = new Set(["2026-12-01", "2026-12-02", "2026-12-03"]);
    expect(currentStreak(days, "2026-12-04")).toBe(3);
    expect(currentStreak(days, "2026-12-06")).toBe(0);
  });
});

describe("planejamento", () => {
  it("respeita dias e minutos disponíveis", () => {
    const s = emptyState();
    s.contests = buildDemoContests(new Date(AT));
    buildPlan(s, { ...DEMO_PLAN, weekdays: [1, 3, 5], minutesPerDay: 120 }, "2026-12-07");
    const byDay = new Map<string, number>();
    for (const ses of s.sessions) byDay.set(ses.date, (byDay.get(ses.date) ?? 0) + ses.minutes);
    for (const [d, min] of byDay) {
      expect([1, 3, 5]).toContain(new Date(d + "T12:00:00").getDay());
      expect(min).toBeLessThanOrEqual(120);
    }
  });

  it("replanejamento move sessões perdidas para os próximos dias", () => {
    const s = emptyState();
    s.contests = buildDemoContests(new Date(AT));
    buildPlan(s, DEMO_PLAN, "2026-12-07");
    const missed = s.sessions.filter((x) => x.date === "2026-12-07").map((x) => x.id);
    const preview = previewReplan(s.sessions, { ...DEMO_PLAN, minutesPerDay: 250 }, missed, "2026-12-08");
    expect(preview.moves.length + preview.unplaced.length).toBe(missed.length);
    const next = applyReplan(s.sessions, preview);
    expect(next.filter((x) => missed.includes(x.id)).every((x) => x.status === "perdida")).toBe(true);
    expect(next.filter((x) => x.rescheduledFrom).length).toBe(preview.moves.length);
  });
});

describe("editais e inteligência", () => {
  it("compara editais e encontra disciplinas compartilhadas", () => {
    const [a, b] = buildDemoContests(new Date(AT));
    const cmp = compareContests(a, b);
    expect(cmp.sharedSubjects.map((s) => s.subjectId).sort()).toEqual(["adm", "const", "port", "rlm"]);
    expect(cmp.onlyA).toEqual(["info"]);
    expect(cmp.onlyB).toEqual(["admpub"]);
  });

  it("estado de demonstração é coerente e gera recomendações com evidências", () => {
    const now = new Date("2026-12-04T10:00:00");
    const s = buildDemoState(now);
    const today = toDateKey(now);
    expect(s.attempts.length).toBeGreaterThan(100);
    // XP total = soma do extrato (não há XP "solto").
    expect(totalXp(s)).toBe(s.xpLedger.reduce((n, e) => n + e.amount, 0));
    // Nenhuma chave de XP duplicada.
    expect(new Set(s.xpLedger.map((e) => e.key)).size).toBe(s.xpLedger.length);
    expect(currentStreak(activeDays(s), today)).toBeGreaterThanOrEqual(7);
    const insights = generateRuleInsights(s, today);
    expect(insights.length).toBeGreaterThan(3);
    expect(insights.every((i) => i.evidence.length > 0 && i.rule)).toBe(true);
    expect(insights.some((i) => i.kind === "prioridade" && i.title.includes("Administrativo"))).toBe(true);
    expect(insights.some((i) => i.kind === "ritmo")).toBe(true);
  });
});

describe("diagnóstico inicial", () => {
  it("alimenta o domínio sem gerar XP", () => {
    const s = emptyState();
    const qs = SUBJECTS.map((sub) => QUESTIONS.find((q) => q.subjectId === sub.id)!);
    finishExam(s, {
      kind: "diagnostico",
      templateId: "diagnostico",
      title: "Diagnóstico inicial",
      questionIds: qs.map((q) => q.id),
      answers: Object.fromEntries(qs.map((q) => [q.id, q.answerId])),
      flagged: [],
      startedAt: AT,
      finishedAt: AT,
      timeUsedSec: 0,
    });
    expect(s.attempts).toHaveLength(qs.length);
    expect(s.xpLedger.filter((e) => e.rule !== "conquista-desbloqueada")).toHaveLength(0);
  });
});
