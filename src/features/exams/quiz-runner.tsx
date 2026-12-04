"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Flag, LayoutGrid } from "lucide-react";
import type { ExamAttempt, ExamKind, Question } from "@/domain/types";
import type { Outcome } from "@/domain/engine";
import { useAppStore } from "@/store/app-store";
import { formatClock } from "@/lib/date";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { QuestionCard } from "@/features/questions/question-card";

export interface QuizConfig {
  kind: ExamKind;
  templateId: string;
  title: string;
  questions: Question[];
  durationSec?: number;
  /** Batalhas mostram o gabarito logo após cada resposta. */
  instantFeedback?: boolean;
}

/**
 * Executor de provas: cronômetro, navegação, marcação para revisão e finalização.
 * O resultado é registrado pelo motor de regras (estatísticas, domínio e XP).
 */
export function QuizRunner({ config, onFinish, onExit }: { config: QuizConfig; onFinish: (r: { exam: ExamAttempt; outcome: Outcome }) => void; onExit: () => void }) {
  const finishExam = useAppStore((s) => s.finishExam);
  const [startedAt] = useState(() => new Date().toISOString());
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);
  const finished = useRef(false);
  const q = config.questions[current];
  const remaining = config.durationSec ? config.durationSec - elapsed : undefined;
  const answeredCount = Object.keys(answers).length;

  function finish() {
    if (finished.current) return;
    finished.current = true;
    const result = finishExam({
      kind: config.kind,
      templateId: config.templateId,
      title: config.title,
      questionIds: config.questions.map((x) => x.id),
      answers,
      flagged,
      durationLimitSec: config.durationSec,
      startedAt,
      finishedAt: new Date().toISOString(),
      timeUsedSec: elapsed,
    });
    onFinish(result);
  }

  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (remaining !== undefined && remaining <= 0) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  // Atalhos de teclado: setas navegam entre questões.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") setCurrent((c) => Math.min(config.questions.length - 1, c + 1));
      if (e.key === "ArrowLeft") setCurrent((c) => Math.max(0, c - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [config.questions.length]);

  const lowTime = remaining !== undefined && remaining <= 60;
  const grid = (
    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
      {config.questions.map((x, i) => (
        <button
          key={x.id}
          type="button"
          onClick={() => {
            setCurrent(i);
            setGridOpen(false);
          }}
          aria-label={`Questão ${i + 1}${answers[x.id] ? ", respondida" : ""}${flagged.includes(x.id) ? ", marcada para revisar" : ""}`}
          aria-current={i === current}
          className={cn(
            "relative flex h-9 items-center justify-center rounded-[8px] border text-[12.5px] font-medium tabular transition",
            i === current ? "border-navy bg-navy text-white" : answers[x.id] ? "border-lilac bg-lilac-soft text-ink" : "border-line bg-white text-ink-2 hover:border-lilac",
          )}
        >
          {i + 1}
          {flagged.includes(x.id) && <span className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-white bg-warning" />}
        </button>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <div className="sticky top-14 z-20 -mx-4 mb-5 flex items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[14px] sm:border lg:top-4">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold">{config.title}</p>
          <p className="text-[12px] text-ink-3 tabular">
            {answeredCount} de {config.questions.length} respondidas
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            role="timer"
            aria-live="off"
            className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-semibold tabular", lowTime ? "bg-danger-soft text-danger" : "bg-white text-ink border border-line")}
          >
            <Clock size={15} />
            {remaining !== undefined ? formatClock(remaining) : formatClock(elapsed)}
          </span>
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setGridOpen(true)} aria-label="Ver todas as questões">
            <LayoutGrid size={15} />
          </Button>
          <Button size="sm" onClick={() => setConfirmFinish(true)}>
            Finalizar
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_220px]">
        <div className="min-w-0 space-y-4">
          <QuestionCard
            key={q.id}
            question={q}
            index={`${current + 1}.`}
            selected={answers[q.id]}
            revealed={!!revealed[q.id]}
            onSelect={revealed[q.id] ? undefined : (id) => setAnswers((a) => ({ ...a, [q.id]: id }))}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant={flagged.includes(q.id) ? "accent" : "secondary"}
              size="sm"
              icon={<Flag size={14} />}
              onClick={() => setFlagged((f) => (f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id]))}
              aria-pressed={flagged.includes(q.id)}
            >
              {flagged.includes(q.id) ? "Marcada para revisar" : "Marcar para revisar"}
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" size="md" disabled={current === 0} onClick={() => setCurrent(current - 1)} icon={<ChevronLeft size={16} />}>
                Anterior
              </Button>
              {config.instantFeedback && answers[q.id] && !revealed[q.id] ? (
                <Button onClick={() => setRevealed((r) => ({ ...r, [q.id]: true }))}>Confirmar</Button>
              ) : current < config.questions.length - 1 ? (
                <Button onClick={() => setCurrent(current + 1)}>
                  Próxima <ChevronRight size={16} />
                </Button>
              ) : (
                <Button variant="accent" onClick={() => setConfirmFinish(true)}>
                  Finalizar
                </Button>
              )}
            </div>
          </div>
          <button type="button" onClick={() => setConfirmExit(true)} className="text-[12.5px] text-ink-3 underline underline-offset-4 hover:text-ink">
            Sair sem finalizar
          </button>
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <p className="mb-2 text-[12.5px] text-ink-3">Navegação</p>
            {grid}
            <div className="mt-4 space-y-1.5 text-[11.5px] text-ink-3">
              <p className="flex items-center gap-2">
                <span className="size-3 rounded-[3px] border border-lilac bg-lilac-soft" /> Respondida
              </p>
              <p className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-warning" /> Marcada para revisar
              </p>
            </div>
          </div>
        </aside>
      </div>

      <Dialog open={gridOpen} onClose={() => setGridOpen(false)} title="Questões" size="sm">
        {grid}
      </Dialog>
      <ConfirmDialog
        open={confirmFinish}
        onClose={() => setConfirmFinish(false)}
        onConfirm={finish}
        title="Finalizar agora?"
        confirmLabel="Finalizar e ver resultado"
        description={
          <>
            Você respondeu {answeredCount} de {config.questions.length} questões.
            {answeredCount < config.questions.length && " Questões em branco contam como erro na nota."}
            {flagged.length > 0 && ` Há ${flagged.length} marcada(s) para revisar.`}
          </>
        }
      />
      <ConfirmDialog
        open={confirmExit}
        onClose={() => setConfirmExit(false)}
        onConfirm={onExit}
        title="Sair sem finalizar?"
        confirmLabel="Sair e descartar"
        tone="danger"
        description="As respostas desta tentativa não serão salvas e você não receberá XP."
      />
    </div>
  );
}
