"use client";

import { useState } from "react";
import type { ISODate, StudyState } from "@/domain/types";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { computeSubjectMastery, type TopicMastery } from "@/domain/learning/mastery";
import { relevantSubjectIds } from "@/domain/planning/planner";
import { weakestTopic } from "@/domain/gamification/missions";
import { getSummary } from "@/data/demo/content";
import { LinkButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BAND_STYLE } from "@/features/performance/mastery-map";
import { cn } from "@/lib/cn";

const NODE: Record<TopicMastery["band"], string> = {
  nunca: "border-white/25 bg-navy text-white/50",
  iniciando: "border-danger bg-danger/20 text-white",
  progresso: "border-warning bg-warning/20 text-white",
  dominado: "border-success bg-success text-white",
};

/**
 * Mapa de progressão: cada disciplina é um território e cada assunto, uma etapa.
 * Nada é bloqueado: o mapa orienta, destacando o próximo desafio sugerido.
 */
export function ProgressMap({ state, today }: { state: StudyState; today: ISODate }) {
  const [open, setOpen] = useState<TopicMastery | null>(null);
  const subjects = relevantSubjectIds(state).map((id) => computeSubjectMastery(getSubject(id), state.attempts, today));
  const nextChallenge = weakestTopic(state, today);

  return (
    <div className="rounded-[20px] bg-navy p-5 text-white sm:p-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-[24px]">Mapa da jornada</h2>
          <p className="text-[13px] text-white/55">Cada disciplina é um território. Toque em uma etapa para ver detalhes e treinar.</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-white/60 sm:mt-0">
          {(["dominado", "progresso", "iniciando", "nunca"] as const).map((b) => (
            <span key={b} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-full border", NODE[b])} /> {BAND_STYLE[b].label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full ring-2 ring-rose" /> Próximo desafio
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((s) => {
          const subject = getSubject(s.subjectId);
          const dominated = s.topics.filter((t) => t.band === "dominado").length;
          return (
            <section key={s.subjectId} className="rounded-[16px] border border-white/8 bg-white/[0.03] p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[14px] font-semibold">{subject.name}</h3>
                <span className="text-[12px] text-white/55 tabular">{s.mastery}%</span>
              </div>
              <p className="text-[11.5px] text-white/45">
                {dominated} de {s.topics.length} etapas dominadas
              </p>
              <ol className="relative mt-4 space-y-0">
                {s.topics.map((t, i) => {
                  const topic = getTopic(t.topicId);
                  const isNext = t.topicId === nextChallenge;
                  const needsReview = t.needsReview;
                  return (
                    <li key={t.topicId} className="relative flex gap-3 pb-3 last:pb-0">
                      {i < s.topics.length - 1 && <span className="absolute left-[13px] top-7 bottom-0 w-px bg-white/12" aria-hidden />}
                      <button
                        type="button"
                        onClick={() => setOpen(t)}
                        className={cn(
                          "relative z-10 flex size-[27px] shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-semibold tabular transition hover:scale-110",
                          NODE[t.band],
                          isNext && "ring-2 ring-rose ring-offset-2 ring-offset-navy",
                        )}
                        aria-label={`${topic.name}: ${BAND_STYLE[t.band].label}${isNext ? ", próximo desafio" : ""}`}
                      >
                        {i + 1}
                      </button>
                      <button type="button" onClick={() => setOpen(t)} className="min-w-0 pt-0.5 text-left">
                        <span className="block truncate text-[13px] text-white/90 hover:text-white">{topic.name}</span>
                        <span className="block text-[11px] text-white/45">
                          {isNext ? <span className="text-rose">Próximo desafio</span> : needsReview ? "Pede revisão" : BAND_STYLE[t.band].label}
                          {t.attempts > 0 && ` · ${t.mastery}%`}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>

      <Dialog open={!!open} onClose={() => setOpen(null)} title={open ? getTopic(open.topicId).name : ""} description={open ? getSubject(getTopic(open.topicId).subjectId).name : undefined}>
        {open && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-[12px] bg-canvas p-3 text-center">
              <div>
                <p className="text-[11.5px] text-ink-3">Domínio</p>
                <p className="font-display text-[22px] tabular">{open.mastery}%</p>
              </div>
              <div>
                <p className="text-[11.5px] text-ink-3">Questões</p>
                <p className="font-display text-[22px] tabular">{open.attempts}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-ink-3">Acerto</p>
                <p className="font-display text-[22px] tabular">{open.attempts ? Math.round(open.accuracy * 100) : 0}%</p>
              </div>
            </div>
            <p className="text-[13.5px] leading-relaxed text-ink-2">{getSummary(open.topicId)?.intro ?? "Resumo em elaboração para este assunto."}</p>
            <div className="flex flex-wrap gap-2">
              <LinkButton href={`/questoes?disciplina=${getTopic(open.topicId).subjectId}&assunto=${open.topicId}`}>Treinar questões</LinkButton>
              <LinkButton href={`/estudar?assunto=${open.topicId}`} variant="secondary">
                Ler resumo
              </LinkButton>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
