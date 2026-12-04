"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  CalendarCheck,
  Clock,
  Crown,
  FileText,
  Flame,
  Lock,
  Repeat2,
  Search,
  Shield,
  Swords,
  Target,
  TrendingUp,
} from "lucide-react";
import type { BoardStyle, ExamAttempt } from "@/domain/types";
import type { Outcome } from "@/domain/engine";
import { useAppStore } from "@/store/app-store";
import { selectMissions, selectReviews, selectStats, useMemoState, useToday } from "@/store/selectors";
import { LEVELS } from "@/domain/gamification/levels";
import { ACHIEVEMENTS, type AchievementDef } from "@/domain/gamification/achievements";
import { XP_RULES, STREAK_MILESTONES } from "@/domain/gamification/xp";
import { BATTLES, BOSSES, SEASONS, bossSet, filterQuestions, pickQuestions, progressiveSet, type BattleTemplate, type BossTemplate } from "@/domain/exams/catalog";
import { QUESTIONS, BOARD_STYLE_SHORT } from "@/data/demo/questions";
import { SUBJECTS, getSubject } from "@/data/demo/subjects";
import { computeTopicMastery } from "@/domain/learning/mastery";
import { formatShortDate, toDateKey } from "@/lib/date";
import { cn, formatNumber } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Segmented, Select } from "@/components/ui/form";
import { Badge, EmptyState, Panel, PanelHeader, ProgressBar } from "@/components/ui/primitives";
import { MissionList } from "./mission-list";
import { ProgressMap } from "./progress-map";
import { QuizRunner, type QuizConfig } from "@/features/exams/quiz-runner";
import { ExamResult } from "@/features/exams/exam-result";

type Tab = "jornada" | "missoes" | "batalhas" | "chefes" | "conquistas" | "temporadas" | "xp";
type Run = { config: QuizConfig; boss?: BossTemplate } | null;
type Result = { exam: ExamAttempt; outcome?: Outcome; config: QuizConfig; boss?: BossTemplate } | null;

const ACH_ICON: Record<AchievementDef["icon"], typeof Award> = {
  calendar: CalendarCheck,
  target: Target,
  file: FileText,
  flame: Flame,
  crown: Crown,
  trend: TrendingUp,
  repeat: Repeat2,
  search: Search,
  shield: Shield,
  clock: Clock,
};

export function Quest() {
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>((params.get("aba") as Tab) ?? "jornada");
  const [run, setRun] = useState<Run>(null);
  const [result, setResult] = useState<Result>(null);
  const state = useAppStore((s) => s.state);
  const today = useToday();
  const stats = useMemoState(selectStats);
  const missions = useMemoState(selectMissions);
  const reviews = useMemoState(selectReviews);

  if (run) {
    return (
      <QuizRunner
        config={run.config}
        onExit={() => setRun(null)}
        onFinish={(r) => {
          setResult({ ...r, config: run.config, boss: run.boss });
          setRun(null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  if (result) {
    const score = result.exam.correct / result.exam.questionIds.length;
    const verdict = result.boss
      ? score >= result.boss.winThreshold
        ? { won: true, text: "Chefe vencido!" }
        : { won: false, text: `Faltou pouco: a vitória exige ${Math.round(result.boss.winThreshold * 100)}%` }
      : undefined;
    return (
      <ExamResult
        exam={result.exam}
        outcome={result.outcome}
        dark
        verdict={verdict}
        onClose={() => setResult(null)}
        onRetry={() => {
          const cfg = result.boss ? bossConfig(result.boss) : { ...result.config, questions: pickQuestions(result.config.questions, result.config.questions.length) };
          setResult(null);
          setRun({ config: cfg, boss: result.boss });
        }}
      />
    );
  }

  const { level, next, progress, xpIntoLevel, xpForNext } = stats.level;

  return (
    <div className="space-y-6">
      {/* Cabeçalho de progressão */}
      <section className="relative overflow-hidden rounded-[22px] bg-navy p-6 text-white sm:p-8">
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-end">
          <div>
            <p className="text-[13px] text-white/55">MAUV Quest · Nível {level.index}</p>
            <h1 className="mt-1 font-display text-[44px] leading-none sm:text-[56px]">{level.name}</h1>
            <p className="mt-3 max-w-md text-[14px] text-white/65">{level.tagline}</p>
            <div className="mt-6 max-w-md">
              <div className="flex justify-between text-[12.5px] text-white/70 tabular">
                <span>{formatNumber(stats.xp)} XP</span>
                <span>{next ? `${formatNumber(xpForNext - xpIntoLevel)} XP para ${next.name}` : "Nível máximo"}</span>
              </div>
              <ProgressBar value={progress} className="mt-2 bg-white/10" label="Progresso até o próximo nível" />
            </div>
          </div>
          <ol className="grid grid-cols-6 items-end gap-1.5" aria-label="Níveis">
            {LEVELS.map((l) => {
              const reached = stats.xp >= l.minXp;
              const isCurrent = l.index === level.index;
              return (
                <li key={l.index} className="flex flex-col items-center gap-2 text-center">
                  <div
                    className={cn("w-full rounded-t-[8px] transition-all", reached ? (isCurrent ? "bg-rose" : "bg-white/35") : "bg-white/8")}
                    style={{ height: 24 + l.index * 16 }}
                    aria-hidden
                  />
                  <span title={l.name} className={cn("w-full truncate text-[11px] leading-tight", isCurrent ? "text-rose" : reached ? "text-white/80" : "text-white/40")}>
                    <span className="sm:hidden" aria-hidden>{l.index}</span>
                    <span className="sr-only sm:hidden">{l.name}</span>
                    <span className="hidden sm:inline">{l.name}</span>
                  </span>
                  <span className="hidden text-[10px] text-white/35 tabular sm:inline">{formatNumber(l.minXp)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <Segmented
        label="Seções da MAUV Quest"
        value={tab}
        onChange={(t) => {
          setTab(t);
          router.replace(`/quest?aba=${t}`, { scroll: false });
        }}
        options={[
          { value: "jornada", label: "Jornada" },
          { value: "missoes", label: "Missões", count: [...missions.daily, ...missions.weekly].filter((m) => m.status === "pronta").length || undefined },
          { value: "batalhas", label: "Batalhas" },
          { value: "chefes", label: "Chefes de fase" },
          { value: "conquistas", label: "Conquistas", count: Object.keys(state.achievements).length },
          { value: "temporadas", label: "Temporadas" },
          { value: "xp", label: "Extrato de XP" },
        ]}
      />

      {tab === "jornada" && (
        <div className="space-y-6">
          <ProgressMap state={state} today={today} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Panel className="p-5">
              <p className="text-[12.5px] text-ink-3">Sequência atual</p>
              <p className="mt-1 flex items-center gap-2 font-display text-[30px] tabular">
                {stats.streak} <Flame size={20} className="text-rose" />
              </p>
              <p className="text-[12px] text-ink-3">Recorde: {stats.bestStreak} dias. Descansar não remove XP.</p>
            </Panel>
            <Panel className="p-5">
              <p className="text-[12.5px] text-ink-3">Conquistas</p>
              <p className="mt-1 font-display text-[30px] tabular">
                {Object.keys(state.achievements).length}
                <span className="text-[18px] text-ink-3">/{ACHIEVEMENTS.length}</span>
              </p>
              <p className="text-[12px] text-ink-3">Badges desbloqueados</p>
            </Panel>
            <Panel className="p-5">
              <p className="text-[12.5px] text-ink-3">XP hoje</p>
              <p className="mt-1 font-display text-[30px] tabular">+{stats.xpToday}</p>
              <p className="text-[12px] text-ink-3">Revisões e evolução valem mais</p>
            </Panel>
          </div>
        </div>
      )}

      {tab === "missoes" && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel>
            <PanelHeader title="Missões diárias" description="Renovadas todos os dias, baseadas no seu plano" />
            <MissionList missions={missions.daily} />
          </Panel>
          <Panel>
            <PanelHeader title="Missões semanais" description="Renovadas toda segunda-feira" />
            <MissionList missions={missions.weekly} />
          </Panel>
        </div>
      )}

      {tab === "batalhas" && <Battles onStart={(config) => setRun({ config })} wrongIds={reviews.wrongQuestionIds} />}

      {tab === "chefes" && (
        <div className="grid gap-4 lg:grid-cols-3">
          {BOSSES.map((b) => {
            const tries = state.examAttempts.filter((e) => e.templateId === b.id);
            const best = tries.reduce((m, e) => Math.max(m, e.correct / e.questionIds.length), 0);
            const won = state.xpLedger.some((e) => e.key === `chefe-vitoria:${b.id}`);
            return (
              <section key={b.id} className="flex flex-col rounded-[18px] bg-navy p-5 text-white">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-10 items-center justify-center rounded-[12px] bg-white/8">
                    <Shield size={20} className={won ? "text-rose" : "text-white/70"} />
                  </span>
                  {won ? <Badge tone="accent">Vencido</Badge> : tries.length ? <Badge className="bg-white/10 text-white/80">Em aberto</Badge> : null}
                </div>
                <h3 className="mt-4 font-display text-[20px] leading-tight">{b.name}</h3>
                <p className="mt-1 text-[13px] text-white/60">{b.description}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
                  <div>
                    <p className="text-white/45">Tentativas</p>
                    <p className="text-[15px] font-semibold tabular">{tries.length}</p>
                  </div>
                  <div>
                    <p className="text-white/45">Melhor</p>
                    <p className="text-[15px] font-semibold tabular">{tries.length ? `${Math.round(best * 100)}%` : "—"}</p>
                  </div>
                  <div>
                    <p className="text-white/45">Vitória</p>
                    <p className="text-[15px] font-semibold tabular">{Math.round(b.winThreshold * 100)}%</p>
                  </div>
                </div>
                {tries.length > 0 && (
                  <div className="mt-4 flex h-10 items-end gap-1" aria-label="Evolução das tentativas">
                    {tries.slice(-8).map((t) => {
                      const v = t.correct / t.questionIds.length;
                      return <span key={t.id} title={`${Math.round(v * 100)}% em ${formatShortDate(toDateKey(t.finishedAt))}`} className={cn("w-4 rounded-t-[3px]", v >= b.winThreshold ? "bg-rose" : "bg-white/30")} style={{ height: `${Math.max(8, v * 100)}%` }} />;
                    })}
                  </div>
                )}
                <div className="mt-auto pt-5">
                  <Button variant="accent" className="w-full" onClick={() => setRun({ config: bossConfig(b), boss: b })}>
                    {tries.length ? "Enfrentar novamente" : "Enfrentar chefe"}
                  </Button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {tab === "conquistas" && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ACHIEVEMENTS.map((a) => {
            const unlockedAt = state.achievements[a.id];
            const p = a.progress(state, today);
            const Icon = ACH_ICON[a.icon];
            return (
              <article key={a.id} className={cn("flex gap-4 rounded-[16px] border p-4", unlockedAt ? "border-navy bg-navy text-white" : "border-line bg-white")}>
                <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-full", unlockedAt ? "bg-rose text-navy" : "bg-canvas text-ink-3")}>
                  {unlockedAt ? <Icon size={22} /> : <Lock size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[14px] font-semibold">{a.name}</h3>
                    <span className={cn("text-[11px] capitalize", unlockedAt ? "text-white/50" : "text-ink-3")}>{a.tier}</span>
                  </div>
                  <p className={cn("mt-0.5 text-[12.5px]", unlockedAt ? "text-white/65" : "text-ink-3")}>{a.description}</p>
                  {unlockedAt ? (
                    <p className="mt-2 text-[12px] text-rose">Desbloqueada em {formatShortDate(toDateKey(unlockedAt))}</p>
                  ) : (
                    <div className="mt-2.5 flex items-center gap-2">
                      <ProgressBar value={p.current / p.target} size="sm" tone="mauve" />
                      <span className="shrink-0 text-[11.5px] text-ink-2 tabular">
                        {Math.min(p.current, p.target)}/{p.target}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "temporadas" && <Seasons />}

      {tab === "xp" && (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <Panel>
            <PanelHeader title="Extrato de XP" description="Cada ponto tem origem registrada; nenhuma atividade pontua duas vezes" />
            {state.xpLedger.length === 0 ? (
              <EmptyState title="Seu extrato está vazio" description="Resolva uma questão ou revise um flashcard para ganhar seus primeiros pontos." />
            ) : (
              <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
                {state.xpLedger
                  .slice(-60)
                  .reverse()
                  .map((e) => (
                    <li key={e.key} className="flex items-center justify-between gap-3 px-5 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px]">{e.label}</p>
                        <p className="text-[11.5px] text-ink-3">{formatShortDate(toDateKey(e.at))}</p>
                      </div>
                      <span className="shrink-0 text-[13.5px] font-semibold text-[#8a3f7c] tabular">+{e.amount}</span>
                    </li>
                  ))}
              </ul>
            )}
          </Panel>
          <Panel>
            <PanelHeader title="Como ganhar XP" description="Aprendizagem real vale mais do que volume" />
            <ul className="divide-y divide-line">
              {(Object.keys(XP_RULES) as (keyof typeof XP_RULES)[])
                .filter((k) => XP_RULES[k].base > 0 || k === "missao-concluida" || k === "sequencia-marco")
                .map((k) => (
                  <li key={k} className="flex items-start justify-between gap-3 px-5 py-2.5">
                    <div>
                      <p className="text-[13.5px] font-medium">{XP_RULES[k].label}</p>
                      <p className="text-[12px] text-ink-3">{XP_RULES[k].description}</p>
                    </div>
                    <span className="shrink-0 text-[13px] font-semibold tabular">
                      {k === "missao-concluida" ? "20–100" : k === "sequencia-marco" ? `${Object.values(STREAK_MILESTONES)[0]}–${Object.values(STREAK_MILESTONES).at(-1)}` : `+${XP_RULES[k].base}`}
                    </span>
                  </li>
                ))}
            </ul>
          </Panel>
        </div>
      )}
    </div>
  );
}

function bossConfig(b: BossTemplate): QuizConfig {
  return { kind: "chefe", templateId: b.id, title: b.name, questions: bossSet(b), durationSec: b.durationSec };
}

function Battles({ onStart, wrongIds }: { onStart: (c: QuizConfig) => void; wrongIds: string[] }) {
  const state = useAppStore((s) => s.state);
  const today = useToday();
  const [pending, setPending] = useState<BattleTemplate | null>(null);
  const [subject, setSubject] = useState(SUBJECTS[0].id);
  const [board, setBoard] = useState<BoardStyle>("cebraspe");

  function build(t: BattleTemplate): QuizConfig {
    let questions = pickQuestions(QUESTIONS, t.questionCount);
    let title = t.name;
    if (t.id === "progressiva") questions = progressiveSet(t.questionCount);
    if (t.id === "disciplina") {
      questions = pickQuestions(filterQuestions({ subjectIds: [subject] }), t.questionCount);
      title = `Desafio · ${getSubject(subject).short}`;
    }
    if (t.id === "banca") {
      questions = pickQuestions(filterQuestions({ boardStyle: board }), t.questionCount);
      title = `Desafio · ${BOARD_STYLE_SHORT[board]}`;
    }
    if (t.id === "revisao") {
      const reviewTopics = new Set(
        QUESTIONS.map((q) => q.topicId).filter((tid) => computeTopicMastery(tid, state.attempts, today).needsReview),
      );
      const pool = QUESTIONS.filter((q) => wrongIds.includes(q.id) || reviewTopics.has(q.topicId));
      questions = pickQuestions(pool.length >= 3 ? pool : QUESTIONS, t.questionCount);
    }
    return { kind: "batalha", templateId: t.id, title, questions, durationSec: t.durationSec, instantFeedback: true };
  }

  const history = state.examAttempts.filter((e) => e.kind === "batalha").slice(-5).reverse();

  return (
    <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
      <div className="grid gap-3 sm:grid-cols-2">
        {BATTLES.map((t) => (
          <article key={t.id} className="flex flex-col rounded-[16px] border border-line bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-[10px] bg-navy text-rose">
                <Swords size={17} />
              </span>
              <h3 className="text-[14.5px] font-semibold">{t.name}</h3>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{t.description}</p>
            {t.id === "revisao" && (
              <p className="mt-1.5 text-[12px] text-ink-3">{wrongIds.length ? `${wrongIds.length} questões com erro no último resultado` : "Sem erros pendentes: usa questões variadas"}</p>
            )}
            <div className="mt-auto flex items-center justify-between pt-4">
              <span className="text-[12px] text-ink-3">
                {t.questionCount} questões{t.durationSec ? ` · ${t.durationSec / 60} min` : ""}
              </span>
              <Button size="sm" onClick={() => (t.needs ? setPending(t) : onStart(build(t)))}>
                Começar
              </Button>
            </div>
          </article>
        ))}
      </div>
      <Panel className="self-start">
        <PanelHeader title="Últimas batalhas" />
        {history.length === 0 ? (
          <EmptyState icon={<Swords size={18} />} title="Nenhuma batalha ainda" description="Batalhas mostram a explicação logo após cada resposta." />
        ) : (
          <ul className="divide-y divide-line">
            {history.map((e) => (
              <li key={e.id} className="flex items-center justify-between px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-medium">{e.title}</p>
                  <p className="text-[12px] text-ink-3">{formatShortDate(toDateKey(e.finishedAt))}</p>
                </div>
                <span className="text-[13px] font-semibold tabular">
                  {e.correct}/{e.questionIds.length}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Dialog
        open={!!pending}
        onClose={() => setPending(null)}
        title={pending?.name ?? ""}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPending(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                const t = pending!;
                setPending(null);
                onStart(build(t));
              }}
            >
              Começar
            </Button>
          </>
        }
      >
        {pending?.needs === "subject" ? (
          <Field label="Disciplina" htmlFor="b-subject">
            <Select id="b-subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label="Banca (formato)" htmlFor="b-board">
            <Select id="b-board" value={board} onChange={(e) => setBoard(e.target.value as BoardStyle)}>
              {(Object.keys(BOARD_STYLE_SHORT) as BoardStyle[]).map((b) => (
                <option key={b} value={b}>
                  {BOARD_STYLE_SHORT[b]}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </Dialog>
    </div>
  );
}

function Seasons() {
  const joined = useAppStore((s) => s.state.joinedSeasons);
  const toggle = useAppStore((s) => s.toggleSeason);
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-[13.5px] text-ink-2">
        Temporadas são eventos com tema e duração definidos. Participar organiza suas missões em torno do tema; sair não remove nenhum XP conquistado.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {SEASONS.map((s) => {
          const isJoined = joined.includes(s.id);
          return (
            <article key={s.id} className={cn("flex flex-col rounded-[16px] border p-5", s.status === "ativa" ? "border-line bg-white" : "border-dashed border-lilac bg-transparent")}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-[19px] leading-snug">{s.name}</h3>
                <Badge tone={s.status === "ativa" ? (isJoined ? "accent" : "success") : "neutral"}>{s.status === "ativa" ? (isJoined ? "Participando" : "Aberta") : "Em breve"}</Badge>
              </div>
              <p className="mt-1.5 text-[13px] text-ink-2">{s.description}</p>
              <p className="mt-2 text-[12px] text-ink-3">{s.durationDays} dias</p>
              {s.status === "ativa" && (
                <div className="mt-auto pt-4">
                  <Button size="sm" variant={isJoined ? "secondary" : "primary"} onClick={() => toggle(s.id)}>
                    {isJoined ? "Sair da temporada" : "Participar"}
                  </Button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
