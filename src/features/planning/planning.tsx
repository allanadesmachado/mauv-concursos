"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CalendarPlus, Check, ChevronLeft, ChevronRight, MoveRight, RotateCcw, Settings2, Undo2 } from "lucide-react";
import type { PlanSettings, StudySession } from "@/domain/types";
import { useAppStore } from "@/store/app-store";
import { useToday } from "@/store/selectors";
import { SUBJECTS, getSubject, getTopic, SUBJECT_COLORS } from "@/data/demo/subjects";
import { overdueSessions, previewReplan, subjectPriorities, type ReplanPreview } from "@/domain/planning/planner";
import { addDays, formatMinutes, formatShortDate, relativeDay, startOfWeek, weekDays, WEEKDAY_SHORT, weekdayOf, toDateKey } from "@/lib/date";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Chip, Field, Select, Segmented } from "@/components/ui/form";
import { Badge, EmptyState, PageHeader, Panel, PanelHeader, ProgressBar } from "@/components/ui/primitives";
import { KnowledgeGrid, MinutesPicker, WeekdayPicker } from "./plan-inputs";

const TYPE_LABEL = { teoria: "Teoria", questoes: "Questões", revisao: "Revisão" } as const;

export function Planning() {
  const params = useSearchParams();
  const state = useAppStore((s) => s.state);
  const completeSession = useAppStore((s) => s.completeSession);
  const undoSession = useAppStore((s) => s.undoSession);
  const moveSession = useAppStore((s) => s.moveSession);
  const today = useToday();
  const [weekStart, setWeekStart] = useState(startOfWeek(today));
  const [view, setView] = useState<"semana" | "lista">("semana");
  const [mobileDay, setMobileDay] = useState(today);
  const [settingsOpen, setSettingsOpen] = useState(!state.plan);
  const [replanOpen, setReplanOpen] = useState(params.get("replanejar") === "1");
  const [selected, setSelected] = useState<StudySession | null>(null);

  const days = weekDays(weekStart);
  const weekSessions = state.sessions.filter((s) => s.date >= days[0] && s.date <= days[6]);
  const overdue = overdueSessions(state.sessions, today);
  // Sessões remarcadas não contam duas vezes: só vale a cópia nova.
  const planned = weekSessions.filter((s) => !(s.status === "perdida" && state.sessions.some((x) => x.rescheduledFrom === s.id)));
  const plannedMin = planned.reduce((a, s) => a + s.minutes, 0);
  const doneMin = weekSessions.filter((s) => s.status === "concluida").reduce((a, s) => a + s.minutes, 0);
  const priorities = useMemo(() => (state.plan ? subjectPriorities(state, state.plan, today) : []), [state, today]);

  const bySubject = new Map<string, { planned: number; done: number }>();
  for (const s of planned) {
    const v = bySubject.get(s.subjectId) ?? { planned: 0, done: 0 };
    v.planned += s.minutes;
    if (s.status === "concluida") v.done += s.minutes;
    bySubject.set(s.subjectId, v);
  }

  const sessionCard = (s: StudySession, compact = false) => {
    const topic = getTopic(s.topicId);
    const subject = getSubject(s.subjectId);
    const isPast = s.date < today;
    return (
      <button
        key={s.id}
        type="button"
        onClick={() => setSelected(s)}
        className={cn(
          "group w-full rounded-[11px] border p-2.5 text-left transition hover:shadow-[0_4px_14px_-6px_rgba(23,23,42,.25)]",
          s.status === "concluida" ? "border-success/30 bg-success-soft/50" : s.status === "perdida" ? "border-dashed border-line bg-transparent opacity-60" : isPast ? "border-warning/50 bg-warning-soft/40" : "border-line bg-white",
        )}
      >
        <div className="flex items-center gap-1.5">
          <span className="size-2 shrink-0 rounded-full" style={{ background: SUBJECT_COLORS[s.subjectId] }} />
          <span className="truncate text-[11.5px] text-ink-3">
            {TYPE_LABEL[s.type]} · {formatMinutes(s.minutes)}
          </span>
          {s.status === "concluida" && <Check size={13} className="ml-auto shrink-0 text-success" />}
        </div>
        <p className={cn("mt-1 text-[12.5px] font-medium leading-snug text-ink", compact ? "line-clamp-2" : "", s.status === "perdida" && "line-through")}>{topic.name}</p>
        {!compact && <p className="text-[12px] text-ink-3">{subject.short}</p>}
      </button>
    );
  };

  return (
    <div>
      <PageHeader
        title="Meu planejamento"
        description="Seu cronograma considera o peso das disciplinas, seu nível, seu desempenho e as revisões pendentes."
        action={
          <>
            <Button variant="secondary" icon={<RotateCcw size={15} />} onClick={() => setReplanOpen(true)} disabled={!state.plan}>
              Replanejar
            </Button>
            <Button icon={<Settings2 size={15} />} onClick={() => setSettingsOpen(true)}>
              {state.plan ? "Configurar plano" : "Criar plano"}
            </Button>
          </>
        }
      />

      {overdue.length > 0 && (
        <div className="mb-5 flex flex-col gap-3 rounded-[14px] border border-warning/50 bg-warning-soft/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-[13.5px]">
            <AlertTriangle size={17} className="shrink-0 text-warning" />
            {overdue.length} {overdue.length === 1 ? "sessão ficou para trás" : "sessões ficaram para trás"}. Imprevistos acontecem: reorganize sem perder o conteúdo.
          </p>
          <Button size="sm" onClick={() => setReplanOpen(true)}>
            Reorganizar agora
          </Button>
        </div>
      )}

      {!state.plan ? (
        <Panel>
          <EmptyState icon={<CalendarPlus size={18} />} title="Você ainda não tem um cronograma" description="Informe seu tempo disponível e seus concursos para gerar as próximas duas semanas." action={<Button onClick={() => setSettingsOpen(true)}>Criar plano</Button>} />
        </Panel>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
          <Panel className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" aria-label="Semana anterior" onClick={() => setWeekStart(addDays(weekStart, -7))}>
                  <ChevronLeft size={15} />
                </Button>
                <p className="min-w-40 text-center text-[14px] font-semibold tabular">
                  {formatShortDate(days[0])} – {formatShortDate(days[6])}
                </p>
                <Button variant="secondary" size="sm" aria-label="Próxima semana" onClick={() => setWeekStart(addDays(weekStart, 7))}>
                  <ChevronRight size={15} />
                </Button>
                {weekStart !== startOfWeek(today) && (
                  <Button variant="ghost" size="sm" onClick={() => setWeekStart(startOfWeek(today))}>
                    Hoje
                  </Button>
                )}
              </div>
              <Segmented label="Visualização" value={view} onChange={setView} className="hidden md:inline-flex" options={[{ value: "semana", label: "Calendário" }, { value: "lista", label: "Lista" }]} />
            </div>

            {/* Celular: seletor de dia + lista */}
            <div className="md:hidden">
              <div className="scrollbar-none flex gap-1.5 overflow-x-auto px-5 pb-3">
                {days.map((d) => {
                  const n = weekSessions.filter((s) => s.date === d && s.status !== "perdida").length;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setMobileDay(d)}
                      aria-pressed={mobileDay === d}
                      className={cn("flex w-12 shrink-0 flex-col items-center rounded-[12px] py-2", mobileDay === d ? "bg-navy text-white" : d === today ? "bg-rose-soft" : "bg-canvas")}
                    >
                      <span className="text-[11px] opacity-70">{WEEKDAY_SHORT[weekdayOf(d)]}</span>
                      <span className="font-display text-[18px] tabular">{Number(d.slice(8))}</span>
                      <span className={cn("mt-0.5 size-1 rounded-full", n ? (mobileDay === d ? "bg-rose" : "bg-mauve") : "bg-transparent")} />
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2 px-5 pb-5">
                {weekSessions.filter((s) => s.date === mobileDay).length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-ink-3">Dia livre no cronograma.</p>
                ) : (
                  weekSessions
                    .filter((s) => s.date === mobileDay)
                    .sort((a, b) => a.order - b.order)
                    .map((s) => sessionCard(s))
                )}
              </div>
            </div>

            {/* Desktop: calendário ou lista */}
            <div className="hidden md:block">
              {view === "semana" ? (
                <div className="grid grid-cols-7 gap-2 px-5 pb-5">
                  {days.map((d) => {
                    const list = weekSessions.filter((s) => s.date === d).sort((a, b) => a.order - b.order);
                    const isStudyDay = state.plan!.weekdays.includes(weekdayOf(d));
                    return (
                      <div key={d} className="min-w-0">
                        <div className={cn("mb-2 rounded-[10px] px-2 py-1.5 text-center", d === today ? "bg-navy text-white" : "")}>
                          <p className={cn("text-[11px]", d === today ? "text-white/70" : "text-ink-3")}>{WEEKDAY_SHORT[weekdayOf(d)]}</p>
                          <p className="font-display text-[18px] leading-none tabular">{Number(d.slice(8))}</p>
                        </div>
                        <div className="space-y-1.5">
                          {list.length ? list.map((s) => sessionCard(s, true)) : <p className="pt-3 text-center text-[11.5px] text-ink-3">{isStudyDay ? "—" : "Descanso"}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {weekSessions.length === 0 && <li className="px-5 py-8 text-center text-[13px] text-ink-3">Nenhuma sessão nesta semana.</li>}
                  {weekSessions
                    .slice()
                    .sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order)
                    .map((s) => (
                      <li key={s.id} className="flex items-center gap-4 px-5 py-3">
                        <span className="w-24 shrink-0 text-[12.5px] text-ink-3">{relativeDay(s.date, today)}</span>
                        <span className="size-2 shrink-0 rounded-full" style={{ background: SUBJECT_COLORS[s.subjectId] }} />
                        <div className="min-w-0 flex-1">
                          <p className={cn("truncate text-[13.5px] font-medium", s.status === "perdida" && "line-through text-ink-3")}>{getTopic(s.topicId).name}</p>
                          <p className="text-[12px] text-ink-3">
                            {getSubject(s.subjectId).short} · {TYPE_LABEL[s.type]} · {formatMinutes(s.minutes)}
                          </p>
                        </div>
                        <StatusBadge s={s} today={today} />
                        {s.status === "planejada" ? (
                          <Button size="sm" variant="secondary" onClick={() => completeSession(s.id)}>
                            Concluir
                          </Button>
                        ) : s.status === "concluida" ? (
                          <Button size="sm" variant="ghost" onClick={() => undoSession(s.id)}>
                            Desfazer
                          </Button>
                        ) : (
                          <span className="w-[74px]" />
                        )}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </Panel>

          <div className="space-y-6">
            <Panel className="p-5">
              <p className="text-[14px] font-semibold">Planejado × realizado</p>
              <p className="text-[12.5px] text-ink-3">Nesta semana</p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-[30px] tabular">{formatMinutes(doneMin)}</span>
                <span className="text-[13px] text-ink-3">de {formatMinutes(plannedMin)}</span>
              </div>
              <ProgressBar value={plannedMin ? doneMin / plannedMin : 0} className="mt-2" label="Horas realizadas da semana" />
              <div className="mt-5 grid grid-cols-7 items-end gap-1.5" style={{ height: 80 }} aria-label="Minutos por dia">
                {days.map((d) => {
                  const p = weekSessions.filter((s) => s.date === d && s.status !== "perdida").reduce((a, s) => a + s.minutes, 0) || weekSessions.filter((s) => s.date === d).reduce((a, s) => a + s.minutes, 0);
                  const done = weekSessions.filter((s) => s.date === d && s.status === "concluida").reduce((a, s) => a + s.minutes, 0);
                  const max = state.plan!.minutesPerDay * 1.3;
                  return (
                    <div key={d} className="relative flex h-full flex-col justify-end" title={`${WEEKDAY_SHORT[weekdayOf(d)]}: ${formatMinutes(done)} de ${formatMinutes(p)}`}>
                      <div className="relative w-full rounded-t-[4px] bg-line" style={{ height: `${Math.min(100, (p / max) * 100)}%` }}>
                        <div className="absolute inset-x-0 bottom-0 rounded-t-[4px] bg-navy" style={{ height: p ? `${(done / p) * 100}%` : 0 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1.5 text-center text-[10.5px] text-ink-3">
                {days.map((d) => (
                  <span key={d}>{WEEKDAY_SHORT[weekdayOf(d)].slice(0, 1)}</span>
                ))}
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="Progresso por disciplina" description="Minutos concluídos na semana" />
              <ul className="space-y-3 px-5 pb-5">
                {[...bySubject.entries()].map(([sid, v]) => (
                  <li key={sid}>
                    <div className="flex justify-between text-[13px]">
                      <span>{getSubject(sid).short}</span>
                      <span className="text-ink-3 tabular">
                        {formatMinutes(v.done)} / {formatMinutes(v.planned)}
                      </span>
                    </div>
                    <ProgressBar value={v.planned ? v.done / v.planned : 0} size="sm" tone="mauve" className="mt-1.5" />
                  </li>
                ))}
                {bySubject.size === 0 && <li className="text-[13px] text-ink-3">Nenhuma sessão nesta semana.</li>}
              </ul>
            </Panel>

            <Panel>
              <PanelHeader title="Por que esta distribuição?" description="Ordem de prioridade calculada" />
              <ol className="space-y-3 px-5 pb-5">
                {priorities.slice(0, 6).map((p, i) => (
                  <li key={p.subjectId} className="flex gap-3">
                    <span className="mt-0.5 font-display text-[15px] text-mauve tabular">{i + 1}</span>
                    <div>
                      <p className="text-[13.5px] font-medium">{getSubject(p.subjectId).name}</p>
                      <p className="text-[12px] leading-relaxed text-ink-3">{p.reasons.join(" · ")}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
        </div>
      )}

      <SessionDialog
        session={selected}
        today={today}
        onClose={() => setSelected(null)}
        onComplete={(id) => {
          completeSession(id);
          setSelected(null);
        }}
        onUndo={(id) => {
          undoSession(id);
          setSelected(null);
        }}
        onMove={(id, d) => {
          moveSession(id, d);
          setSelected(null);
        }}
      />
      <PlanSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ReplanDialog open={replanOpen} onClose={() => setReplanOpen(false)} />
    </div>
  );
}

function StatusBadge({ s, today }: { s: StudySession; today: string }) {
  if (s.status === "concluida") return <Badge tone="success">Concluída</Badge>;
  if (s.status === "perdida") return <Badge>{s.rescheduledFrom ? "Remarcada" : "Não realizada"}</Badge>;
  if (s.date < today) return <Badge tone="warning">Atrasada</Badge>;
  if (s.rescheduledFrom) return <Badge tone="info">Remarcada</Badge>;
  return <Badge tone="neutral">Planejada</Badge>;
}

function SessionDialog({
  session,
  today,
  onClose,
  onComplete,
  onUndo,
  onMove,
}: {
  session: StudySession | null;
  today: string;
  onClose: () => void;
  onComplete: (id: string) => void;
  onUndo: (id: string) => void;
  onMove: (id: string, date: string) => void;
}) {
  const [moveTo, setMoveTo] = useState("");
  const sessions = useAppStore((s) => s.state.sessions);
  const state_hasCopy = (x: StudySession) => sessions.some((o) => o.rescheduledFrom === x.id);
  if (!session) return <Dialog open={false} onClose={onClose} title="" />;
  const topic = getTopic(session.topicId);
  const options = Array.from({ length: 10 }, (_, i) => addDays(today, i)).filter((d) => d !== session.date);
  const studyHref = session.type === "questoes" ? `/questoes?disciplina=${session.subjectId}&assunto=${session.topicId}` : `/estudar?sessao=${session.id}`;
  return (
    <Dialog
      open
      onClose={() => {
        setMoveTo("");
        onClose();
      }}
      title={topic.name}
      description={`${getSubject(session.subjectId).name} · ${TYPE_LABEL[session.type]} · ${formatMinutes(session.minutes)} · ${relativeDay(session.date, today)}`}
      footer={
        session.status === "concluida" ? (
          <Button variant="secondary" icon={<Undo2 size={15} />} onClick={() => onUndo(session.id)}>
            Desfazer conclusão
          </Button>
        ) : session.status === "planejada" ? (
          <>
            <Link href={studyHref} className="inline-flex h-10 items-center rounded-[10px] px-4 text-[14px] font-medium text-ink-2 hover:bg-lilac-soft/60">
              Abrir conteúdo
            </Link>
            <Button icon={<Check size={15} />} onClick={() => onComplete(session.id)}>
              Marcar como concluída
            </Button>
          </>
        ) : undefined
      }
    >
      {session.status === "perdida" ? (
        <p className="text-[14px] text-ink-2">
          Esta sessão não foi realizada no dia planejado.{" "}
          {state_hasCopy(session) ? "Ela já foi remarcada pelo replanejamento." : "Use o replanejamento para redistribuir sessões pendentes."}
        </p>
      ) : session.status === "concluida" ? (
        <p className="text-[14px] text-ink-2">Sessão concluída. Desfazer reabre a sessão e estorna o XP recebido.</p>
      ) : (
        <div className="space-y-4">
          <p className="text-[14px] leading-relaxed text-ink-2">
            {session.type === "teoria"
              ? "Leia o resumo e use o modo foco para registrar o tempo."
              : session.type === "questoes"
                ? "Resolva questões deste assunto no banco; cada resposta atualiza seu domínio."
                : "Revise o resumo e os flashcards do assunto."}
          </p>
          <div className="flex items-end gap-2">
            <Field label="Reorganizar para outro dia" htmlFor="move-day" className="flex-1">
              <Select id="move-day" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                <option value="">Escolha o dia</option>
                {options.map((d) => (
                  <option key={d} value={d}>
                    {relativeDay(d, today)} · {formatShortDate(d)}
                  </option>
                ))}
              </Select>
            </Field>
            <Button variant="secondary" icon={<MoveRight size={15} />} disabled={!moveTo} onClick={() => onMove(session.id, moveTo)}>
              Mover
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function PlanSettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useAppStore((s) => s.state);
  const savePlan = useAppStore((s) => s.savePlan);
  const initial: PlanSettings = state.plan ?? {
    minutesPerDay: 120,
    weekdays: [1, 2, 3, 4, 5],
    contestIds: state.contests.filter((c) => c.favorite).map((c) => c.id),
    prioritySubjectIds: [],
    knowledge: {},
    blockMinutes: 50,
  };
  const [form, setForm] = useState<PlanSettings>(initial);
  const [confirm, setConfirm] = useState(false);
  const subjectIds = useMemo(() => {
    const ids = new Set<string>();
    state.contests.filter((c) => form.contestIds.includes(c.id)).forEach((c) => c.subjects.forEach((s) => ids.add(s.subjectId)));
    form.prioritySubjectIds.forEach((s) => ids.add(s));
    return ids.size ? [...ids] : SUBJECTS.map((s) => s.id);
  }, [state.contests, form.contestIds, form.prioritySubjectIds]);
  const invalid = form.weekdays.length === 0 || (form.contestIds.length === 0 && form.prioritySubjectIds.length === 0);

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        size="lg"
        title={state.plan ? "Configurar plano de estudos" : "Criar plano de estudos"}
        description="Ao salvar, as próximas duas semanas são reorganizadas. O histórico e as sessões concluídas são preservados."
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={invalid} onClick={() => (state.plan ? setConfirm(true) : (savePlan(form), onClose()))}>
              {state.plan ? "Salvar e reorganizar" : "Gerar cronograma"}
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="mb-2 text-[13px] font-medium">Horas disponíveis por dia</p>
              <MinutesPicker value={form.minutesPerDay} onChange={(v) => setForm({ ...form, minutesPerDay: v })} />
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium">Dias da semana</p>
              <WeekdayPicker value={form.weekdays} onChange={(v) => setForm({ ...form, weekdays: v })} />
              <p className="mt-2 text-[12px] text-ink-3">Total: {formatMinutes(form.minutesPerDay * form.weekdays.length)} por semana</p>
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium">Concursos considerados</p>
            {state.contests.length === 0 ? (
              <p className="text-[13px] text-ink-3">
                Nenhum concurso cadastrado. <Link href="/editais" className="text-mauve underline">Adicionar concursos</Link>
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {state.contests.map((c) => (
                  <Chip key={c.id} selected={form.contestIds.includes(c.id)} onClick={() => setForm({ ...form, contestIds: form.contestIds.includes(c.id) ? form.contestIds.filter((x) => x !== c.id) : [...form.contestIds, c.id] })}>
                    {c.name}
                  </Chip>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium">Matérias prioritárias</p>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((s) => (
                <Chip
                  key={s.id}
                  selected={form.prioritySubjectIds.includes(s.id)}
                  onClick={() => setForm({ ...form, prioritySubjectIds: form.prioritySubjectIds.includes(s.id) ? form.prioritySubjectIds.filter((x) => x !== s.id) : [...form.prioritySubjectIds, s.id] })}
                >
                  {s.short}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium">Seu nível de conhecimento</p>
            <KnowledgeGrid subjectIds={subjectIds} value={form.knowledge} onChange={(v) => setForm({ ...form, knowledge: v })} />
          </div>
          <Field label="Duração de cada bloco" htmlFor="block">
            <Select id="block" value={form.blockMinutes} onChange={(e) => setForm({ ...form, blockMinutes: Number(e.target.value) })} className="max-w-xs">
              <option value={25}>25 min (pomodoro)</option>
              <option value={40}>40 min</option>
              <option value={50}>50 min</option>
              <option value={60}>60 min</option>
            </Select>
          </Field>
          {invalid && <p className="text-[13px] text-danger">Escolha ao menos um dia e um concurso ou matéria prioritária.</p>}
        </div>
      </Dialog>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reorganizar o cronograma?"
        description="As sessões planejadas a partir de hoje serão substituídas por um novo cronograma. Sessões concluídas e o histórico continuam salvos."
        confirmLabel="Reorganizar"
        onConfirm={() => {
          savePlan(form);
          onClose();
        }}
      />
    </>
  );
}

function ReplanDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useAppStore((s) => s.state);
  const applyReplan = useAppStore((s) => s.applyReplan);
  const today = useToday();
  const overdue = overdueSessions(state.sessions, today);
  const todays = state.sessions.filter((s) => s.date === today && s.status === "planejada");
  const [mode, setMode] = useState<"atrasadas" | "hoje">(overdue.length ? "atrasadas" : "hoje");

  const preview: ReplanPreview | null = useMemo(() => {
    if (!state.plan) return null;
    const ids = (mode === "atrasadas" ? overdue : todays).map((s) => s.id);
    if (!ids.length) return null;
    const start = mode === "hoje" ? addDays(today, 1) : today;
    return previewReplan(state.sessions, state.plan, ids, start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sessions, state.plan, mode, today]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Replanejar cronograma"
      description="Veja como as sessões serão redistribuídas antes de confirmar."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!preview || preview.moves.length + preview.unplaced.length === 0}
            onClick={() => {
              if (preview) applyReplan(preview);
              onClose();
            }}
          >
            Confirmar replanejamento
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { id: "atrasadas" as const, title: "Redistribuir atrasadas", desc: `${overdue.length} sessão(ões) de dias anteriores` },
            { id: "hoje" as const, title: "Perdi o dia de hoje", desc: `${todays.length} sessão(ões) planejada(s) para hoje` },
          ].map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setMode(o.id)}
              aria-pressed={mode === o.id}
              className={cn("rounded-[12px] border p-3.5 text-left transition", mode === o.id ? "border-navy ring-1 ring-navy" : "border-line hover:border-lilac")}
            >
              <p className="text-[14px] font-semibold">{o.title}</p>
              <p className="text-[12.5px] text-ink-3">{o.desc}</p>
            </button>
          ))}
        </div>
        {!preview ? (
          <p className="rounded-[12px] bg-canvas px-4 py-3 text-[13.5px] text-ink-2">Nada para reorganizar nesta opção.</p>
        ) : (
          <div>
            <p className="mb-2 text-[13px] font-medium">Pré-visualização</p>
            <ul className="divide-y divide-line rounded-[12px] border border-line">
              {preview.moves.map((mv) => {
                const s = state.sessions.find((x) => x.id === mv.sessionId)!;
                return (
                  <li key={mv.sessionId} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: SUBJECT_COLORS[s.subjectId] }} />
                    <span className="min-w-0 flex-1 truncate">{getTopic(s.topicId).name}</span>
                    <span className="shrink-0 text-ink-3 tabular">
                      {formatShortDate(mv.fromDate)} → <span className="font-medium text-ink">{relativeDay(mv.toDate, today)}</span>
                    </span>
                  </li>
                );
              })}
              {preview.unplaced.map((id) => {
                const s = state.sessions.find((x) => x.id === id)!;
                return (
                  <li key={id} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px] text-ink-3">
                    <span className="size-2 shrink-0 rounded-full bg-line" />
                    <span className="min-w-0 flex-1 truncate">{getTopic(s.topicId).name}</span>
                    <span className="shrink-0">sem espaço nos próximos dias</span>
                  </li>
                );
              })}
            </ul>
            {preview.unplaced.length > 0 && <p className="mt-2 text-[12.5px] text-ink-3">Para encaixar tudo, aumente as horas diárias ou os dias de estudo em “Configurar plano”.</p>}
          </div>
        )}
        <p className="text-[12px] text-ink-3">Gerado em {formatShortDate(toDateKey(new Date()))}. Sessões originais ficam registradas como “remarcadas”.</p>
      </div>
    </Dialog>
  );
}
