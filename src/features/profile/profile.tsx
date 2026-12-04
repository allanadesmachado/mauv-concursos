"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { CircleCheck, CircleDashed, Clock3 } from "lucide-react";
import type { InterestArea, StudyGoal } from "@/domain/types";
import { useAppStore } from "@/store/app-store";
import { selectStats, useMemoState } from "@/store/selectors";
import { ACHIEVEMENTS } from "@/domain/gamification/achievements";
import { LEVELS } from "@/domain/gamification/levels";
import { AREA_LABEL, AVATAR_COLORS, GOAL_LABEL } from "@/domain/profile/labels";
import { weeklySeries } from "@/domain/intelligence/performance";
import type { IntegrationStatus } from "@/services/integrations";
import { useIntegrations } from "@/services/use-integrations";
import { AccountSync } from "./account-sync";
import { QuestionPacks } from "./question-packs";
import { formatLongDate, formatMinutes, formatShortDate, toDateKey, WEEKDAY_SHORT } from "@/lib/date";
import { cn, formatNumber } from "@/lib/cn";
import { Button, LinkButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Chip, Field, Input, Select, Toggle } from "@/components/ui/form";
import { Badge, DemoNotice, PageHeader, Panel, PanelHeader, ProgressBar } from "@/components/ui/primitives";
import { PlanSettingsDialog } from "@/features/planning/planning";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome (mínimo 2 caracteres)."),
  email: z.union([z.literal(""), z.string().trim().email("E-mail inválido.")]),
});

const STATUS: Record<IntegrationStatus, { label: string; tone: "success" | "warning" | "neutral"; icon: typeof CircleCheck }> = {
  ativo: { label: "Ativo", tone: "success", icon: CircleCheck },
  "nao-configurado": { label: "Não configurado", tone: "warning", icon: CircleDashed },
  planejado: { label: "Planejado", tone: "neutral", icon: Clock3 },
};

export function Profile() {
  const state = useAppStore((s) => s.state);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const notify = useAppStore((s) => s.notify);
  const resetAll = useAppStore((s) => s.resetAll);
  const router = useRouter();
  const stats = useMemoState(selectStats);
  const integrationList = useIntegrations();
  const history = useMemoState((s, t) => weeklySeries(s, t, 6));
  const user = state.user!;

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [goal, setGoal] = useState<StudyGoal>(user.goal);
  const [areas, setAreas] = useState<InterestArea[]>(user.areas);
  const [color, setColor] = useState(user.avatarColor);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [planOpen, setPlanOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const dirty = name !== user.name || email !== user.email || goal !== user.goal || color !== user.avatarColor || areas.join() !== user.areas.join();
  const contests = state.contests.filter((c) => state.plan?.contestIds.includes(c.id));
  const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]);
  const initials = (name.trim() || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  function save() {
    const parsed = profileSchema.safeParse({ name, email });
    if (!parsed.success) {
      const e: typeof errors = {};
      for (const i of parsed.error.issues) e[i.path[0] as "name" | "email"] ??= i.message;
      setErrors(e);
      return;
    }
    setErrors({});
    updateProfile({ name: name.trim(), email: email.trim(), goal, areas, avatarColor: color });
    notify({ tone: "success", title: "Perfil atualizado" });
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Meu perfil" description="Seus dados, metas e preferências." action={state.isDemo ? <DemoNotice>Perfil fictício de demonstração</DemoNotice> : undefined} />

      {/* Identidade + nível */}
      <Panel className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full font-display text-[24px] text-white" style={{ background: color }} aria-hidden>
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[24px] leading-tight">{user.name}</p>
          <p className="text-[13px] text-ink-3">
            {GOAL_LABEL[user.goal].label} · estudando desde {formatLongDate(toDateKey(user.createdAt))}
          </p>
        </div>
        <div className="w-full sm:w-72">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="font-semibold text-ink">
              Nível {stats.level.level.index} · {stats.level.level.name}
            </span>
            <span className="text-ink-3 tabular">{formatNumber(stats.xp)} XP</span>
          </div>
          <ProgressBar className="mt-2" value={stats.level.progress} label="Progresso de nível" />
          <p className="mt-1.5 text-[12px] text-ink-3">{stats.level.next ? `${formatNumber(stats.level.xpForNext - stats.level.xpIntoLevel)} XP para ${stats.level.next.name}` : "Nível máximo alcançado"}</p>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <Panel>
          <PanelHeader title="Dados pessoais e objetivo" />
          <form
            className="space-y-5 px-5 pb-5"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome" htmlFor="p-name" error={errors.name}>
                <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} autoComplete="name" />
              </Field>
              <Field label="E-mail" htmlFor="p-email" error={errors.email} hint="Usado apenas para identificação. Ainda não enviamos e-mails.">
                <Input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} autoComplete="email" />
              </Field>
              <Field label="Objetivo principal" htmlFor="p-goal">
                <Select id="p-goal" value={goal} onChange={(e) => setGoal(e.target.value as StudyGoal)}>
                  {(Object.keys(GOAL_LABEL) as StudyGoal[]).map((g) => (
                    <option key={g} value={g}>
                      {GOAL_LABEL[g].label}
                    </option>
                  ))}
                </Select>
              </Field>
              <div>
                <p className="mb-1.5 text-[13px] font-medium">Cor do avatar</p>
                <div className="flex gap-2" role="radiogroup" aria-label="Cor do avatar">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={color === c}
                      aria-label={`Cor ${c}`}
                      onClick={() => setColor(c)}
                      className={cn("size-8 rounded-full ring-offset-2 transition", color === c ? "ring-2 ring-navy" : "hover:ring-2 hover:ring-line")}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium">Áreas de interesse</p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(AREA_LABEL) as InterestArea[]).map((a) => (
                  <Chip key={a} selected={areas.includes(a)} onClick={() => setAreas(areas.includes(a) ? areas.filter((x) => x !== a) : [...areas, a])}>
                    {AREA_LABEL[a]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={!dirty}>
                Salvar perfil
              </Button>
              {dirty && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setName(user.name);
                    setEmail(user.email);
                    setGoal(user.goal);
                    setAreas(user.areas);
                    setColor(user.avatarColor);
                    setErrors({});
                  }}
                >
                  Descartar alterações
                </Button>
              )}
            </div>
          </form>
        </Panel>

        <Panel>
          <PanelHeader title="Rotina e concursos" action={<Button size="sm" variant="secondary" onClick={() => setPlanOpen(true)}>Ajustar</Button>} />
          <dl className="space-y-3 px-5 pb-5 text-[13.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">Tempo por dia</dt>
              <dd className="font-medium text-ink">{state.plan ? formatMinutes(state.plan.minutesPerDay) : "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">Dias de estudo</dt>
              <dd className="text-right font-medium text-ink">{state.plan ? [1, 2, 3, 4, 5, 6, 0].filter((d) => state.plan!.weekdays.includes(d as 0)).map((d) => WEEKDAY_SHORT[d]).join(", ") : "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">Meta semanal</dt>
              <dd className="font-medium text-ink">{state.plan ? formatMinutes(state.plan.minutesPerDay * state.plan.weekdays.length) : "—"}</dd>
            </div>
            <div>
              <dt className="mb-1.5 text-ink-3">Concursos do plano</dt>
              <dd>
                {contests.length === 0 ? (
                  <Link href="/editais" className="text-[13px] font-medium text-navy underline decoration-rose underline-offset-4">
                    Escolher concursos
                  </Link>
                ) : (
                  <ul className="space-y-1.5">
                    {contests.map((c) => (
                      <li key={c.id} className="text-ink">
                        {c.name} <span className="text-ink-3">· {c.organization}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel>
          <PanelHeader title="Histórico de evolução" description="Últimas 6 semanas" />
          <div className="overflow-x-auto px-5 pb-5">
            <table className="w-full min-w-[380px] text-left text-[13px]">
              <thead className="text-[12px] text-ink-3">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-3 font-medium">Semana</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Estudo</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Questões</th>
                  <th scope="col" className="py-2 font-medium">Acerto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...history].reverse().map((w) => (
                  <tr key={w.start}>
                    <td className="py-2.5 pr-3 text-ink tabular">
                      {formatShortDate(w.start)} a {formatShortDate(w.end)}
                    </td>
                    <td className="py-2.5 pr-3 text-ink-2 tabular">{w.minutes ? formatMinutes(w.minutes) : "—"}</td>
                    <td className="py-2.5 pr-3 text-ink-2 tabular">{w.attempts || "—"}</td>
                    <td className="py-2.5 font-medium text-ink tabular">{w.accuracy === null ? "—" : `${Math.round(w.accuracy * 100)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Link href="/desempenho" className="mt-3 inline-block text-[13px] font-medium text-navy underline decoration-rose underline-offset-4">
              Ver gráficos completos
            </Link>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Conquistas" description={`${unlocked.length} de ${ACHIEVEMENTS.length} desbloqueadas`} action={<LinkButton href="/quest?aba=conquistas" size="sm" variant="secondary">Ver todas</LinkButton>} />
          <div className="px-5 pb-5">
            {unlocked.length === 0 ? (
              <p className="text-[13px] text-ink-3">Nenhuma conquista ainda. A primeira costuma vir após uma semana de estudo.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {unlocked.map((a) => (
                  <li key={a.id}>
                    <Badge tone="dark" className="px-3 py-1">
                      {a.name}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[12.5px] text-ink-3">
              Níveis: {LEVELS.map((l) => l.name).join(" → ")}
            </p>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel>
          <PanelHeader title="Notificações" description="Preferências salvas para quando os lembretes estiverem disponíveis. Nesta versão, avisos aparecem só dentro do app." />
          <div className="divide-y divide-line px-5 pb-2">
            {(
              [
                ["dailyReminder", "Lembrete diário de estudo", "No horário da sua rotina."],
                ["reviewAlerts", "Revisões vencidas", "Quando flashcards ou assuntos precisarem de revisão."],
                ["weeklyReport", "Resumo semanal", "Tempo, acertos e evolução da semana."],
                ["achievements", "Conquistas e níveis", "Quando você desbloquear algo novo."],
              ] as const
            ).map(([key, label, description]) => (
              <Toggle
                key={key}
                label={label}
                description={description}
                checked={user.notifications[key]}
                onChange={(v) => updateProfile({ notifications: { ...user.notifications, [key]: v } })}
              />
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Integrações e dados" description="Conta, conteúdo licenciado e o que está ligado neste site." />
          <AccountSync isDemo={state.isDemo} />
          <ul className="divide-y divide-line px-5">
            {integrationList.map((i) => {
              const st = STATUS[i.status];
              return (
                <li key={i.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-ink">{i.name}</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-3">{i.description}</p>
                  </div>
                  <Badge tone={st.tone} className="shrink-0">
                    <st.icon size={12} /> {st.label}
                  </Badge>
                </li>
              );
            })}
          </ul>
          <QuestionPacks />
          <div className="border-t border-line px-5 py-4">
            <p className="text-[13.5px] font-medium text-ink">Apagar dados deste navegador</p>
            <p className="mt-0.5 text-[12.5px] text-ink-3">Remove perfil, plano, respostas e progresso. Não é possível desfazer.</p>
            <Button variant="danger" size="sm" className="mt-3" onClick={() => setResetOpen(true)}>
              Apagar todos os dados
            </Button>
          </div>
        </Panel>
      </div>

      <PlanSettingsDialog open={planOpen} onClose={() => setPlanOpen(false)} />
      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        tone="danger"
        title="Apagar todos os dados?"
        description="Seu perfil, plano de estudos, respostas, XP e conquistas serão removidos deste navegador. Esta ação não pode ser desfeita."
        confirmLabel="Apagar dados"
        onConfirm={() => {
          resetAll();
          router.replace("/");
        }}
      />
    </div>
  );
}
