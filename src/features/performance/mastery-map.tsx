"use client";

import Link from "next/link";
import type { SubjectMastery, MasteryBand } from "@/domain/learning/mastery";
import { getSubject } from "@/data/demo/subjects";
import { cn } from "@/lib/cn";

export const BAND_STYLE: Record<MasteryBand, { label: string; dot: string; text: string }> = {
  nunca: { label: "Não estudado", dot: "bg-white border border-line", text: "text-ink-3" },
  iniciando: { label: "Iniciando", dot: "bg-danger/80", text: "text-[#a03e4a]" },
  progresso: { label: "Em progresso", dot: "bg-warning", text: "text-[#8a6420]" },
  dominado: { label: "Dominado", dot: "bg-success", text: "text-[#24694f]" },
};

export function masteryColor(m: number) {
  return m >= 75 ? "#3B9A76" : m >= 40 ? "#D5A44D" : m > 0 ? "#D66A75" : "#D8C8DF";
}

/** Mapa de domínio: barra por disciplina + um ponto por assunto colorido pela faixa de domínio. */
export function MasteryMap({ subjects, showLegend = true }: { subjects: SubjectMastery[]; showLegend?: boolean }) {
  return (
    <div>
      <ul className="space-y-4">
        {subjects.map((s) => {
          const subject = getSubject(s.subjectId);
          return (
            <li key={s.subjectId}>
              <div className="flex items-baseline justify-between gap-3">
                <Link href={`/estudar?disciplina=${s.subjectId}`} className="truncate text-[13.5px] font-medium text-ink hover:underline">
                  {subject.name}
                </Link>
                <span className="text-[13px] font-semibold text-ink tabular">{s.mastery}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${s.mastery}%`, background: masteryColor(s.mastery) }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5" aria-label={`Assuntos de ${subject.name}`}>
                {s.topics.map((t) => {
                  const topic = subject.topics.find((x) => x.id === t.topicId)!;
                  return (
                    <span key={t.topicId} title={`${topic.name}: ${BAND_STYLE[t.band].label}${t.attempts ? ` (${t.mastery}%)` : ""}`} className={cn("size-2.5 rounded-full", BAND_STYLE[t.band].dot)}>
                      <span className="sr-only">
                        {topic.name}: {BAND_STYLE[t.band].label}
                      </span>
                    </span>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      {showLegend && (
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3 text-[11.5px] text-ink-3">
          {(Object.keys(BAND_STYLE) as MasteryBand[]).map((b) => (
            <span key={b} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", BAND_STYLE[b].dot)} /> {BAND_STYLE[b].label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
