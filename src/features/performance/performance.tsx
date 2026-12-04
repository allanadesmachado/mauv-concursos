"use client";

import { useState } from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { selectStats, useMemoState, useToday } from "@/store/selectors";
import { buildDiagnosis } from "@/domain/intelligence/diagnosis";
import { dailySeries, examHistory, subjectTotals, weeklySeries } from "@/domain/intelligence/performance";
import { relevantSubjectIds } from "@/domain/planning/planner";
import { getSubject, SUBJECT_COLORS } from "@/data/demo/subjects";
import { addDays, formatMinutes, formatShortDate, toDateKey, WEEKDAY_SHORT, weekdayOf } from "@/lib/date";
import { formatNumber } from "@/lib/cn";
import { BarChart, ChartFrame, HBarList, LineChart } from "@/components/charts/charts";
import { Segmented } from "@/components/ui/form";
import { LinkButton } from "@/components/ui/button";
import { Badge, DemoNotice, EmptyState, PageHeader, Panel, PanelHeader, Stat } from "@/components/ui/primitives";
import { MasteryMap } from "./mastery-map";

type Period = "4" | "8" | "12";
const KIND_LABEL = { simulado: "Simulado", batalha: "Batalha", chefe: "Chefe de fase", diagnostico: "Diagnóstico" } as const;

export function Performance() {
  const today = useToday();
  const isDemo = useAppStore((s) => s.state.isDemo);
  const plan = useAppStore((s) => s.state.plan);
  const [period, setPeriod] = useState<Period>("4");
  const weeks = Number(period);
  const from = addDays(today, -(weeks * 7 - 1));

  const stats = useMemoState(selectStats);
  const diagnosis = useMemoState(buildDiagnosis);
  const weekly = useMemoState((s, t) => weeklySeries(s, t, weeks));
  const daily = useMemoState((s, t) => dailySeries(s, t, weeks * 7));
  const perSubject = useMemoState((s) => subjectTotals(s, relevantSubjectIds(s), from));
  const exams = useMemoState(examHistory);

  const periodAttempts = weekly.reduce((s, w) => s + w.attempts, 0);
  const periodCorrect = weekly.reduce((s, w) => s + w.correct, 0);
  const periodMinutes = weekly.reduce((s, w) => s + w.minutes, 0);
  const activeDays = daily.filter((d) => d.minutes > 0 || d.questions > 0).length;
  const dailyGoal = plan?.minutesPerDay;

  if (stats.questions === 0 && periodMinutes === 0) {
    return (
      <div>
        <PageHeader title="Meu desempenho" description="Sua evolução aparece aqui conforme você estuda e resolve questões." />
        <Panel>
          <EmptyState
            icon={<BarChart3 size={20} />}
            title="Ainda não há dados de desempenho"
            description="Resolva algumas questões ou registre uma sessão de estudo. Os gráficos são calculados com a sua atividade real."
            action={<LinkButton href="/questoes">Resolver questões</LinkButton>}
          />
        </Panel>
      </div>
    );
  }

  // Barras: por dia (4 semanas) ou por semana (8 e 12 semanas).
  const bars =
    weeks === 4
      ? daily.map((d) => ({
          label: d.date === today ? "Hoje" : `${WEEKDAY_SHORT[weekdayOf(d.date)].slice(0, 1)} ${d.date.slice(8)}`,
          value: d.minutes,
          tooltip: (
            <>
              <p className="font-semibold">{formatShortDate(d.date)}</p>
              <p className="text-white/80">{d.minutes ? formatMinutes(d.minutes) : "Sem estudo registrado"}</p>
              {d.questions > 0 && <p className="text-white/60">{d.questions} questões</p>}
            </>
          ),
        }))
      : weekly.map((w) => ({
          label: formatShortDate(w.start),
          value: w.minutes,
          tooltip: (
            <>
              <p className="font-semibold">
                {formatShortDate(w.start)} a {formatShortDate(w.end)}
              </p>
              <p className="text-white/80">{w.minutes ? formatMinutes(w.minutes) : "Sem estudo registrado"}</p>
            </>
          ),
        }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meu desempenho"
        description="Números calculados a partir das suas respostas e sessões registradas neste navegador."
        action={isDemo ? <DemoNotice>Dados fictícios de demonstração</DemoNotice> : undefined}
      />

      {/* Filtro único acima dos gráficos */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[13px] text-ink-3">Período</span>
        <Segmented
          label="Período analisado"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "4", label: "4 semanas" },
            { value: "8", label: "8 semanas" },
            { value: "12", label: "12 semanas" },
          ]}
        />
      </div>

      <Panel className="grid grid-cols-2 gap-5 p-5 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Questões no período" value={formatNumber(periodAttempts)} hint={`${formatNumber(stats.questions)} no total`} />
        <Stat label="Acerto no período" value={periodAttempts ? `${Math.round((periodCorrect / periodAttempts) * 100)}%` : "—"} hint={`Geral: ${Math.round(stats.accuracy * 100)}%`} />
        <Stat label="Tempo de estudo" value={formatMinutes(periodMinutes)} hint={`${activeDays} dias com atividade`} />
        <Stat label="Domínio médio" value={`${stats.masteryNow}%`} hint={stats.evolution === null ? "Evolução disponível após 14 dias" : `${stats.evolution >= 0 ? "+" : ""}${stats.evolution} p.p. em 14 dias`} />
        <Stat label="Melhor sequência" value={`${stats.bestStreak} dias`} hint={`Atual: ${stats.streak}`} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <ChartFrame
          title="Taxa de acerto por semana"
          description="Semanas sem questões aparecem como intervalo na linha."
          table={{
            head: ["Semana", "Questões", "Acerto"],
            rows: weekly.map((w) => [`${formatShortDate(w.start)} a ${formatShortDate(w.end)}`, w.attempts, w.accuracy === null ? "—" : `${Math.round(w.accuracy * 100)}%`]),
          }}
        >
          <LineChart
            ariaLabel="Taxa de acerto semanal"
            reference={{ value: 0.7, label: "Meta de 70%" }}
            points={weekly.map((w) => ({ label: formatShortDate(w.start), value: w.accuracy, detail: w.attempts ? `${w.correct} de ${w.attempts} questões` : undefined }))}
          />
        </ChartFrame>

        <ChartFrame
          title={weeks === 4 ? "Tempo de estudo por dia" : "Tempo de estudo por semana"}
          description="Inclui sessões concluídas e tempo registrado no cronômetro."
          table={{
            head: [weeks === 4 ? "Dia" : "Semana", "Tempo"],
            rows: weeks === 4 ? daily.map((d) => [formatShortDate(d.date), formatMinutes(d.minutes)]) : weekly.map((w) => [`${formatShortDate(w.start)} a ${formatShortDate(w.end)}`, formatMinutes(w.minutes)]),
          }}
        >
          <BarChart
            ariaLabel="Minutos de estudo"
            bars={bars}
            format={(v) => (v === 0 ? "0" : v % 60 === 0 ? `${v / 60}h` : formatMinutes(v))}
            goal={dailyGoal && weeks === 4 ? { value: dailyGoal, label: `Meta diária ${formatMinutes(dailyGoal)}` } : undefined}
          />
        </ChartFrame>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
        <ChartFrame
          title="Acerto por disciplina"
          description="No período selecionado. A cor identifica a disciplina."
          table={{
            head: ["Disciplina", "Questões", "Acerto", "Tempo"],
            rows: perSubject.map((p) => [getSubject(p.subjectId).name, p.attempts, p.attempts ? `${Math.round(p.accuracy * 100)}%` : "—", formatMinutes(p.minutes)]),
          }}
        >
          <HBarList
            ariaLabel="Acerto por disciplina"
            rows={perSubject.map((p) => ({
              id: p.subjectId,
              label: getSubject(p.subjectId).name,
              value: p.accuracy * 100,
              color: SUBJECT_COLORS[p.subjectId],
              valueLabel: p.attempts ? `${Math.round(p.accuracy * 100)}%` : "sem questões",
              tooltip: (
                <>
                  <p className="font-semibold">{getSubject(p.subjectId).name}</p>
                  <p className="text-white/80">
                    {p.correct} de {p.attempts} questões certas
                  </p>
                  <p className="text-white/60">{formatMinutes(p.minutes)} de estudo</p>
                </>
              ),
            }))}
          />
        </ChartFrame>

        <Panel>
          <PanelHeader title="Mapa de domínio" description="Domínio considera acertos recentes e quantidade de prática." />
          <div className="px-5 pb-5">
            <MasteryMap subjects={diagnosis.subjects} />
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Histórico de simulados e desafios"
          description="Simulados, batalhas e chefes de fase concluídos."
          action={<LinkButton href="/simulados" variant="secondary" size="sm">Novo simulado</LinkButton>}
        />
        {exams.length === 0 ? (
          <EmptyState title="Nenhum simulado concluído" description="Faça um simulado para acompanhar sua nota ao longo do tempo." />
        ) : (
          <div className="overflow-x-auto px-5 pb-5">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="text-[12px] text-ink-3">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-3 font-medium">Data</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Atividade</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Tipo</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Acertos</th>
                  <th scope="col" className="py-2 font-medium">Nota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {exams.slice(0, 12).map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5 pr-3 text-ink-2 tabular">{formatShortDate(toDateKey(e.finishedAt))}</td>
                    <td className="py-2.5 pr-3 text-ink">{e.title}</td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={e.kind === "chefe" ? "dark" : e.kind === "simulado" ? "info" : "neutral"}>{KIND_LABEL[e.kind]}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-ink-2 tabular">
                      {e.correct}/{e.questionIds.length}
                    </td>
                    <td className="py-2.5 font-semibold text-ink tabular">{Math.round(e.score * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="text-[12.5px] text-ink-3">
        Quer saber o que fazer com esses números? A <Link href="/intelligence" className="font-medium text-navy underline decoration-rose underline-offset-4">MAUV Intelligence</Link> transforma o diagnóstico em recomendações.
      </p>
    </div>
  );
}
