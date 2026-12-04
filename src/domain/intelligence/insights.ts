import type { ISODate, StudyState } from "../types";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { addDays, startOfWeek } from "@/lib/date";
import { accuracyInWindow, computeTopicMastery } from "../learning/mastery";
import { compareContests, daysUntil } from "../exams/compare";
import { dueCardCount, overdueSessions } from "../planning/planner";
import { buildDiagnosis } from "./diagnosis";

/**
 * MAUV INTELLIGENCE — MOTOR DE RECOMENDAÇÕES (versão por regras)
 *
 * Esta versão NÃO usa modelo de IA. Cada recomendação vem de uma regra explícita
 * aplicada aos dados do aluno, e lista as evidências que a originaram.
 * A interface `InsightProvider` permite, no futuro, adicionar um provedor baseado
 * em IA (executado no servidor, com chave protegida) sem alterar as telas.
 */

export type InsightKind = "prioridade" | "revisao" | "evolucao" | "sobreposicao" | "pendencia" | "inexplorado" | "ritmo" | "prova";

export interface Insight {
  id: string;
  kind: InsightKind;
  title: string;
  body: string;
  evidence: string[];
  action?: { label: string; href: string };
  /** Maior = mais importante. */
  priority: number;
  /** Identifica a regra que gerou o insight (transparência). */
  rule: string;
}

export interface InsightProvider {
  id: string;
  label: string;
  /** "regras" hoje; "ia" quando houver integração real. */
  kind: "regras" | "ia";
  generate(state: StudyState, today: ISODate): Insight[];
}

export const ruleBasedProvider: InsightProvider = {
  id: "mauv-rules-v1",
  label: "Regras MAUV v1",
  kind: "regras",
  generate: generateRuleInsights,
};

function selectedContests(state: StudyState) {
  const ids = state.plan?.contestIds?.length ? state.plan.contestIds : state.contests.filter((c) => c.favorite).map((c) => c.id);
  return state.contests.filter((c) => ids.includes(c.id));
}

export function generateRuleInsights(state: StudyState, today: ISODate): Insight[] {
  const out: Insight[] = [];
  const dx = buildDiagnosis(state, today);
  const contests = selectedContests(state);

  // R1 — Assunto fraco presente em vários concursos selecionados.
  for (const s of dx.subjects) {
    if (s.attempts < 5) continue;
    for (const t of s.topics) {
      if (t.attempts < 4 || t.mastery >= s.mastery - 8) continue;
      const inContests = contests.filter((c) => c.subjects.some((cs) => cs.topicIds.includes(t.topicId)));
      if (inContests.length < 2) continue;
      const subject = getSubject(s.subjectId);
      out.push({
        id: `prio-${t.topicId}`,
        kind: "prioridade",
        rule: "R1 · assunto abaixo da média e recorrente nos concursos",
        title: `Priorize ${subject.name} nesta semana`,
        body: `Seu desempenho em ${getTopic(t.topicId).name.toLowerCase()} está abaixo da sua média na disciplina, e esse conteúdo aparece em ${inContests.length} dos concursos selecionados.`,
        evidence: [
          `Domínio do assunto: ${t.mastery}% (média da disciplina: ${s.mastery}%)`,
          `Acerto: ${Math.round(t.accuracy * 100)}% em ${t.attempts} questões`,
          `Presente em: ${inContests.map((c) => c.organization.replace(/ \(fictíci[oa]\)/, "")).join(" e ")}`,
        ],
        action: { label: "Treinar este assunto", href: `/questoes?disciplina=${s.subjectId}&assunto=${t.topicId}` },
        priority: 90 + (s.mastery - t.mastery) / 2,
      });
    }
  }

  // R2 — Alta taxa de erro recente.
  for (const t of dx.highError.slice(0, 2)) {
    if (out.some((i) => i.id === `prio-${t.topicId}`)) continue;
    out.push({
      id: `erro-${t.topicId}`,
      kind: "revisao",
      rule: "R2 · taxa de erro recente ≥ 50%",
      title: `Você precisa revisar ${getTopic(t.topicId).name.toLowerCase()}`,
      body: "Metade ou mais das suas respostas recentes neste assunto estão incorretas. Releia o resumo antes de voltar às questões.",
      evidence: [`Erro nas últimas ${Math.min(10, t.attempts)} respostas: ${Math.round(t.recentErrorRate * 100)}%`],
      action: { label: "Abrir resumo", href: `/estudar?assunto=${t.topicId}` },
      priority: 80 + t.recentErrorRate * 10,
    });
  }

  // R3 — Evolução positiva (últimos 7 dias × 14 dias anteriores).
  for (const s of dx.subjects) {
    const recent = accuracyInWindow(state.attempts, addDays(today, -6), today, (a) => a.subjectId === s.subjectId);
    const before = accuracyInWindow(state.attempts, addDays(today, -20), addDays(today, -7), (a) => a.subjectId === s.subjectId);
    if (recent.n >= 5 && before.n >= 5 && recent.accuracy - before.accuracy >= 0.08) {
      out.push({
        id: `evo-${s.subjectId}`,
        kind: "evolucao",
        rule: "R3 · acerto da semana ≥ 8 p.p. acima das semanas anteriores",
        title: `Seu desempenho em ${getSubject(s.subjectId).name} melhorou`,
        body: "Mantenha o ritmo e comece a incluir questões de nível difícil para consolidar.",
        evidence: [
          `Últimos 7 dias: ${Math.round(recent.accuracy * 100)}% (${recent.n} questões)`,
          `Duas semanas anteriores: ${Math.round(before.accuracy * 100)}% (${before.n} questões)`,
        ],
        action: { label: "Fazer desafio da disciplina", href: `/quest?aba=batalhas` },
        priority: 50 + (recent.accuracy - before.accuracy) * 100,
      });
    }
  }

  // R4 — Concursos com conteúdo em comum.
  if (contests.length >= 2) {
    const cmp = compareContests(contests[0], contests[1]);
    if (cmp.sharedSubjects.length > 0) {
      out.push({
        id: `sobre-${contests[0].id}-${contests[1].id}`,
        kind: "sobreposicao",
        rule: "R4 · disciplinas compartilhadas entre editais",
        title: `Você tem ${contests.length === 2 ? "dois" : contests.length} concursos com conteúdos em comum`,
        body: `${cmp.sharedSubjects.length} disciplinas e ${Math.round(cmp.overlap * 100)}% dos assuntos servem para os dois primeiros concursos selecionados. Estudar esses assuntos rende em dobro.`,
        evidence: cmp.sharedSubjects.map((s) => `${getSubject(s.subjectId).name}: ${s.sharedTopics.length} assunto(s) em comum`),
        action: { label: "Comparar editais", href: "/editais?aba=comparar" },
        priority: 45,
      });
    }
  }

  // R5 — Revisões pendentes.
  const due = dueCardCount(state.cardStates, today);
  if (due > 0 || dx.needsReview.length > 0) {
    out.push({
      id: "revisoes-pendentes",
      kind: "pendencia",
      rule: "R5 · flashcards vencidos ou assuntos sem contato há 14+ dias",
      title: due > 0 ? `Você está com ${due} ${due === 1 ? "revisão pendente" : "revisões pendentes"}` : "Há assuntos pedindo revisão",
      body: "Revisar no momento certo custa poucos minutos e evita reaprender do zero.",
      evidence: [
        ...(due ? [`${due} flashcard(s) com revisão vencida`] : []),
        ...dx.needsReview
          .slice(0, 3)
          .map((t) =>
            t.recentErrorRate >= 0.5
              ? `${getTopic(t.topicId).name}: ${Math.round(t.recentErrorRate * 100)}% de erro nas respostas recentes`
              : `${getTopic(t.topicId).name}: último contato há ${t.daysSinceLast} dias`,
          ),
      ],
      action: { label: "Ir para revisões", href: "/revisoes" },
      priority: 70 + Math.min(due, 20),
    });
  }

  // R6 — Assuntos importantes nunca estudados.
  const important = dx.neverStudied.filter((t) => getTopic(t.topicId).importance >= 2).slice(0, 4);
  if (important.length) {
    out.push({
      id: "inexplorados",
      kind: "inexplorado",
      rule: "R6 · assuntos de alta relevância sem nenhuma questão resolvida",
      title: `${important.length} assunto(s) relevante(s) ainda não estudado(s)`,
      body: "Eles fazem parte dos seus concursos. Uma primeira leitura do resumo já reduz o risco na prova.",
      evidence: important.map((t) => `${getTopic(t.topicId).name} (${getSubject(getTopic(t.topicId).subjectId).short})`),
      action: { label: "Começar pelo primeiro", href: `/estudar?assunto=${important[0].topicId}` },
      priority: 55,
    });
  }

  // R7 — Ritmo do cronograma.
  const overdue = overdueSessions(state.sessions, today);
  const weekStart = startOfWeek(today);
  const weekSessions = state.sessions.filter((s) => s.date >= weekStart && s.date < today);
  const done = weekSessions.filter((s) => s.status === "concluida").length;
  if (overdue.length > 0) {
    out.push({
      id: "ritmo",
      kind: "ritmo",
      rule: "R7 · sessões planejadas não concluídas em dias anteriores",
      title: `${overdue.length} ${overdue.length === 1 ? "sessão ficou" : "sessões ficaram"} para trás`,
      body: "Imprevistos acontecem. Reorganize o cronograma para redistribuir esse conteúdo sem sobrecarregar os próximos dias.",
      evidence: [`Concluídas nesta semana: ${done} de ${weekSessions.length} até ontem`],
      action: { label: "Replanejar", href: "/planejamento?replanejar=1" },
      priority: 75,
    });
  }

  // R8 — Prova próxima.
  for (const c of contests) {
    const d = daysUntil(c.examDate, today);
    if (d !== undefined && d >= 0 && d <= 75) {
      const weakest = dx.attention[0];
      out.push({
        id: `prova-${c.id}`,
        kind: "prova",
        rule: "R8 · prova em até 75 dias",
        title: `Faltam ${d} dias para a prova de ${c.name}`,
        body: weakest
          ? `Reserve ao menos um simulado por semana e mantenha foco em ${getSubject(weakest.subjectId).name}, sua disciplina com menor domínio.`
          : "Reserve ao menos um simulado por semana para treinar tempo de prova.",
        evidence: [`${c.organization} · concurso demonstrativo`, ...(weakest ? [`Menor domínio: ${weakest.mastery}%`] : [])],
        action: { label: "Montar simulado", href: "/simulados" },
        priority: 60 + (75 - d) / 3,
      });
      break;
    }
  }

  return out.sort((a, b) => b.priority - a.priority);
}

/** Próxima atividade recomendada (usada no dashboard). */
export function nextActivity(state: StudyState, today: ISODate) {
  const todays = state.sessions
    .filter((s) => s.date === today && s.status === "planejada")
    .sort((a, b) => a.order - b.order)[0];
  if (todays) {
    const m = computeTopicMastery(todays.topicId, state.attempts, today);
    return { kind: "sessao" as const, session: todays, mastery: m.mastery };
  }
  const due = dueCardCount(state.cardStates, today);
  if (due > 0) return { kind: "revisao" as const, due };
  return null;
}
