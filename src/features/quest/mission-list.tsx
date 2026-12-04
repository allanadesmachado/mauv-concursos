"use client";

import { useRouter } from "next/navigation";
import { BookOpen, Check, ListChecks, Repeat2, Swords, Timer } from "lucide-react";
import type { MissionCategory } from "@/domain/types";
import { missionHref } from "@/domain/gamification/missions";
import { useAppStore } from "@/store/app-store";
import type { MissionView } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Badge, ProgressBar } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { getSubject } from "@/data/demo/subjects";
import { formatMinutes } from "@/lib/date";

const CATEGORY: Record<MissionCategory, { icon: typeof BookOpen; label: string }> = {
  estudo: { icon: BookOpen, label: "Estudo" },
  questoes: { icon: ListChecks, label: "Questões" },
  revisao: { icon: Repeat2, label: "Revisão" },
  simulado: { icon: Timer, label: "Simulado" },
  batalha: { icon: Swords, label: "Batalha" },
};

const STATUS_LABEL = {
  disponivel: "Disponível",
  "em-andamento": "Em andamento",
  pronta: "Meta atingida",
  concluida: "Concluída",
} as const;

function unit(m: MissionView) {
  return m.goal.kind === "minutos" ? "min" : "";
}

export function MissionList({ missions, compact = false }: { missions: MissionView[]; compact?: boolean }) {
  const router = useRouter();
  const start = useAppStore((s) => s.startMission);
  const claim = useAppStore((s) => s.claimMission);

  return (
    <ul className="divide-y divide-line">
      {missions.map((m) => {
        const C = CATEGORY[m.category];
        const Icon = C.icon;
        const done = m.status === "concluida";
        const ready = m.status === "pronta";
        const progress = Math.min(m.progress, m.goal.target);
        return (
          <li key={m.id} className={cn("flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center", done && "opacity-70")}>
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px]",
                  done ? "bg-success-soft text-success" : ready ? "bg-rose-soft text-[#8a3f7c]" : "bg-lilac-soft text-mauve",
                )}
              >
                {done ? <Check size={17} /> : <Icon size={17} strokeWidth={1.8} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-[14px] font-medium text-ink", done && "line-through decoration-ink-3/50")}>{m.title}</p>
                {!compact && <p className="mt-0.5 text-[12.5px] text-ink-3">{m.description}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3">
                  <span>{C.label}</span>
                  {m.subjectId && <span>{getSubject(m.subjectId).short}</span>}
                  <span>{formatMinutes(m.estimatedMinutes)}</span>
                  <span className="font-medium text-[#8a3f7c]">+{m.xp} XP</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <ProgressBar value={progress / m.goal.target} size="sm" tone={done ? "success" : "rose"} className="max-w-56" label={`Progresso: ${m.title}`} />
                  <span className="text-[12px] text-ink-2 tabular">
                    {progress}/{m.goal.target}
                    {unit(m) && ` ${unit(m)}`}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pl-12 sm:pl-0">
              {!compact && <Badge tone={done ? "success" : ready ? "accent" : m.status === "em-andamento" ? "info" : "neutral"}>{STATUS_LABEL[m.status]}</Badge>}
              {done ? null : ready ? (
                <Button size="sm" variant="accent" onClick={() => claim(m.id)}>
                  Resgatar {m.xp} XP
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant={m.status === "em-andamento" ? "primary" : "secondary"}
                  onClick={() => {
                    start(m.id);
                    router.push(missionHref(m));
                  }}
                >
                  {m.status === "em-andamento" ? "Continuar" : "Iniciar"}
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
