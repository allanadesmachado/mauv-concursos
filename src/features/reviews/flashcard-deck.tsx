"use client";

import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, CheckCircle2, RotateCw } from "lucide-react";
import type { CardGrade, Flashcard } from "@/domain/types";
import { scheduleCard, newCardState, GRADE_LABEL } from "@/domain/learning/spaced-repetition";
import { useAppStore } from "@/store/app-store";
import { useToday } from "@/store/selectors";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { formatShortDate } from "@/lib/date";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/primitives";

/**
 * Sessão de flashcards: virar o cartão, marcar se sabia e agendar a próxima revisão
 * segundo a revisão espaçada.
 */
export function FlashcardDeck({ cards, onDone, title }: { cards: Flashcard[]; onDone: () => void; title: string }) {
  const [queue] = useState(cards);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ grade: CardGrade; due: string }[]>([]);
  const review = useAppStore((s) => s.reviewCard);
  const cardStates = useAppStore((s) => s.state.cardStates);
  const favorites = useAppStore((s) => s.state.favorites.cards);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const today = useToday();
  const card = queue[i];

  function grade(g: CardGrade) {
    if (!card) return;
    const preview = scheduleCard(cardStates[card.id] ?? newCardState(card.id, today), g, today, new Date().toISOString());
    review(card.id, g);
    setResults((r) => [...r, { grade: g, due: preview.due }]);
    setFlipped(false);
    setI((x) => x + 1);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!card) return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      if (flipped && e.key === "1") grade("nao-sabia");
      if (flipped && e.key === "2") grade("dificil");
      if (flipped && e.key === "3") grade("sabia");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!card) {
    const known = results.filter((r) => r.grade === "sabia").length;
    return (
      <div className="mx-auto max-w-xl animate-rise rounded-[20px] border border-line bg-white p-8 text-center">
        <CheckCircle2 size={36} className="mx-auto text-success" />
        <h2 className="mt-3 font-display text-[26px]">Revisão concluída</h2>
        <p className="mt-1 text-[14px] text-ink-2">
          {results.length} {results.length === 1 ? "cartão revisado" : "cartões revisados"}, {known} {known === 1 ? "marcado" : "marcados"} como “Sabia”. As próximas revisões já estão na sua agenda.
        </p>
        <Button className="mt-6" onClick={onDone}>
          Voltar
        </Button>
      </div>
    );
  }

  const st = cardStates[card.id];
  const previews = (["nao-sabia", "dificil", "sabia"] as CardGrade[]).map((g) => ({
    g,
    due: scheduleCard(st ?? newCardState(card.id, today), g, today, "").due,
  }));

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold">{title}</p>
          <p className="text-[12px] text-ink-3 tabular">
            Cartão {i + 1} de {queue.length}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Encerrar
        </Button>
      </div>
      <ProgressBar value={i / queue.length} size="sm" className="mb-5" label="Progresso da revisão" />

      <div className="[perspective:1400px]">
        <button
          type="button"
          onClick={() => setFlipped(!flipped)}
          aria-label={flipped ? "Mostrar frente do cartão" : "Virar cartão e ver a resposta"}
          className="relative block h-[300px] w-full text-left sm:h-[320px]"
        >
          <div className={cn("absolute inset-0 transition-transform duration-500 [transform-style:preserve-3d]", flipped && "[transform:rotateY(180deg)]")}>
            <div className="absolute inset-0 flex flex-col rounded-[20px] border border-line bg-white p-6 [backface-visibility:hidden] sm:p-8">
              <p className="text-[12.5px] text-ink-3">
                {getSubject(card.subjectId).short} · {getTopic(card.topicId).name}
              </p>
              <p className="my-auto font-display text-[24px] leading-snug sm:text-[28px]">{card.front}</p>
              <p className="flex items-center gap-1.5 text-[12.5px] text-ink-3">
                <RotateCw size={13} /> Toque para virar (ou barra de espaço)
              </p>
            </div>
            <div className="absolute inset-0 flex flex-col rounded-[20px] bg-navy p-6 text-white [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-8">
              <p className="text-[12.5px] text-white/50">Resposta</p>
              <p className="my-auto text-[18px] leading-relaxed sm:text-[20px]">{card.back}</p>
              <p className="text-[12.5px] text-white/45">{st ? `Última revisão: ${GRADE_LABEL[st.lastGrade ?? "sabia"]}` : "Cartão novo"}</p>
            </div>
          </div>
        </button>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => toggleFavorite("cards", card.id)}
          aria-pressed={favorites.includes(card.id)}
          className="inline-flex items-center gap-1.5 text-[13px] text-ink-2 hover:text-ink"
        >
          {favorites.includes(card.id) ? <BookmarkCheck size={16} className="text-mauve" /> : <Bookmark size={16} />}
          {favorites.includes(card.id) ? "Favoritado" : "Favoritar"}
        </button>
        {!flipped && (
          <Button variant="secondary" onClick={() => setFlipped(true)}>
            Ver resposta
          </Button>
        )}
      </div>

      {flipped && (
        <div className="mt-4 grid animate-rise grid-cols-3 gap-2">
          {previews.map(({ g, due }, idx) => (
            <button
              key={g}
              type="button"
              onClick={() => grade(g)}
              className={cn(
                "flex flex-col items-center rounded-[14px] border px-2 py-3 transition active:scale-[0.98]",
                g === "nao-sabia" ? "border-danger/40 hover:bg-danger-soft" : g === "dificil" ? "border-warning/50 hover:bg-warning-soft" : "border-success/40 hover:bg-success-soft",
              )}
            >
              <span className="text-[14px] font-semibold">{GRADE_LABEL[g]}</span>
              <span className="mt-0.5 text-[11.5px] text-ink-3">Revisar em {formatShortDate(due)}</span>
              <span className="mt-1 hidden text-[10.5px] text-ink-3 sm:block">tecla {idx + 1}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
