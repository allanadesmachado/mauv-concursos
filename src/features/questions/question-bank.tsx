"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Filter, RotateCcw, SearchX, Target, X } from "lucide-react";
import type { BoardStyle, Difficulty } from "@/domain/types";
import { QUESTIONS, BOARD_STYLE_SHORT, DIFFICULTY_LABEL } from "@/data/demo/questions";
import { SUBJECTS, getTopic } from "@/data/demo/subjects";
import { computeTopicMastery } from "@/domain/learning/mastery";
import { useAppStore } from "@/store/app-store";
import { selectMissions, useMemoState, useToday } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";
import { EmptyState, PageHeader, Panel, ProgressBar } from "@/components/ui/primitives";
import { QuestionCard } from "./question-card";
import { usePackStore } from "@/services/questions/packs";
import { cn } from "@/lib/cn";

type Status = "todas" | "nao-resolvidas" | "acertei" | "errei" | "favoritas";

interface Filters {
  subject: string;
  topic: string;
  board: BoardStyle | "";
  contest: string;
  year: string;
  difficulty: Difficulty | "";
  status: Status;
}

const EMPTY: Filters = { subject: "", topic: "", board: "", contest: "", year: "", difficulty: "", status: "todas" };

export function QuestionBank() {
  const params = useSearchParams();
  const packs = usePackStore((s) => s.packs);
  const licensedCount = packs.reduce((n, p) => n + p.questions.length, 0);
  const [filters, setFilters] = useState<Filters>(() => ({
    ...EMPTY,
    subject: params.get("disciplina") ?? "",
    topic: params.get("assunto") ?? "",
    status: (params.get("status") as Status) ?? "todas",
  }));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | undefined>();
  const [revealed, setRevealed] = useState(false);
  const [impact, setImpact] = useState<{ before: number; after: number; topicId: string } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const contests = useAppStore((s) => s.state.contests);
  const attempts = useAppStore((s) => s.state.attempts);
  const favorites = useAppStore((s) => s.state.favorites.questions);
  const answer = useAppStore((s) => s.answerQuestion);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const today = useToday();
  const missions = useMemoState(selectMissions);

  const lastResult = useMemo(() => {
    const m = new Map<string, boolean>();
    for (const a of attempts) m.set(a.questionId, a.correct);
    return m;
  }, [attempts]);

  const list = useMemo(() => {
    const contest = contests.find((c) => c.id === filters.contest);
    const contestTopics = contest ? new Set(contest.subjects.flatMap((s) => s.topicIds)) : null;
    return QUESTIONS.filter((q) => {
      if (filters.subject && q.subjectId !== filters.subject) return false;
      if (filters.topic && q.topicId !== filters.topic) return false;
      if (filters.board && q.boardStyle !== filters.board) return false;
      if (filters.difficulty && q.difficulty !== filters.difficulty) return false;
      if (filters.year && String(q.year) !== filters.year) return false;
      if (contestTopics && !contestTopics.has(q.topicId)) return false;
      const r = lastResult.get(q.id);
      if (filters.status === "nao-resolvidas" && r !== undefined) return false;
      if (filters.status === "acertei" && r !== true) return false;
      if (filters.status === "errei" && r !== false) return false;
      if (filters.status === "favoritas" && !favorites.includes(q.id)) return false;
      return true;
    });
    // A lista só é recalculada quando os filtros mudam, para a questão atual não "sumir" após responder.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, contests, packs]);

  const q = list[Math.min(index, list.length - 1)];
  const subjectTopics = SUBJECTS.find((s) => s.id === filters.subject)?.topics ?? [];
  const activeCount = Object.entries(filters).filter(([k, v]) => v && !(k === "status" && v === "todas")).length;
  const relatedMission = q
    ? missions.daily.find((m) => m.goal.kind === "questoes" && (!m.goal.subjectId || m.goal.subjectId === q.subjectId) && (!m.goal.topicId || m.goal.topicId === q.topicId))
    : undefined;

  function update(patch: Partial<Filters>) {
    setFilters((f) => ({ ...f, ...patch }));
    go(0);
  }

  function go(i: number) {
    setIndex(i);
    setSelected(undefined);
    setRevealed(false);
    setImpact(null);
  }

  function confirm() {
    if (!q || !selected) return;
    const before = computeTopicMastery(q.topicId, attempts, today).mastery;
    answer(q.id, selected);
    const after = computeTopicMastery(q.topicId, useAppStore.getState().state.attempts, today).mastery;
    setImpact({ before, after, topicId: q.topicId });
    setRevealed(true);
  }

  const filterPanel = (
    <div className="space-y-4">
      <Field label="Disciplina" htmlFor="f-subject">
        <Select id="f-subject" value={filters.subject} onChange={(e) => update({ subject: e.target.value, topic: "" })}>
          <option value="">Todas</option>
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Assunto" htmlFor="f-topic">
        <Select id="f-topic" value={filters.topic} disabled={!filters.subject} onChange={(e) => update({ topic: e.target.value })}>
          <option value="">{filters.subject ? "Todos" : "Escolha a disciplina"}</option>
          {subjectTopics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Banca (formato)" htmlFor="f-board">
        <Select id="f-board" value={filters.board} onChange={(e) => update({ board: e.target.value as BoardStyle | "" })}>
          <option value="">Todas</option>
          {(Object.keys(BOARD_STYLE_SHORT) as BoardStyle[]).map((b) => (
            <option key={b} value={b}>
              {BOARD_STYLE_SHORT[b]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Concurso" htmlFor="f-contest" hint="Mostra só assuntos do edital">
        <Select id="f-contest" value={filters.contest} onChange={(e) => update({ contest: e.target.value })}>
          <option value="">Todos</option>
          {contests.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.organization}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Ano" htmlFor="f-year">
          <Select id="f-year" value={filters.year} onChange={(e) => update({ year: e.target.value })}>
            <option value="">Todos</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </Select>
        </Field>
        <Field label="Dificuldade" htmlFor="f-diff">
          <Select id="f-diff" value={filters.difficulty} onChange={(e) => update({ difficulty: e.target.value as Difficulty | "" })}>
            <option value="">Todas</option>
            {(Object.keys(DIFFICULTY_LABEL) as Difficulty[]).map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABEL[d]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Status" htmlFor="f-status">
        <Select id="f-status" value={filters.status} onChange={(e) => update({ status: e.target.value as Status })}>
          <option value="todas">Todas</option>
          <option value="nao-resolvidas">Não resolvidas</option>
          <option value="acertei">Acertei por último</option>
          <option value="errei">Errei por último</option>
          <option value="favoritas">Favoritas</option>
        </Select>
      </Field>
      {activeCount > 0 && (
        <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={() => update(EMPTY)}>
          Limpar filtros
        </Button>
      )}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Banco de questões"
        description={`${QUESTIONS.filter((q) => q.source === "demo").length} questões demonstrativas originais${licensedCount ? ` e ${licensedCount} licenciadas` : ""}. Cada resposta atualiza seu domínio, suas missões e seu XP.`}
        action={
          <Button variant="secondary" className="lg:hidden" icon={<Filter size={16} />} onClick={() => setFiltersOpen(true)}>
            Filtros{activeCount ? ` (${activeCount})` : ""}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <Panel className="sticky top-6 p-5">
            <p className="mb-4 text-[14px] font-semibold">Filtros</p>
            {filterPanel}
          </Panel>
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] text-ink-2">
              {list.length ? (
                <>
                  Questão <span className="font-semibold text-ink tabular">{Math.min(index, list.length - 1) + 1}</span> de <span className="tabular">{list.length}</span>
                </>
              ) : (
                "Nenhuma questão"
              )}
            </p>
            <div className="flex gap-1.5">
              <Button variant="secondary" size="sm" disabled={index === 0} onClick={() => go(index - 1)} icon={<ChevronLeft size={15} />}>
                Anterior
              </Button>
              <Button variant="secondary" size="sm" disabled={index >= list.length - 1} onClick={() => go(index + 1)}>
                Próxima <ChevronRight size={15} />
              </Button>
            </div>
          </div>

          {!q ? (
            <Panel>
              <EmptyState
                icon={<SearchX size={18} />}
                title="Nenhuma questão com esses filtros"
                description="Remova algum filtro ou escolha outra disciplina."
                action={
                  <Button size="sm" onClick={() => update(EMPTY)}>
                    Limpar filtros
                  </Button>
                }
              />
            </Panel>
          ) : (
            <>
              <QuestionCard
                key={q.id}
                question={q}
                selected={selected}
                onSelect={revealed ? undefined : setSelected}
                revealed={revealed}
                favorite={favorites.includes(q.id)}
                onToggleFavorite={() => toggleFavorite("questions", q.id)}
              />

              {revealed && impact && (
                <Panel className="grid animate-rise gap-4 p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[12.5px] text-ink-3">Domínio em {getTopic(impact.topicId).name}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <ProgressBar value={impact.after / 100} />
                      <span className={cn("shrink-0 text-[13px] font-semibold tabular", impact.after > impact.before ? "text-success" : impact.after < impact.before ? "text-danger" : "text-ink")}>
                        {impact.before}% → {impact.after}%
                      </span>
                    </div>
                  </div>
                  {relatedMission && (
                    <div>
                      <p className="flex items-center gap-1.5 text-[12.5px] text-ink-3">
                        <Target size={13} /> {relatedMission.title}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <ProgressBar value={Math.min(1, relatedMission.progress / relatedMission.goal.target)} tone={relatedMission.status === "concluida" ? "success" : "rose"} />
                        <span className="shrink-0 text-[13px] font-semibold tabular">
                          {Math.min(relatedMission.progress, relatedMission.goal.target)}/{relatedMission.goal.target}
                        </span>
                      </div>
                    </div>
                  )}
                </Panel>
              )}

              <div className="pb-safe sticky bottom-[72px] z-10 -mx-4 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 lg:bottom-0">
                {!revealed ? (
                  <Button size="lg" className="w-full sm:w-auto" disabled={!selected} onClick={confirm}>
                    Confirmar resposta
                  </Button>
                ) : (
                  <Button size="lg" className="w-full sm:w-auto" disabled={index >= list.length - 1} onClick={() => go(index + 1)}>
                    {index >= list.length - 1 ? "Fim da lista" : "Próxima questão"}
                  </Button>
                )}
              </div>
            </>
          )}

          <p className="text-[12px] leading-relaxed text-ink-3">
            Integração com fornecedores licenciados de questões: planejada. Nesta versão, o banco contém apenas questões demonstrativas elaboradas para a MAUV.
          </p>
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
          <button type="button" aria-label="Fechar filtros" className="absolute inset-0 bg-navy/40" onClick={() => setFiltersOpen(false)} />
          <div className="pb-safe absolute inset-x-0 bottom-0 max-h-[88dvh] animate-rise overflow-y-auto rounded-t-[22px] bg-white px-5 pt-4 pb-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-[20px]">Filtros</p>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Fechar" className="rounded-md p-1.5 text-ink-3">
                <X size={20} />
              </button>
            </div>
            {filterPanel}
            <Button className="mt-6 w-full" size="lg" onClick={() => setFiltersOpen(false)}>
              Ver {list.length} {list.length === 1 ? "questão" : "questões"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
