"use client";

import { useEffect, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { formatClock } from "@/lib/date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Ring } from "@/components/ui/primitives";

/**
 * Modo foco: cronômetro que registra minutos de estudo para uma disciplina/assunto.
 * Também permite registrar manualmente um tempo já estudado fora da plataforma.
 */
export function FocusTimer({
  subjectId,
  topicId,
  targetMinutes = 25,
  sessionId,
  onLogged,
}: {
  subjectId: string;
  topicId?: string;
  targetMinutes?: number;
  sessionId?: string;
  onLogged?: (minutes: number) => void;
}) {
  const logStudy = useAppStore((s) => s.logStudy);
  const notify = useAppStore((s) => s.notify);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [manual, setManual] = useState("");

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  function register(minutes: number) {
    if (minutes < 1) {
      notify({ tone: "error", title: "Tempo insuficiente", description: "Registre pelo menos 1 minuto de estudo." });
      return;
    }
    logStudy({ subjectId, topicId, minutes, sessionId });
    onLogged?.(minutes);
    setSeconds(0);
    setRunning(false);
    setManual("");
  }

  const target = targetMinutes * 60;
  return (
    <div className="rounded-[18px] bg-navy p-5 text-white">
      <p className="text-[13px] text-white/55">Modo foco</p>
      <div className="mt-3 flex items-center gap-5">
        <Ring value={seconds / target} size={96} stroke={6} track="rgba(255,255,255,.1)" label="Tempo de foco">
          <span className="font-display text-[20px] tabular">{formatClock(seconds)}</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-white/65">Meta deste bloco: {targetMinutes} min</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="accent" size="sm" icon={running ? <Pause size={14} /> : <Play size={14} />} onClick={() => setRunning(!running)}>
              {running ? "Pausar" : seconds ? "Retomar" : "Iniciar foco"}
            </Button>
            {seconds > 0 && (
              <Button variant="inverse" size="sm" icon={<Square size={13} />} onClick={() => register(Math.floor(seconds / 60))}>
                Registrar {Math.floor(seconds / 60)} min
              </Button>
            )}
          </div>
        </div>
      </div>
      <form
        className="mt-5 flex items-end gap-2 border-t border-white/10 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          register(Number(manual));
        }}
      >
        <label className="flex-1 text-[12px] text-white/55">
          Estudou fora da plataforma?
          <Input
            type="number"
            min={1}
            max={300}
            inputMode="numeric"
            placeholder="Minutos"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            className="mt-1.5 h-9 border-white/15 bg-white/5 text-white placeholder:text-white/35"
          />
        </label>
        <Button type="submit" variant="inverse" size="sm" disabled={!manual}>
          Registrar
        </Button>
      </form>
    </div>
  );
}
