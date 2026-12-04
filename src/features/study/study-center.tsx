"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Bookmark, BookmarkCheck, BookOpenCheck, ChevronDown, Clock, Layers, ListChecks } from "lucide-react";
import type { Flashcard } from "@/domain/types";
import { useAppStore } from "@/store/app-store";
import { useMemoState, useToday } from "@/store/selectors";
import { SUBJECTS, getSubject, getTopic, findTopic } from "@/data/demo/subjects";
import { FLASHCARDS, getSummary } from "@/data/demo/content";
import { QUESTIONS } from "@/data/demo/questions";
import { computeTopicMastery } from "@/domain/learning/mastery";
import { relevantSubjectIds } from "@/domain/planning/planner";
import { formatMinutes, formatShortDate, toDateKey } from "@/lib/date";
import { cn } from "@/lib/cn";
import { Button, LinkButton } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/ui/primitives";
import { BAND_STYLE } from "@/features/performance/mastery-map";
import { FlashcardDeck } from "@/features/reviews/flashcard-deck";
import { FocusTimer } from "./focus-timer";

type Side = "disciplinas" | "favoritos" | "historico";

export function StudyCenter() {
  const params = useSearchParams();
  const state = useAppStore((s) => s.state);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const markRead = useAppStore((s) => s.markRead);
  const completeSession = useAppStore((s) => s.completeSession);
  const today = useToday();

  const session = state.sessions.find((s) => s.id === params.get("sessao"));
  const initialTopic =
    session?.topicId ??
    (findTopic(params.get("assunto") ?? "") ? params.get("assunto")! : undefined) ??
    (params.get("disciplina") || params.get("foco") ? getSubject(params.get("disciplina") || params.get("foco")!).topics[0].id : undefined) ??
    getSubject(relevantSubjectIds(state)[0]).topics[0].id;

  const [topicId, setTopicId] = useState(initialTopic);
  const [openSubject, setOpenSubject] = useState(getTopic(initialTopic).subjectId);
  const [side, setSide] = useState<Side>("disciplinas");
  const [deck, setDeck] = useState<Flashcard[] | null>(null);
  const masteries = useMemoState((s, t) => new Map(SUBJECTS.flatMap((sub) => sub.topics).map((tp) => [tp.id, computeTopicMastery(tp.id, s.attempts, t)])));

  const topic = getTopic(topicId);
  const subject = getSubject(topic.subjectId);
  const summary = getSummary(topicId);
  const cards = FLASHCARDS.filter((c) => c.topicId === topicId);
  const questionCount = QUESTIONS.filter((q) => q.topicId === topicId).length;
  const m = masteries.get(topicId)!;
  const isFav = state.favorites.topics.includes(topicId);
  const minutesOnTopic = state.studyLogs.filter((l) => l.topicId === topicId).reduce((s, l) => s + l.minutes, 0);
  const sessionActive = session && session.status === "planejada" && session.topicId === topicId;

  if (deck) return <FlashcardDeck cards={deck} title={`Flashcards · ${topic.name}`} onDone={() => setDeck(null)} />;

  function select(id: string) {
    setTopicId(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const history = state.readingHistory.filter((h, i, arr) => arr.findIndex((x) => x.topicId === h.topicId) === i).slice(0, 12);
  const favTopics = state.favorites.topics;
  const favCards = FLASHCARDS.filter((c) => state.favorites.cards.includes(c.id));

  return (
    <div>
      <PageHeader title="Estudar" description="Resumos, flashcards e questões organizados por disciplina e assunto." />

      {sessionActive && (
        <div className="mb-5 flex flex-col gap-3 rounded-[14px] border border-rose/40 bg-rose-soft/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13.5px]">
            <span className="font-semibold">Sessão do cronograma:</span> {session.type === "teoria" ? "Teoria" : session.type === "revisao" ? "Revisão" : "Questões"} de {topic.name} · {formatMinutes(session.minutes)}
          </p>
          <Button size="sm" onClick={() => completeSession(session.id)}>
            Concluir sessão
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Navegação de conteúdo */}
        <aside className="order-2 lg:order-1">
          <Segmented
            label="Navegação de conteúdo"
            value={side}
            onChange={setSide}
            className="mb-3 w-full"
            options={[
              { value: "disciplinas", label: "Disciplinas" },
              { value: "favoritos", label: "Favoritos", count: favTopics.length + favCards.length },
              { value: "historico", label: "Histórico" },
            ]}
          />
          <Panel className="overflow-hidden">
            {side === "disciplinas" && (
              <ul className="divide-y divide-line">
                {SUBJECTS.map((s) => {
                  const open = openSubject === s.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setOpenSubject(open ? "" : s.id)}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-[13.5px] font-medium hover:bg-canvas"
                      >
                        {s.name}
                        <ChevronDown size={15} className={cn("text-ink-3 transition", open && "rotate-180")} />
                      </button>
                      {open && (
                        <ul className="pb-2">
                          {s.topics.map((t) => {
                            const tm = masteries.get(t.id)!;
                            return (
                              <li key={t.id}>
                                <button
                                  type="button"
                                  onClick={() => select(t.id)}
                                  aria-current={t.id === topicId}
                                  className={cn(
                                    "flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] transition",
                                    t.id === topicId ? "bg-lilac-soft text-ink" : "text-ink-2 hover:bg-canvas hover:text-ink",
                                  )}
                                >
                                  <span className={cn("size-2 shrink-0 rounded-full", BAND_STYLE[tm.band].dot)} />
                                  <span className="flex-1 truncate">{t.name}</span>
                                  {tm.attempts > 0 && <span className="text-[11.5px] text-ink-3 tabular">{tm.mastery}%</span>}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {side === "favoritos" &&
              (favTopics.length + favCards.length === 0 ? (
                <EmptyState icon={<Bookmark size={18} />} title="Nenhum favorito" description="Use o marcador nos assuntos e flashcards para encontrá-los aqui." />
              ) : (
                <div className="divide-y divide-line">
                  {favTopics.map((id) => (
                    <button key={id} type="button" onClick={() => select(id)} className="block w-full px-4 py-3 text-left hover:bg-canvas">
                      <span className="block text-[13.5px] font-medium">{getTopic(id).name}</span>
                      <span className="text-[12px] text-ink-3">Assunto · {getSubject(getTopic(id).subjectId).short}</span>
                    </button>
                  ))}
                  {favCards.length > 0 && (
                    <div className="px-4 py-3">
                      <p className="text-[13.5px] font-medium">{favCards.length} flashcards favoritos</p>
                      <Button size="sm" variant="secondary" className="mt-2" onClick={() => setDeck(favCards)}>
                        Revisar favoritos
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            {side === "historico" &&
              (history.length === 0 ? (
                <EmptyState icon={<Clock size={18} />} title="Sem histórico ainda" description="Os assuntos que você ler ou estudar com foco aparecem aqui." />
              ) : (
                <ul className="divide-y divide-line">
                  {history.map((h) => (
                    <li key={h.topicId}>
                      <button type="button" onClick={() => select(h.topicId)} className="block w-full px-4 py-3 text-left hover:bg-canvas">
                        <span className="block text-[13.5px] font-medium">{getTopic(h.topicId).name}</span>
                        <span className="text-[12px] text-ink-3">{formatShortDate(toDateKey(h.at))}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
          </Panel>
        </aside>

        {/* Leitura */}
        <div className="order-1 min-w-0 space-y-6 lg:order-2">
          <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
            <article className="panel px-5 py-6 sm:px-8 sm:py-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] text-ink-3">{subject.name}</p>
                  <h2 className="mt-1 font-display text-[30px] leading-tight">{topic.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFavorite("topics", topicId)}
                  aria-pressed={isFav}
                  aria-label={isFav ? "Remover assunto dos favoritos" : "Favoritar assunto"}
                  className="rounded-md p-1.5 text-ink-3 hover:text-ink"
                >
                  {isFav ? <BookmarkCheck size={20} className="text-mauve" /> : <Bookmark size={20} />}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={m.band === "dominado" ? "success" : m.band === "progresso" ? "warning" : m.band === "iniciando" ? "danger" : "neutral"}>
                  {BAND_STYLE[m.band].label}
                  {m.attempts > 0 && ` · ${m.mastery}%`}
                </Badge>
                <Badge>Relevância {"●".repeat(topic.importance)}</Badge>
                {minutesOnTopic > 0 && <Badge tone="info">{formatMinutes(minutesOnTopic)} estudados</Badge>}
              </div>

              {summary ? (
                <div className="mt-6 max-w-[64ch]">
                  <p className="font-display text-[18px] leading-relaxed text-ink">{summary.intro}</p>
                  <h3 className="mt-6 text-[14px] font-semibold">Pontos-chave</h3>
                  <ul className="mt-2 space-y-2.5">
                    {summary.keyPoints.map((k) => (
                      <li key={k} className="flex gap-3 text-[15px] leading-[1.7] text-ink">
                        <span className="mt-[11px] size-1.5 shrink-0 rounded-full bg-rose" />
                        {k}
                      </li>
                    ))}
                  </ul>
                  {summary.attention && (
                    <div className="mt-6 flex gap-3 rounded-[12px] bg-warning-soft/70 px-4 py-3 text-[14px] leading-relaxed">
                      <AlertCircle size={18} className="mt-0.5 shrink-0 text-warning" />
                      <p>
                        <span className="font-semibold">Atenção: </span>
                        {summary.attention}
                      </p>
                    </div>
                  )}
                  <p className="mt-6 text-[12px] text-ink-3">Resumo demonstrativo elaborado para a MAUV. Consulte sempre a legislação e o edital oficial.</p>
                </div>
              ) : (
                <EmptyState title="Resumo em elaboração" description="Use as questões e os flashcards deste assunto enquanto o resumo é preparado." />
              )}

              <div className="mt-8 flex flex-wrap gap-2 border-t border-line pt-5">
                <Button variant="secondary" icon={<BookOpenCheck size={16} />} onClick={() => markRead(topicId)}>
                  Marcar como lido
                </Button>
                <LinkButton href={`/questoes?disciplina=${subject.id}&assunto=${topicId}`} icon={<ListChecks size={16} />}>
                  Resolver {questionCount} questões
                </LinkButton>
                <Button variant="secondary" icon={<Layers size={16} />} disabled={cards.length === 0} onClick={() => setDeck(cards)}>
                  {cards.length ? `Flashcards (${cards.length})` : "Sem flashcards"}
                </Button>
              </div>
            </article>

            <div className="space-y-4">
              <FocusTimer
                key={topicId}
                subjectId={subject.id}
                topicId={topicId}
                targetMinutes={sessionActive ? session.minutes : 25}
                sessionId={sessionActive ? session.id : undefined}
              />
              <Panel className="p-4 text-[12.5px] leading-relaxed text-ink-2">
                <p className="font-medium text-ink">Como o tempo é usado</p>
                <p className="mt-1">
                  Minutos registrados contam para as missões de estudo, para as horas da semana e geram 1 XP a cada 2 minutos.
                  {sessionActive ? " Ao concluir a sessão, o tempo registrado aqui é aproveitado." : ""}
                </p>
              </Panel>
            </div>
          </div>
          <span className="sr-only">Hoje: {today}</span>
        </div>
      </div>
    </div>
  );
}
