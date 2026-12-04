"use client";

import { Bookmark, BookmarkCheck, CheckCircle2, XCircle } from "lucide-react";
import type { Question } from "@/domain/types";
import { BOARD_STYLE_SHORT, DIFFICULTY_LABEL } from "@/data/demo/questions";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/primitives";

/**
 * Exibe uma questão. Usado no banco de questões, nas batalhas, nos chefes e nos simulados.
 * - `revealed`: mostra gabarito e explicação.
 */
export function QuestionCard({
  question,
  index,
  selected,
  onSelect,
  revealed = false,
  favorite,
  onToggleFavorite,
  className,
}: {
  question: Question;
  index?: string;
  selected?: string;
  onSelect?: (optionId: string) => void;
  revealed?: boolean;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  className?: string;
}) {
  const subject = getSubject(question.subjectId);
  const topic = getTopic(question.topicId);
  const isCE = question.boardStyle === "cebraspe";
  const correct = selected === question.answerId;
  const [context, ...rest] = question.statement.split("\n\n");
  const hasContext = rest.length > 0;

  return (
    <article className={cn("rounded-[16px] border border-line bg-white", className)}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-5 py-3.5">
        {index && <span className="font-display text-[17px] text-ink tabular">{index}</span>}
        <span className="text-[13px] font-medium text-ink">{subject.short}</span>
        <span className="text-[13px] text-ink-3">{topic.name}</span>
        <span className="ml-auto flex items-center gap-1.5">
          <Badge tone="info">{BOARD_STYLE_SHORT[question.boardStyle]}</Badge>
          <Badge tone={question.difficulty === "dificil" ? "danger" : question.difficulty === "medio" ? "warning" : "success"}>{DIFFICULTY_LABEL[question.difficulty]}</Badge>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={favorite}
              aria-label={favorite ? "Remover dos favoritos" : "Salvar nos favoritos"}
              className="rounded-md p-1 text-ink-3 hover:text-ink"
            >
              {favorite ? <BookmarkCheck size={17} className="text-mauve" /> : <Bookmark size={17} />}
            </button>
          )}
        </span>
      </header>

      <div className="px-5 py-5">
        {hasContext && (
          <blockquote className="mb-4 rounded-[12px] bg-canvas px-4 py-3 font-display text-[16px] leading-relaxed text-ink">{context}</blockquote>
        )}
        <p className="max-w-[68ch] text-[15.5px] leading-[1.65] text-ink whitespace-pre-line">{hasContext ? rest.join("\n\n") : question.statement}</p>

        <div role="radiogroup" aria-label="Alternativas" className={cn("mt-5 gap-2", isCE ? "grid grid-cols-2 sm:max-w-sm" : "flex flex-col")}>
          {question.options.map((o) => {
            const isSel = selected === o.id;
            const isAnswer = o.id === question.answerId;
            const state = revealed ? (isAnswer ? "answer" : isSel ? "wrong" : "idle") : isSel ? "selected" : "idle";
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={isSel}
                disabled={revealed || !onSelect}
                onClick={() => onSelect?.(o.id)}
                className={cn(
                  "group flex min-h-12 items-start gap-3 rounded-[12px] border px-3.5 py-3 text-left text-[14.5px] leading-snug transition disabled:cursor-default",
                  state === "idle" && "border-line hover:border-lilac hover:bg-lilac-soft/30",
                  state === "selected" && "border-navy bg-navy/[0.03] ring-1 ring-navy",
                  state === "answer" && "border-success bg-success-soft/60",
                  state === "wrong" && "border-danger bg-danger-soft/60",
                  isCE && "items-center justify-center font-medium",
                )}
              >
                {!isCE && (
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border text-[12px] font-semibold uppercase",
                      state === "selected" ? "border-navy bg-navy text-white" : state === "answer" ? "border-success bg-success text-white" : state === "wrong" ? "border-danger bg-danger text-white" : "border-line text-ink-2",
                    )}
                  >
                    {o.id}
                  </span>
                )}
                <span className="pt-0.5">{o.text}</span>
              </button>
            );
          })}
        </div>

        {revealed && selected && (
          <div className={cn("mt-5 animate-rise rounded-[12px] border-l-[3px] px-4 py-3.5", correct ? "border-success bg-success-soft/50" : "border-danger bg-danger-soft/50")}>
            <p className="flex items-center gap-2 text-[14px] font-semibold">
              {correct ? <CheckCircle2 size={17} className="text-success" /> : <XCircle size={17} className="text-danger" />}
              {correct ? "Resposta correta" : `Resposta incorreta. Gabarito: ${isCE ? (question.answerId === "c" ? "Certo" : "Errado") : question.answerId.toUpperCase()}`}
            </p>
            <p className="mt-2 max-w-[70ch] text-[14px] leading-relaxed text-ink-2">{question.explanation}</p>
          </div>
        )}
      </div>
      <footer className="border-t border-line px-5 py-2.5 text-[11.5px] text-ink-3">
        {question.source === "licenciada" && question.license
          ? `Questão licenciada · ${question.license.provider} · © ${question.license.holder} · ${question.license.license}`
          : `Questão demonstrativa original (${question.year}), elaborada no formato da banca. Não é questão de prova real.`}
      </footer>
    </article>
  );
}
