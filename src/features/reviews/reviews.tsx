"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, Layers, ListRestart, Sparkles } from "lucide-react";
import type { Flashcard } from "@/domain/types";
import { useAppStore } from "@/store/app-store";
import { selectReviews, useMemoState, useToday } from "@/store/selectors";
import { buildDiagnosis } from "@/domain/intelligence/diagnosis";
import { getQuestion } from "@/data/demo/questions";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { formatShortDate, relativeDay } from "@/lib/date";
import { Button, LinkButton } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/ui/primitives";
import { FlashcardDeck } from "./flashcard-deck";

export function Reviews() {
  const reviews = useMemoState(selectReviews);
  const dx = useMemoState(buildDiagnosis);
  const cardStates = useAppStore((s) => s.state.cardStates);
  const today = useToday();
  const [session, setSession] = useState<{ cards: Flashcard[]; title: string } | null>(null);

  if (session) return <FlashcardDeck cards={session.cards} title={session.title} onDone={() => setSession(null)} />;

  const byDay = reviews.upcoming.reduce<Record<string, number>>((acc, c) => {
    const d = cardStates[c.id].due;
    acc[d] = (acc[d] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        title="Revisões"
        description="Revisar no momento certo é o que transforma estudo em memória de longo prazo. As datas são calculadas pelo seu desempenho em cada cartão."
      />

      <section className="mb-6 grid gap-4 rounded-[20px] bg-navy p-6 text-white sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <p className="text-[13px] text-white/55">Para hoje</p>
          {reviews.due.length ? (
            <>
              <h2 className="mt-1 font-display text-[30px] leading-tight">
                {reviews.due.length} {reviews.due.length === 1 ? "flashcard para revisar" : "flashcards para revisar"}
              </h2>
              <p className="mt-1 text-[13.5px] text-white/60">
                {reviews.overdue.length ? `${reviews.overdue.length} atrasado(s) desde dias anteriores. ` : ""}Tempo estimado: {Math.max(2, Math.round(reviews.due.length * 0.6))} min.
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-1 flex items-center gap-2 font-display text-[28px]">
                <CheckCircle2 className="text-rose" /> Revisões em dia
              </h2>
              <p className="mt-1 text-[13.5px] text-white/60">Nenhum cartão vence hoje. Você pode estudar cartões novos.</p>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {reviews.due.length > 0 && (
            <Button variant="accent" size="lg" onClick={() => setSession({ cards: reviews.due, title: "Revisão do dia" })}>
              Começar revisão
            </Button>
          )}
          {reviews.fresh.length > 0 && (
            <Button variant="inverse" size="lg" icon={<Sparkles size={16} />} onClick={() => setSession({ cards: reviews.fresh.slice(0, 10), title: "Cartões novos" })}>
              Estudar {Math.min(10, reviews.fresh.length)} novos
            </Button>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Erros para refazer" description="Questões cujo último resultado foi erro" />
          {reviews.wrongQuestionIds.length === 0 ? (
            <EmptyState icon={<ListRestart size={18} />} title="Nenhum erro pendente" description="Quando errar uma questão, ela aparece aqui até você acertá-la." />
          ) : (
            <>
              <ul className="divide-y divide-line">
                {reviews.wrongQuestionIds.slice(0, 6).map((id) => {
                  const q = getQuestion(id);
                  return (
                    <li key={id} className="px-5 py-2.5">
                      <p className="text-[13px] font-medium">{getTopic(q.topicId).name}</p>
                      <p className="line-clamp-1 text-[12px] text-ink-3">{q.statement.split("\n\n").at(-1)}</p>
                    </li>
                  );
                })}
              </ul>
              <div className="px-5 py-4">
                <LinkButton href="/questoes?status=errei" size="sm" className="w-full">
                  Refazer {reviews.wrongQuestionIds.length} {reviews.wrongQuestionIds.length === 1 ? "questão" : "questões"}
                </LinkButton>
                <p className="mt-2 text-center text-[11.5px] text-ink-3">Recuperar um erro vale +15 XP</p>
              </div>
            </>
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Assuntos para revisar" description="Sem contato há 14+ dias ou com muitos erros recentes" />
          {dx.needsReview.length === 0 ? (
            <EmptyState icon={<Layers size={18} />} title="Tudo em dia" description="Nenhum assunto precisa de revisão agora." />
          ) : (
            <ul className="divide-y divide-line">
              {dx.needsReview.slice(0, 7).map((t) => (
                <li key={t.topicId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium">{getTopic(t.topicId).name}</p>
                    <p className="text-[12px] text-ink-3">
                      {getSubject(getTopic(t.topicId).subjectId).short} ·{" "}
                      {t.recentErrorRate >= 0.5 ? `${Math.round(t.recentErrorRate * 100)}% de erro recente` : `há ${t.daysSinceLast} dias`}
                    </p>
                  </div>
                  <Link href={`/estudar?assunto=${t.topicId}`} className="shrink-0 text-[13px] font-medium text-mauve hover:text-ink">
                    Revisar
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Próximas revisões" description="Agenda calculada pela revisão espaçada" />
          {Object.keys(byDay).length === 0 ? (
            <EmptyState icon={<CalendarClock size={18} />} title="Agenda vazia" description="Revise cartões para que a próxima data seja calculada." />
          ) : (
            <ul className="divide-y divide-line">
              {Object.entries(byDay)
                .slice(0, 8)
                .map(([d, n]) => (
                  <li key={d} className="flex items-center justify-between px-5 py-3">
                    <span className="text-[13.5px]">{relativeDay(d, today)}</span>
                    <span className="text-[12.5px] text-ink-3 tabular">
                      {formatShortDate(d)} · {n} {n === 1 ? "cartão" : "cartões"}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
