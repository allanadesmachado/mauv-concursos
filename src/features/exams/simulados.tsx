"use client";

import { useMemo, useState } from "react";
import { FileClock, Play } from "lucide-react";
import type { BoardStyle, Difficulty, ExamAttempt } from "@/domain/types";
import type { Outcome } from "@/domain/engine";
import { SUBJECTS, getSubject } from "@/data/demo/subjects";
import { BOARD_STYLE_SHORT, DIFFICULTY_LABEL, getQuestion } from "@/data/demo/questions";
import { filterQuestions, pickQuestions } from "@/domain/exams/catalog";
import { relevantSubjectIds } from "@/domain/planning/planner";
import { useAppStore } from "@/store/app-store";
import { formatClock, formatShortDate, toDateKey } from "@/lib/date";
import { Button } from "@/components/ui/button";
import { Chip, Field, Select } from "@/components/ui/form";
import { Badge, EmptyState, PageHeader, Panel, PanelHeader } from "@/components/ui/primitives";
import { QuizRunner, type QuizConfig } from "./quiz-runner";
import { ExamResult } from "./exam-result";

const COUNTS = [5, 10, 15, 20, 30];
const DURATIONS = [
  { value: 900, label: "15 min" },
  { value: 1800, label: "30 min" },
  { value: 2700, label: "45 min" },
  { value: 3600, label: "60 min" },
  { value: 0, label: "Sem limite" },
];

type Phase = { name: "config" } | { name: "running"; config: QuizConfig } | { name: "result"; exam: ExamAttempt; outcome?: Outcome; config?: QuizConfig };

export function Simulados() {
  const state = useAppStore((s) => s.state);
  const [phase, setPhase] = useState<Phase>({ name: "config" });
  const [subjects, setSubjects] = useState<string[]>(() => relevantSubjectIds(state));
  const [count, setCount] = useState(15);
  const [duration, setDuration] = useState(1800);
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [board, setBoard] = useState<BoardStyle | "">("");

  const pool = useMemo(
    () => filterQuestions({ subjectIds: subjects, difficulty: difficulty || undefined, boardStyle: board || undefined }),
    [subjects, difficulty, board],
  );
  const history = state.examAttempts.filter((e) => e.kind === "simulado").slice().reverse();

  function start() {
    const qs = pickQuestions(pool, count);
    const config: QuizConfig = {
      kind: "simulado",
      templateId: "personalizado",
      title: `Simulado · ${qs.length} questões`,
      questions: qs,
      durationSec: duration || undefined,
    };
    setPhase({ name: "running", config });
    window.scrollTo({ top: 0 });
  }

  if (phase.name === "running") {
    return (
      <QuizRunner
        config={phase.config}
        onExit={() => setPhase({ name: "config" })}
        onFinish={(r) => {
          setPhase({ name: "result", exam: r.exam, outcome: r.outcome, config: phase.config });
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  if (phase.name === "result") {
    return (
      <ExamResult
        exam={phase.exam}
        outcome={phase.outcome}
        onClose={() => setPhase({ name: "config" })}
        onRetry={
          phase.config
            ? () => setPhase({ name: "running", config: { ...phase.config!, questions: pickQuestions(pool.length ? pool : phase.config!.questions, phase.config!.questions.length) } })
            : undefined
        }
      />
    );
  }

  const tooFew = pool.length < count;

  return (
    <div>
      <PageHeader title="Simulados" description="Monte uma prova no seu formato, treine o tempo e receba a correção comentada." />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <PanelHeader title="Montar simulado" description="Escolha o conteúdo e as condições da prova" />
          <div className="space-y-6 px-5 pb-5">
            <div>
              <p className="mb-2 text-[13px] font-medium">Disciplinas</p>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map((s) => (
                  <Chip key={s.id} selected={subjects.includes(s.id)} onClick={() => setSubjects((l) => (l.includes(s.id) ? l.filter((x) => x !== s.id) : [...l, s.id]))}>
                    {s.short}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium">Quantidade de questões</p>
              <div className="flex flex-wrap gap-2">
                {COUNTS.map((c) => (
                  <Chip key={c} selected={count === c} onClick={() => setCount(c)}>
                    {c}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium">Duração</p>
              <div className="flex flex-wrap gap-2">
                {DURATIONS.map((d) => (
                  <Chip key={d.value} selected={duration === d.value} onClick={() => setDuration(d.value)}>
                    {d.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Dificuldade" htmlFor="s-diff">
                <Select id="s-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | "")}>
                  <option value="">Mista</option>
                  {(Object.keys(DIFFICULTY_LABEL) as Difficulty[]).map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_LABEL[d]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Banca (formato)" htmlFor="s-board">
                <Select id="s-board" value={board} onChange={(e) => setBoard(e.target.value as BoardStyle | "")}>
                  <option value="">Todas</option>
                  {(Object.keys(BOARD_STYLE_SHORT) as BoardStyle[]).map((b) => (
                    <option key={b} value={b}>
                      {BOARD_STYLE_SHORT[b]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] text-ink-2">
                {pool.length === 0
                  ? "Nenhuma questão disponível com esses critérios."
                  : tooFew
                    ? `Há ${pool.length} questões disponíveis com esses critérios; o simulado terá ${pool.length}.`
                    : `${pool.length} questões disponíveis com esses critérios.`}
              </p>
              <Button size="lg" icon={<Play size={16} />} disabled={pool.length === 0 || subjects.length === 0} onClick={start}>
                Iniciar prova
              </Button>
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Histórico" description="Seus simulados anteriores" />
          {history.length === 0 ? (
            <EmptyState icon={<FileClock size={18} />} title="Nenhum simulado ainda" description="Seu primeiro simulado desbloqueia uma conquista." />
          ) : (
            <ul className="divide-y divide-line">
              {history.map((e) => {
                const pct = Math.round((e.correct / e.questionIds.length) * 100);
                const subjectsIn = [...new Set(e.questionIds.map((id) => getQuestion(id).subjectId))];
                return (
                  <li key={e.id} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium">{e.title}</p>
                      <p className="truncate text-[12px] text-ink-3">
                        {formatShortDate(toDateKey(e.finishedAt))} · {formatClock(e.timeUsedSec)} · {subjectsIn.map((s) => getSubject(s).short).join(", ")}
                      </p>
                    </div>
                    <Badge tone={pct >= 70 ? "success" : pct >= 50 ? "warning" : "danger"}>{pct}%</Badge>
                    <Button size="sm" variant="ghost" onClick={() => setPhase({ name: "result", exam: e })}>
                      Ver
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
