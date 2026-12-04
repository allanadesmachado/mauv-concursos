"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronDown, Compass, GitCompare, History, Rocket, Sprout, TrendingUp, Timer } from "lucide-react";
import type { Insight, InsightKind } from "@/domain/intelligence/insights";
import { cn } from "@/lib/cn";

const KIND: Record<InsightKind, { icon: typeof Compass; tone: string; label: string }> = {
  prioridade: { icon: Compass, tone: "text-[#8a3f7c] bg-rose-soft", label: "Prioridade" },
  revisao: { icon: AlertTriangle, tone: "text-[#a03e4a] bg-danger-soft", label: "Revisão" },
  evolucao: { icon: TrendingUp, tone: "text-[#24694f] bg-success-soft", label: "Evolução" },
  sobreposicao: { icon: GitCompare, tone: "text-[#5f4a6e] bg-lilac-soft", label: "Editais" },
  pendencia: { icon: History, tone: "text-[#8a6420] bg-warning-soft", label: "Pendência" },
  inexplorado: { icon: Sprout, tone: "text-[#5f4a6e] bg-lilac-soft", label: "Novo conteúdo" },
  ritmo: { icon: Timer, tone: "text-[#8a6420] bg-warning-soft", label: "Ritmo" },
  prova: { icon: Rocket, tone: "text-navy bg-line", label: "Prova" },
};

export function InsightCard({ insight, defaultOpen = false, className }: { insight: Insight; defaultOpen?: boolean; className?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  const k = KIND[insight.kind];
  const Icon = k.icon;
  return (
    <article className={cn("flex flex-col rounded-[14px] border border-line bg-white p-4", className)}>
      <div className="flex items-start gap-3">
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[9px]", k.tone)}>
          <Icon size={16} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-ink-3">{k.label}</p>
          <h3 className="mt-0.5 text-[14.5px] font-semibold leading-snug text-ink">{insight.title}</h3>
        </div>
      </div>
      <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-2">{insight.body}</p>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="mt-3 inline-flex items-center gap-1 self-start text-[12.5px] font-medium text-mauve hover:text-ink"
      >
        Por que esta recomendação?
        <ChevronDown size={14} className={cn("transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="mt-2 animate-rise rounded-[10px] bg-canvas px-3 py-2.5">
          <ul className="space-y-1 text-[12.5px] text-ink-2">
            {insight.evidence.map((e) => (
              <li key={e} className="flex gap-2">
                <span className="mt-[7px] size-1 shrink-0 rounded-full bg-mauve" />
                {e}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11.5px] text-ink-3">Regra aplicada: {insight.rule}</p>
        </div>
      )}
      {insight.action && (
        <div className="mt-auto pt-4">
          <Link href={insight.action.href} className="text-[13px] font-semibold text-navy underline decoration-rose decoration-2 underline-offset-4 hover:decoration-navy">
            {insight.action.label}
          </Link>
        </div>
      )}
    </article>
  );
}
