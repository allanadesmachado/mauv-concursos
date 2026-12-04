"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MinusCircle, RotateCcw, Sparkle } from "lucide-react";
import type { ExamAttempt } from "@/domain/types";
import type { Outcome } from "@/domain/engine";
import { getQuestion } from "@/data/demo/questions";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { formatClock } from "@/lib/date";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader, ProgressBar, Ring } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/form";
import { QuestionCard } from "@/features/questions/question-card";

/** Resultado detalhado de simulado, batalha ou chefe de fase. */
export function ExamResult({
  exam,
  outcome,
  onRetry,
  onClose,
  verdict,
  dark = false,
}: {
  exam: ExamAttempt;
  outcome?: Outcome;
  onRetry?: () => void;
  onClose: () => void;
  verdict?: { won: boolean; text: string };
  dark?: boolean;
}) {
  const [tab, setTab] = useState<"erradas" | "todas">("erradas");
  const total = exam.questionIds.length;
  const score = total ? exam.correct / total : 0;
  const blank = exam.questionIds.filter((id) => !exam.answers[id]).length;
  const wrong = total - exam.correct - blank;
  const xp = outcome?.xp.reduce((s, e) => s + e.amount, 0) ?? 0;

  const bySubject = new Map<string, { n: number; c: number }>();
  const wrongTopics = new Map<string, number>();
  for (const id of exam.questionIds) {
    const q = getQuestion(id);
    const s = bySubject.get(q.subjectId) ?? { n: 0, c: 0 };
    s.n++;
    if (exam.answers[id] === q.answerId) s.c++;
    else wrongTopics.set(q.topicId, (wrongTopics.get(q.topicId) ?? 0) + 1);
    bySubject.set(q.subjectId, s);
  }
  const reviewList = exam.questionIds.filter((id) => tab === "todas" || exam.answers[id] !== getQuestion(id).answerId);
  const recs = [...wrongTopics.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className={cn("rounded-[20px] p-6 sm:p-8", dark || verdict ? "bg-navy text-white" : "border border-line bg-white")}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Ring value={score} size={120} stroke={9} track={dark || verdict ? "rgba(255,255,255,.12)" : "#EAE8EB"} color={score >= 0.7 ? "#3B9A76" : score >= 0.5 ? "#D5A44D" : "#D66A75"} label={`Nota: ${Math.round(score * 100)}%`}>
            <div className="text-center">
              <p className="font-display text-[32px] leading-none tabular">{Math.round(score * 100)}%</p>
              <p className={cn("mt-1 text-[11.5px]", dark || verdict ? "text-white/60" : "text-ink-3")}>de acerto</p>
            </div>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className={cn("text-[13px]", dark || verdict ? "text-white/60" : "text-ink-3")}>Resultado</p>
            <h1 className="mt-0.5 font-display text-[28px] leading-tight">{verdict ? verdict.text : exam.title}</h1>
            {verdict && <p className="mt-1 text-[13.5px] text-white/65">{exam.title}</p>}
            <div className={cn("mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4", dark || verdict ? "text-white" : "")}>
              <ResultStat label="Nota" value={`${exam.correct}/${total}`} dark={dark || !!verdict} />
              <ResultStat label="Tempo" value={formatClock(exam.timeUsedSec)} dark={dark || !!verdict} />
              <ResultStat label="Erros" value={String(wrong)} dark={dark || !!verdict} />
              <ResultStat label="Em branco" value={String(blank)} dark={dark || !!verdict} />
            </div>
          </div>
          {xp > 0 && (
            <div className={cn("flex items-center gap-2 self-start rounded-full px-3.5 py-2 text-[15px] font-semibold tabular sm:self-center", dark || verdict ? "bg-rose text-navy" : "bg-rose-soft text-[#8a3f7c]")}>
              <Sparkle size={16} /> +{xp} XP
            </div>
          )}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {onRetry && (
            <Button variant={dark || verdict ? "accent" : "primary"} icon={<RotateCcw size={15} />} onClick={onRetry}>
              Tentar novamente
            </Button>
          )}
          <Button variant={dark || verdict ? "inverse" : "secondary"} onClick={onClose}>
            Voltar
          </Button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Resultado por disciplina" />
          <ul className="space-y-3.5 px-5 pb-5">
            {[...bySubject.entries()].map(([sid, v]) => (
              <li key={sid}>
                <div className="flex justify-between text-[13.5px]">
                  <span>{getSubject(sid).name}</span>
                  <span className="font-semibold tabular">
                    {v.c}/{v.n}
                  </span>
                </div>
                <ProgressBar value={v.c / v.n} tone={v.c / v.n >= 0.7 ? "success" : v.c / v.n >= 0.5 ? "warning" : "danger"} className="mt-1.5" size="sm" />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelHeader title="Recomendações de revisão" description="Assuntos com erros nesta tentativa" />
          <div className="px-5 pb-5">
            {recs.length === 0 ? (
              <p className="text-[13.5px] text-ink-2">Nenhum erro nesta tentativa. Avance para questões de nível difícil.</p>
            ) : (
              <ul className="divide-y divide-line">
                {recs.map(([tid, n]) => (
                  <li key={tid} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium">{getTopic(tid).name}</p>
                      <p className="text-[12px] text-ink-3">
                        {getSubject(getTopic(tid).subjectId).short} · {n} {n === 1 ? "erro" : "erros"}
                      </p>
                    </div>
                    <Link href={`/estudar?assunto=${tid}`} className="shrink-0 text-[13px] font-medium text-mauve hover:text-ink">
                      Revisar resumo
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold">Correção com explicações</h2>
          <Segmented
            label="Questões exibidas"
            value={tab}
            onChange={setTab}
            options={[
              { value: "erradas", label: "Erradas e em branco", count: total - exam.correct },
              { value: "todas", label: "Todas", count: total },
            ]}
          />
        </div>
        {reviewList.length === 0 ? (
          <Panel className="flex items-center gap-3 p-5 text-[14px] text-ink-2">
            <CheckCircle2 className="text-success" size={18} /> Você acertou todas as questões.
          </Panel>
        ) : (
          <div className="space-y-4">
            {reviewList.map((id) => {
              const i = exam.questionIds.indexOf(id);
              const sel = exam.answers[id];
              return (
                <div key={id} className="relative">
                  {!sel && (
                    <p className="mb-1.5 flex items-center gap-1.5 text-[12.5px] text-ink-3">
                      <MinusCircle size={13} /> Questão {i + 1} deixada em branco
                    </p>
                  )}
                  <QuestionCard question={getQuestion(id)} index={`${i + 1}.`} selected={sel ?? "__"} revealed />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function ResultStat({ label, value, dark }: { label: string; value: string; dark: boolean }) {
  return (
    <div>
      <p className={cn("text-[12px]", dark ? "text-white/55" : "text-ink-3")}>{label}</p>
      <p className="mt-0.5 font-display text-[22px] leading-none tabular">{value}</p>
    </div>
  );
}
