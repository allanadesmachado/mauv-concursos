"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Cpu, Info, Lightbulb } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useMemoState } from "@/store/selectors";
import { buildDiagnosis } from "@/domain/intelligence/diagnosis";
import { ruleBasedProvider, type InsightKind } from "@/domain/intelligence/insights";
import { overdueSessions, subjectPriorities } from "@/domain/planning/planner";
import type { TopicMastery } from "@/domain/learning/mastery";
import { findTopic, getSubject, SUBJECT_COLORS } from "@/data/demo/subjects";
import { formatShortDate } from "@/lib/date";
import { useIntegrations } from "@/services/use-integrations";
import { ChartFrame, LineChart } from "@/components/charts/charts";
import { LinkButton } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { Badge, DemoNotice, EmptyState, PageHeader, Panel, PanelHeader } from "@/components/ui/primitives";
import { InsightCard } from "./insight-card";
import { AIAnalysis } from "./ai-analysis";

type Filter = "todas" | InsightKind;
const FILTER_LABEL: Partial<Record<InsightKind, string>> = {
  prioridade: "Prioridades",
  revisao: "Revisões",
  evolucao: "Evolução",
  sobreposicao: "Editais",
  pendencia: "Pendências",
  inexplorado: "Novo conteúdo",
  ritmo: "Ritmo",
  prova: "Prova",
};

export function Intelligence() {
  const isDemo = useAppStore((s) => s.state.isDemo);
  const plan = useAppStore((s) => s.state.plan);
  const dx = useMemoState(buildDiagnosis);
  const insights = useMemoState((s, t) => ruleBasedProvider.generate(s, t));
  const overdue = useMemoState((s, t) => overdueSessions(s.sessions, t));
  const priorities = useMemoState((s, t) => (s.plan ? subjectPriorities(s, s.plan, t).slice(0, 4) : []));
  const [filter, setFilter] = useState<Filter>("todas");
  const ai = useIntegrations().find((i) => i.id === "ai")!;

  const kinds = [...new Set(insights.map((i) => i.kind))];
  const visible = filter === "todas" ? insights : insights.filter((i) => i.kind === filter);
  const enough = dx.totalAttempts >= 10;

  return (
    <div className="space-y-6">
      <PageHeader
        title="MAUV Intelligence"
        description="Diagnóstico e recomendações calculados a partir das suas respostas, do seu plano e dos editais que você acompanha."
        action={isDemo ? <DemoNotice>Dados fictícios de demonstração</DemoNotice> : undefined}
      />

      {/* Transparência sobre o motor */}
      <div className="flex flex-col gap-3 rounded-[14px] border border-line bg-white p-4 sm:flex-row sm:items-center">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy text-white">
          <Cpu size={17} />
        </span>
        <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-ink-2">
          <p className="font-semibold text-ink">
            Motor atual: {ruleBasedProvider.label}{" "}
            <Badge tone="info" className="ml-1 align-middle">
              {ai.status === "ativo" ? "regras + análise com IA" : "sem modelo de IA"}
            </Badge>
          </p>
          <p>Cada recomendação vem de uma regra explícita e mostra as evidências usadas. {ai.description}</p>
        </div>
      </div>

      {enough && <AIAnalysis />}

      {!enough ? (
        <Panel>
          <EmptyState
            icon={<Lightbulb size={20} />}
            title="Precisamos de mais respostas para um diagnóstico confiável"
            description={`Você respondeu ${dx.totalAttempts} questões. A partir de 10 respostas o diagnóstico começa a separar pontos fortes e pontos de atenção.`}
            action={<LinkButton href="/questoes">Resolver questões</LinkButton>}
          />
        </Panel>
      ) : (
        <section aria-labelledby="dx-title" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="dx-title" className="font-display text-[22px]">
              Diagnóstico de aprendizagem
            </h2>
            <p className="text-[13px] text-ink-3 tabular">
              {dx.totalAttempts} respostas · {Math.round(dx.overallAccuracy * 100)}% de acerto geral
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <DxList
              title="Pontos fortes"
              tone="success"
              empty="Nenhuma disciplina se destacou ainda."
              items={dx.strong.map((s) => ({ id: s.subjectId, label: getSubject(s.subjectId).name, meta: `${s.mastery}% de domínio`, href: `/estudar?disciplina=${s.subjectId}`, color: SUBJECT_COLORS[s.subjectId] }))}
            />
            <DxList
              title="Pontos de atenção"
              tone="warning"
              empty="Nenhuma disciplina abaixo da sua média."
              items={dx.attention.map((s) => ({ id: s.subjectId, label: getSubject(s.subjectId).name, meta: `${s.mastery}% de domínio`, href: `/questoes?disciplina=${s.subjectId}`, color: SUBJECT_COLORS[s.subjectId] }))}
            />
            <DxList title="Alto índice de erro" tone="danger" empty="Nenhum assunto com erro recente acima de 50%." items={topicItems(dx.highError, (t) => `${Math.round(t.recentErrorRate * 100)}% de erro recente`, "questoes")} />
            <DxList title="Precisam de revisão" tone="warning" empty="Nada pendente de revisão." items={topicItems(dx.needsReview, (t) => (t.daysSinceLast !== undefined && t.daysSinceLast >= 14 ? `sem contato há ${t.daysSinceLast} dias` : `${Math.round(t.recentErrorRate * 100)}% de erro recente`), "questoes")} />
            <DxList title="Nunca estudados" tone="neutral" empty="Você já praticou todos os assuntos do seu plano." items={topicItems(dx.neverStudied, () => "nenhuma questão resolvida", "estudar")} />
            <ChartFrame
              title="Tendência de acerto"
              description="Últimas 6 semanas."
              table={{ head: ["Semana", "Questões", "Acerto"], rows: dx.weeklyTrend.map((w) => [formatShortDate(w.weekStart), w.n, w.n ? `${Math.round(w.accuracy * 100)}%` : "—"]) }}
            >
              <LineChart height={170} ariaLabel="Tendência de acerto nas últimas 6 semanas" points={dx.weeklyTrend.map((w) => ({ label: formatShortDate(w.weekStart), value: w.n ? w.accuracy : null, detail: w.n ? `${w.n} questões` : undefined }))} />
            </ChartFrame>
          </div>
        </section>
      )}

      <section aria-labelledby="rec-title" className="space-y-4">
        <div className="flex flex-col gap-3">
          <div>
            <h2 id="rec-title" className="font-display text-[22px]">
              Recomendações
            </h2>
            <p className="text-[13px] text-ink-3">Ordenadas por importância. Abra “Por que esta recomendação?” para ver as evidências.</p>
          </div>
          {kinds.length > 1 && (
            <Segmented
              label="Filtrar recomendações"
              value={filter}
              onChange={setFilter}
              options={[{ value: "todas" as Filter, label: "Todas", count: insights.length }, ...kinds.map((k) => ({ value: k as Filter, label: FILTER_LABEL[k] ?? k, count: insights.filter((i) => i.kind === k).length }))]}
            />
          )}
        </div>
        {visible.length === 0 ? (
          <Panel>
            <EmptyState icon={<Lightbulb size={20} />} title="Sem recomendações no momento" description="Continue estudando: novas recomendações aparecem conforme seus dados mudam." />
          </Panel>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((i) => (
              <InsightCard key={i.id} insight={i} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel>
          <PanelHeader title="Replanejamento" description="Reorganize o cronograma quando a rotina sair do previsto." />
          <div className="space-y-4 px-5 pb-5">
            <div className="flex items-start gap-3 rounded-[12px] bg-canvas p-4">
              <CalendarClock size={18} className="mt-0.5 shrink-0 text-mauve" />
              <div className="text-[13.5px] leading-relaxed text-ink-2">
                {overdue.length > 0 ? (
                  <p>
                    Você tem <strong className="text-ink">{overdue.length} {overdue.length === 1 ? "sessão atrasada" : "sessões atrasadas"}</strong>. O replanejamento redistribui esse conteúdo nos próximos dias, respeitando seu limite diário de {plan?.minutesPerDay ?? 0} minutos.
                  </p>
                ) : (
                  <p>Nenhuma sessão atrasada. Você ainda pode reorganizar o plano se sua disponibilidade mudou.</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <LinkButton href="/planejamento?replanejar=1">{overdue.length ? "Replanejar sessões atrasadas" : "Abrir replanejamento"}</LinkButton>
              <LinkButton href="/planejamento" variant="secondary">
                Ver cronograma
              </LinkButton>
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Como o plano prioriza suas disciplinas" description="Peso nos editais × nível informado × domínio medido." />
          {priorities.length === 0 ? (
            <EmptyState title="Sem plano de estudos" description="Crie seu plano para ver as prioridades calculadas." action={<LinkButton href="/planejamento">Criar plano</LinkButton>} />
          ) : (
            <ol className="divide-y divide-line px-5 pb-3">
              {priorities.map((p, idx) => (
                <li key={p.subjectId} className="flex gap-3 py-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-lilac-soft text-[12px] font-semibold text-ink tabular">{idx + 1}</span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-ink">{getSubject(p.subjectId).name}</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-3">{p.reasons.join(" · ")}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-3">
        <Info size={14} className="mt-0.5 shrink-0" />
        Recomendações são orientações de estudo baseadas nos seus dados, não garantia de resultado. Para acompanhar números detalhados, veja{" "}
        <Link href="/desempenho" className="font-medium text-navy underline decoration-rose underline-offset-4">
          Meu desempenho
        </Link>
        .
      </p>
    </div>
  );
}

function topicItems(list: TopicMastery[], meta: (t: TopicMastery) => string, target: "questoes" | "estudar") {
  return list.map((t) => {
    const found = findTopic(t.topicId);
    return {
      id: t.topicId,
      label: found?.name ?? t.topicId,
      meta: `${found ? getSubject(found.subjectId).name + " · " : ""}${meta(t)}`,
      href: target === "questoes" ? `/questoes?assunto=${t.topicId}` : `/estudar?assunto=${t.topicId}`,
      color: found ? SUBJECT_COLORS[found.subjectId] : undefined,
    };
  });
}

function DxList({ title, items, empty, tone }: { title: string; items: { id: string; label: string; meta: string; href: string; color?: string }[]; empty: string; tone: "success" | "warning" | "danger" | "neutral" }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 4);
  return (
    <Panel className="flex flex-col">
      <PanelHeader title={title} action={<Badge tone={tone}>{items.length}</Badge>} />
      {items.length === 0 ? (
        <p className="px-5 pb-5 text-[13px] text-ink-3">{empty}</p>
      ) : (
        <ul className="px-2 pb-3">
          {shown.map((it) => (
            <li key={it.id}>
              <Link href={it.href} className="flex items-start gap-2.5 rounded-[10px] px-3 py-2 hover:bg-canvas">
                {it.color && <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: it.color }} aria-hidden />}
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] text-ink">{it.label}</span>
                  <span className="block text-[12px] text-ink-3">{it.meta}</span>
                </span>
              </Link>
            </li>
          ))}
          {items.length > 4 && (
            <li className="px-3 pt-1">
              <button type="button" onClick={() => setAll(!all)} className="text-[12.5px] font-medium text-mauve hover:text-ink">
                {all ? "Mostrar menos" : `Ver todos (${items.length})`}
              </button>
            </li>
          )}
        </ul>
      )}
    </Panel>
  );
}
