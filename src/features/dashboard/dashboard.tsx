"use client";

import Link from "next/link";
import { CalendarDays, Flame, Repeat2 } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { selectAgenda, selectMissions, selectStats, useMemoState, useToday } from "@/store/selectors";
import { buildDiagnosis } from "@/domain/intelligence/diagnosis";
import { nextActivity, ruleBasedProvider } from "@/domain/intelligence/insights";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { formatLongDate, formatMinutes, relativeDay } from "@/lib/date";
import { formatNumber } from "@/lib/cn";
import { LinkButton } from "@/components/ui/button";
import { DemoNotice, EmptyState, Panel, PanelHeader, ProgressBar, Ring } from "@/components/ui/primitives";
import { MissionList } from "@/features/quest/mission-list";
import { InsightCard } from "@/features/intelligence/insight-card";
import { MasteryMap } from "@/features/performance/mastery-map";

export function Dashboard() {
  const user = useAppStore((s) => s.state.user);
  const isDemo = useAppStore((s) => s.state.isDemo);
  const plan = useAppStore((s) => s.state.plan);
  const weeklyGoal = plan ? plan.minutesPerDay * plan.weekdays.length : 0;
  const today = useToday();
  const stats = useMemoState(selectStats);
  const missions = useMemoState(selectMissions);
  const agenda = useMemoState((s, t) => selectAgenda(s, t, 7));
  const diagnosis = useMemoState(buildDiagnosis);
  const insights = useMemoState((s, t) => ruleBasedProvider.generate(s, t));
  const next = useMemoState(nextActivity);
  const firstName = user?.name.split(" ")[0] ?? "";
  const { level, next: nextLevel, progress, xpForNext, xpIntoLevel } = stats.level;

  const agendaByDay = agenda.reduce<Record<string, typeof agenda>>((acc, it) => {
    (acc[it.date] ??= []).push(it);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] text-ink-3">{formatLongDate(today)}</p>
          <h1 className="mt-1 font-display text-[28px] leading-tight sm:text-[34px]">
            Olá, {firstName}. Vamos avançar na sua preparação?
          </h1>
        </div>
        {isDemo && <DemoNotice>Dados fictícios de demonstração</DemoNotice>}
      </header>

      {/* Resumo do progresso */}
      <Panel className="grid grid-cols-2 gap-y-5 p-5 sm:grid-cols-3 lg:grid-cols-[1.45fr_repeat(5,1fr)] lg:divide-x lg:divide-line lg:p-0">
        <div className="col-span-2 flex items-center gap-4 sm:col-span-1 lg:px-5 lg:py-5">
          <Ring value={progress} size={58} stroke={5} label={`Progresso no nível ${level.name}`}>
            <span className="font-display text-[18px] tabular">{level.index}</span>
          </Ring>
          <div className="min-w-0">
            <p className="text-[12.5px] text-ink-3">Nível atual</p>
            <p className="font-display text-[21px] leading-tight">{level.name}</p>
            {nextLevel && <p className="text-[11.5px] text-ink-3 tabular">{formatNumber(xpForNext - xpIntoLevel)} XP para {nextLevel.name}</p>}
          </div>
        </div>
        <SummaryStat label="XP acumulado" value={formatNumber(stats.xp)} hint={stats.xpToday ? `+${stats.xpToday} hoje` : "Nenhum XP hoje ainda"} />
        <SummaryStat
          label="Sequência"
          value={
            <span className="inline-flex items-center gap-1.5">
              {stats.streak}
              <Flame size={18} className="text-rose" />
            </span>
          }
          hint={stats.streak === 1 ? "dia de estudo" : "dias seguidos"}
        />
        <SummaryStat label="Horas na semana" value={formatMinutes(stats.weekMinutes)} hint={`Meta: ${formatMinutes(weeklyGoal)}`} />
        <SummaryStat label="Questões resolvidas" value={formatNumber(stats.questions)} hint={stats.questions ? `${Math.round(stats.accuracy * 100)}% de acerto` : "Comece pelo banco"} />
        <SummaryStat
          label="Evolução em 14 dias"
          value={stats.evolution === null ? "—" : `${stats.evolution >= 0 ? "+" : ""}${stats.evolution} p.p.`}
          hint={`Domínio médio: ${stats.masteryNow}%`}
          tone={stats.evolution !== null && stats.evolution > 0 ? "up" : undefined}
        />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          {/* Próxima atividade */}
          <NextActivityCard next={next} />

          {/* Missões do dia */}
          <Panel>
            <PanelHeader
              title="Missões do dia"
              description={`${missions.daily.filter((m) => m.status === "concluida").length} de ${missions.daily.length} concluídas`}
              action={
                <Link href="/quest" className="text-[13px] font-medium text-mauve hover:text-ink">
                  Ver todas
                </Link>
              }
            />
            {missions.daily.length ? <MissionList missions={missions.daily} compact /> : <EmptyState title="Sem missões hoje" />}
          </Panel>

          {/* Recomendações */}
          <section>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <h2 className="text-[15px] font-semibold">Recomendações da MAUV Intelligence</h2>
                <p className="text-[12.5px] text-ink-3">Geradas por regras a partir dos seus dados de estudo</p>
              </div>
              <Link href="/intelligence" className="text-[13px] font-medium text-mauve hover:text-ink">
                Ver diagnóstico
              </Link>
            </div>
            {insights.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {insights.slice(0, 4).map((i) => (
                  <InsightCard key={i.id} insight={i} />
                ))}
              </div>
            ) : (
              <Panel>
                <EmptyState title="Ainda sem recomendações" description="Resolva algumas questões para que a MAUV Intelligence identifique seus pontos fortes e fracos." action={<LinkButton href="/questoes" size="sm">Resolver questões</LinkButton>} />
              </Panel>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {/* Mapa de domínio */}
          <Panel>
            <PanelHeader
              title="Mapa de domínio"
              description="Calculado pelas suas respostas"
              action={
                <Link href="/desempenho" className="text-[13px] font-medium text-mauve hover:text-ink">
                  Detalhes
                </Link>
              }
            />
            <div className="px-5 pb-5">
              {diagnosis.totalAttempts ? (
                <MasteryMap subjects={diagnosis.subjects} />
              ) : (
                <EmptyState title="Seu mapa aparece aqui" description="Cada questão resolvida atualiza o domínio do assunto." />
              )}
            </div>
          </Panel>

          {/* Agenda */}
          <Panel>
            <PanelHeader
              title="Agenda"
              description="Próximos 7 dias"
              action={
                <Link href="/planejamento" className="text-[13px] font-medium text-mauve hover:text-ink">
                  Planejamento
                </Link>
              }
            />
            <div className="px-5 pb-5">
              {Object.keys(agendaByDay).length === 0 ? (
                <EmptyState icon={<CalendarDays size={18} />} title="Nada agendado" description="Crie um cronograma para ver suas sessões aqui." action={<LinkButton href="/planejamento" size="sm">Criar cronograma</LinkButton>} />
              ) : (
                <ol className="space-y-4">
                  {Object.entries(agendaByDay)
                    .slice(0, 3)
                    .map(([date, items]) => (
                      <li key={date}>
                        <p className="text-[12.5px] font-medium text-ink-2">{relativeDay(date, today)}</p>
                        <ul className="mt-1.5 space-y-1.5">
                          {items.slice(0, 4).map((it, idx) => (
                            <li key={idx}>
                              <Link href={it.href} className="flex items-center gap-3 rounded-[10px] px-2 py-1.5 -mx-2 hover:bg-canvas">
                                <span className={it.kind === "revisao" ? "size-2 rounded-full bg-rose" : "size-2 rounded-full bg-navy"} />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13.5px] text-ink">{it.title}</span>
                                  <span className="block truncate text-[12px] text-ink-3">{it.detail}</span>
                                </span>
                                <span className="text-[12px] text-ink-3 tabular">{formatMinutes(it.minutes)}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                </ol>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function SummaryStat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: "up" }) {
  return (
    <div className="min-w-0 lg:px-5 lg:py-5">
      <p className="text-[12.5px] text-ink-3">{label}</p>
      <p className={`mt-1 font-display text-[24px] leading-none tabular ${tone === "up" ? "text-success" : "text-ink"}`}>{value}</p>
      {hint && <p className="mt-1.5 truncate text-[11.5px] text-ink-3">{hint}</p>}
    </div>
  );
}

function NextActivityCard({ next }: { next: ReturnType<typeof nextActivity> }) {
  if (!next) {
    return (
      <section className="rounded-[18px] bg-navy p-6 text-white">
        <p className="text-[12.5px] text-white/55">Próxima atividade</p>
        <h2 className="mt-1 font-display text-[24px]">Dia livre no seu cronograma</h2>
        <p className="mt-1 text-[13.5px] text-white/60">Descansar também faz parte. Se quiser avançar, uma batalha rápida leva menos de 10 minutos.</p>
        <div className="mt-5 flex gap-2">
          <LinkButton href="/quest?aba=batalhas" variant="accent">
            Fazer uma batalha
          </LinkButton>
        </div>
      </section>
    );
  }
  if (next.kind === "revisao") {
    return (
      <section className="rounded-[18px] bg-navy p-6 text-white">
        <p className="text-[12.5px] text-white/55">Próxima atividade</p>
        <h2 className="mt-1 font-display text-[24px]">Revisar {next.due} flashcards</h2>
        <p className="mt-1 text-[13.5px] text-white/60">Suas sessões de hoje estão concluídas. Feche o dia com a revisão programada.</p>
        <LinkButton href="/revisoes" variant="accent" className="mt-5" icon={<Repeat2 size={16} />}>
          Começar revisão
        </LinkButton>
      </section>
    );
  }
  const s = next.session;
  const subject = getSubject(s.subjectId);
  const topic = getTopic(s.topicId);
  const typeLabel = s.type === "teoria" ? "Teoria e resumo" : s.type === "questoes" ? "Bloco de questões" : "Revisão";
  const href = s.type === "questoes" ? `/questoes?disciplina=${s.subjectId}&assunto=${s.topicId}` : `/estudar?sessao=${s.id}`;
  return (
    <section className="relative overflow-hidden rounded-[18px] bg-navy p-6 text-white">
      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[12.5px] text-white/55">Próxima atividade recomendada</p>
          <h2 className="mt-1 font-display text-[26px] leading-tight">{topic.name}</h2>
          <p className="mt-1 text-[13.5px] text-white/65">
            {subject.name} · {typeLabel} · {formatMinutes(s.minutes)}
          </p>
          <div className="mt-4 flex max-w-xs items-center gap-3">
            <ProgressBar value={next.mastery / 100} tone="rose" size="sm" className="bg-white/10" label="Domínio do assunto" />
            <span className="shrink-0 text-[12px] text-white/70 tabular">{next.mastery}% de domínio</span>
          </div>
        </div>
        <LinkButton href={href} variant="accent" size="lg" className="shrink-0">
          {s.type === "questoes" ? "Resolver questões" : "Iniciar sessão"}
        </LinkButton>
      </div>
      <svg aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 h-56 w-56 opacity-20" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="none" stroke="#D78BC7" strokeWidth=".6" />
        <circle cx="50" cy="50" r="32" fill="none" stroke="#D78BC7" strokeWidth=".6" />
        <circle cx="50" cy="50" r="16" fill="none" stroke="#D78BC7" strokeWidth=".6" />
      </svg>
    </section>
  );
}
