"use client";

import type { KnowledgeLevel, Weekday } from "@/domain/types";
import { SUBJECTS } from "@/data/demo/subjects";
import { WEEKDAY_SHORT, formatMinutes } from "@/lib/date";
import { cn } from "@/lib/cn";
import { Chip } from "@/components/ui/form";

export const KNOWLEDGE_LABEL: Record<KnowledgeLevel, string> = {
  1: "Nunca estudei",
  2: "Básico",
  3: "Intermediário",
  4: "Bom",
  5: "Avançado",
};

export function WeekdayPicker({ value, onChange }: { value: Weekday[]; onChange: (v: Weekday[]) => void }) {
  const order: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Dias da semana">
      {order.map((d) => (
        <Chip key={d} selected={value.includes(d)} onClick={() => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())} className="w-14 justify-center">
          {WEEKDAY_SHORT[d]}
        </Chip>
      ))}
    </div>
  );
}

export function MinutesPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="font-display text-[28px] tabular">{formatMinutes(value)}</span>
        <span className="text-[12.5px] text-ink-3">por dia de estudo</span>
      </div>
      <input
        type="range"
        min={30}
        max={360}
        step={15}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Minutos de estudo por dia"
        className="mt-2 w-full accent-[#17172A]"
      />
      <div className="flex justify-between text-[11.5px] text-ink-3">
        <span>30 min</span>
        <span>6h</span>
      </div>
    </div>
  );
}

export function KnowledgeGrid({
  subjectIds,
  value,
  onChange,
}: {
  subjectIds: string[];
  value: Record<string, KnowledgeLevel>;
  onChange: (v: Record<string, KnowledgeLevel>) => void;
}) {
  return (
    <ul className="divide-y divide-line rounded-[12px] border border-line">
      {SUBJECTS.filter((s) => subjectIds.includes(s.id)).map((s) => {
        const level = value[s.id] ?? 3;
        return (
          <li key={s.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13.5px] font-medium">{s.name}</span>
            <div className="flex items-center gap-3">
              <div role="radiogroup" aria-label={`Nível em ${s.name}`} className="flex gap-1">
                {([1, 2, 3, 4, 5] as KnowledgeLevel[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={level === l}
                    aria-label={KNOWLEDGE_LABEL[l]}
                    title={KNOWLEDGE_LABEL[l]}
                    onClick={() => onChange({ ...value, [s.id]: l })}
                    className={cn("h-7 w-7 rounded-[8px] border text-[12px] font-semibold tabular transition", l <= level ? "border-navy bg-navy text-white" : "border-line bg-white text-ink-3 hover:border-lilac")}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <span className="w-24 text-[12px] text-ink-3">{KNOWLEDGE_LABEL[level]}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
