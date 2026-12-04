"use client";

import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { Check, FileText, FlaskConical, Pencil, Trash2 } from "lucide-react";
import { z } from "zod";
import type { Contest, InterestArea, KnowledgeLevel, PlanSettings, StudyGoal, Weekday } from "@/domain/types";
import { useAppStore } from "@/store/app-store";
import { SUBJECTS } from "@/data/demo/subjects";
import { QUESTIONS } from "@/data/demo/questions";
import { buildDemoContests } from "@/data/demo/contests";
import { AREA_LABEL, GOAL_LABEL } from "@/domain/profile/labels";
import { relevantSubjectIds } from "@/domain/planning/planner";
import { formatMinutes, WEEKDAY_SHORT } from "@/lib/date";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Chip, Field, Input } from "@/components/ui/form";
import { DemoNotice, ProgressBar, Skeleton } from "@/components/ui/primitives";
import { KnowledgeGrid, KNOWLEDGE_LABEL, MinutesPicker, WeekdayPicker } from "@/features/planning/plan-inputs";
import { ContestForm } from "@/features/contests/contest-form";
import { QuestionCard } from "@/features/questions/question-card";

const STEPS = ["Boas-vindas", "Objetivo", "Área de interesse", "Disponibilidade", "Nível de conhecimento", "Concursos", "Diagnóstico", "Seu plano"] as const;

const nameSchema = z.object({
  name: z.string().trim().min(2, "Informe como podemos chamar você (mínimo 2 caracteres)."),
  email: z.union([z.literal(""), z.string().trim().email("E-mail inválido. Você pode deixar em branco.")]),
});

/** Uma questão demonstrativa de nível médio por disciplina. */
function diagnosticSet() {
  return SUBJECTS.map((s) => QUESTIONS.find((q) => q.subjectId === s.id && q.difficulty === "medio") ?? QUESTIONS.find((q) => q.subjectId === s.id)!);
}

export function Onboarding() {
  use(browser("O cadastro inicial salva os dados neste navegador."));
  const router = useRouter();
  const onboarded = useAppStore((s) => s.state.onboarded);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [nameError, setNameError] = useState<{ name?: string; email?: string }>({});
  const [goal, setGoal] = useState<StudyGoal | null>(null);
  const [areas, setAreas] = useState<InterestArea[]>([]);
  const [minutes, setMinutes] = useState(120);
  const [weekdays, setWeekdays] = useState<Weekday[]>([1, 2, 3, 4, 5]);
  const [knowledge, setKnowledge] = useState<Record<string, KnowledgeLevel>>(() => Object.fromEntries(SUBJECTS.map((s) => [s.id, 3 as KnowledgeLevel])));
  const [priorities, setPriorities] = useState<string[]>([]);
  const [contests, setContests] = useState<Contest[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contest | undefined>();
  const questions = useMemo(diagnosticSet, []);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skipDx, setSkipDx] = useState(false);
  const [creating, setCreating] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    if (onboarded && !creating) router.replace("/visao-geral");
  }, [onboarded, creating, router]);

  const plan: PlanSettings = {
    minutesPerDay: minutes,
    weekdays,
    contestIds: contests.map((c) => c.id),
    prioritySubjectIds: priorities,
    knowledge,
    blockMinutes: minutes >= 150 ? 50 : minutes >= 90 ? 45 : 30,
  };
  const planSubjects = relevantSubjectIds({ plan, contests });
  const firstName = name.trim().split(/\s+/)[0] || "";

  function next() {
    setStepError(null);
    if (step === 0) {
      const parsed = nameSchema.safeParse({ name, email });
      if (!parsed.success) {
        const e: typeof nameError = {};
        for (const i of parsed.error.issues) e[i.path[0] as "name" | "email"] ??= i.message;
        setNameError(e);
        return;
      }
      setNameError({});
    }
    if (step === 1 && !goal) return setStepError("Escolha o objetivo que mais combina com você.");
    if (step === 2 && areas.length === 0) return setStepError("Escolha ao menos uma área de interesse.");
    if (step === 3 && weekdays.length === 0) return setStepError("Escolha ao menos um dia da semana.");
    if (step === 6 && !skipDx && qIndex < questions.length - 1) {
      if (!answers[questions[qIndex].id]) return setStepError("Escolha uma alternativa ou pule o diagnóstico.");
      return setQIndex(qIndex + 1);
    }
    if (step === 6 && !skipDx && !answers[questions[qIndex].id]) return setStepError("Escolha uma alternativa ou pule o diagnóstico.");
    setStep(Math.min(STEPS.length - 1, step + 1));
    window.scrollTo({ top: 0 });
  }

  function back() {
    setStepError(null);
    if (step === 6 && !skipDx && qIndex > 0) return setQIndex(qIndex - 1);
    setStep(Math.max(0, step - 1));
  }

  function finish() {
    setCreating(true);
    const diagnostic = skipDx ? [] : Object.entries(answers).map(([questionId, selectedId]) => ({ questionId, selectedId }));
    // Pequeno atraso só para o estado de carregamento ser perceptível.
    window.setTimeout(() => {
      completeOnboarding({ name, email, goal: goal!, areas, contests, plan, diagnostic });
      router.replace("/visao-geral");
    }, 450);
  }

  const answeredCount = Object.keys(answers).length;
  const dxCorrect = questions.filter((q) => answers[q.id] === q.answerId).length;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[320px_1fr]">
      {/* Trilha de passos */}
      <aside className="bg-navy px-6 py-6 text-white lg:sticky lg:top-0 lg:h-dvh lg:px-8 lg:py-10">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="text-[12.5px] text-white/60 lg:hidden">
            Passo {step + 1} de {STEPS.length}
          </span>
        </div>
        <ProgressBar className="mt-5 lg:hidden" tone="light" value={(step + 1) / STEPS.length} label="Progresso do cadastro" size="sm" />
        <ol className="mt-12 hidden space-y-1 lg:block">
          {STEPS.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px]", i === step ? "bg-white/8 text-white" : i < step ? "text-white/75" : "text-white/40")} aria-current={i === step ? "step" : undefined}>
              <span className={cn("flex size-6 items-center justify-center rounded-full text-[12px] tabular", i < step ? "bg-rose text-navy" : i === step ? "border border-rose text-rose" : "border border-white/20")}>
                {i < step ? <Check size={13} strokeWidth={2.6} /> : i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
        <p className="mt-10 hidden text-[12.5px] leading-relaxed text-white/45 lg:block">Leva cerca de 4 minutos. Tudo pode ser ajustado depois em Meu perfil e Meu planejamento.</p>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10 lg:px-16 lg:py-14">
        <div className="mx-auto w-full max-w-2xl flex-1">
          <p className="text-[13px] text-mauve">{STEPS[step]}</p>

          {step === 0 && (
            <StepBody title="Vamos montar sua preparação." description="Algumas perguntas rápidas para criar um plano feito para a sua rotina e os seus concursos.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Como podemos chamar você?" htmlFor="o-name" error={nameError.name}>
                  <Input id="o-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!nameError.name} autoComplete="given-name" placeholder="Seu nome" />
                </Field>
                <Field label="E-mail (opcional)" htmlFor="o-email" error={nameError.email} hint="Fica só neste navegador por enquanto.">
                  <Input id="o-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!nameError.email} autoComplete="email" placeholder="voce@email.com" />
                </Field>
              </div>
              <p className="mt-6 rounded-[12px] bg-lilac-soft/60 p-4 text-[13px] leading-relaxed text-ink-2">
                Nesta versão não há login: seus dados ficam salvos apenas neste navegador. A sincronização entre dispositivos está planejada para uma próxima etapa.
              </p>
            </StepBody>
          )}

          {step === 1 && (
            <StepBody title={`${firstName ? firstName + ", qual" : "Qual"} é o seu objetivo principal?`} description="Isso ajuda a ajustar o tom das recomendações e o ritmo sugerido.">
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Objetivo principal">
                {(Object.keys(GOAL_LABEL) as StudyGoal[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="radio"
                    aria-checked={goal === g}
                    onClick={() => setGoal(g)}
                    className={cn("rounded-[14px] border p-4 text-left transition", goal === g ? "border-navy bg-white shadow-[0_0_0_1px_#17172A]" : "border-line bg-white hover:border-lilac")}
                  >
                    <p className="font-semibold text-ink">{GOAL_LABEL[g].label}</p>
                    <p className="mt-1 text-[13px] text-ink-3">{GOAL_LABEL[g].description}</p>
                  </button>
                ))}
              </div>
            </StepBody>
          )}

          {step === 2 && (
            <StepBody title="Quais áreas te interessam?" description="Escolha quantas quiser. Usamos isso para sugerir concursos e conteúdos.">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(AREA_LABEL) as InterestArea[]).map((a) => (
                  <Chip key={a} selected={areas.includes(a)} onClick={() => setAreas(areas.includes(a) ? areas.filter((x) => x !== a) : [...areas, a])}>
                    {AREA_LABEL[a]}
                  </Chip>
                ))}
              </div>
            </StepBody>
          )}

          {step === 3 && (
            <StepBody title="Quanto tempo você tem para estudar?" description="Seja realista: um plano possível vale mais do que um plano perfeito que não cabe na semana.">
              <div className="space-y-6">
                <div className="rounded-[14px] border border-line bg-white p-5">
                  <MinutesPicker value={minutes} onChange={setMinutes} />
                </div>
                <div>
                  <p className="mb-2 text-[13px] font-medium">Em quais dias?</p>
                  <WeekdayPicker value={weekdays} onChange={setWeekdays} />
                </div>
                <p className="text-[13px] text-ink-3">
                  Total semanal: <strong className="text-ink">{formatMinutes(minutes * weekdays.length)}</strong>
                </p>
              </div>
            </StepBody>
          )}

          {step === 4 && (
            <StepBody title="Como você se avalia em cada disciplina?" description="Uma estimativa inicial. Depois, o domínio passa a ser medido pelas suas respostas.">
              <KnowledgeGrid subjectIds={SUBJECTS.map((s) => s.id)} value={knowledge} onChange={setKnowledge} />
              <p className="mb-2 mt-6 text-[13px] font-medium">Alguma disciplina é prioridade para você? (opcional)</p>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map((s) => (
                  <Chip key={s.id} selected={priorities.includes(s.id)} onClick={() => setPriorities(priorities.includes(s.id) ? priorities.filter((x) => x !== s.id) : [...priorities, s.id])}>
                    {s.name}
                  </Chip>
                ))}
              </div>
            </StepBody>
          )}

          {step === 5 && (
            <StepBody title="Para quais concursos você está se preparando?" description="O plano usa as disciplinas e os pesos de cada edital. Você pode cadastrar agora ou depois.">
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => { setEditing(undefined); setFormOpen(true); }} className="flex items-start gap-3 rounded-[14px] border border-line bg-white p-4 text-left hover:border-lilac">
                  <FileText size={18} className="mt-0.5 text-mauve" />
                  <span>
                    <span className="block font-semibold text-ink">Cadastrar um concurso</span>
                    <span className="mt-0.5 block text-[13px] text-ink-3">Informe órgão, cargo, banca, data e disciplinas do edital.</span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={contests.some((c) => c.isDemo)}
                  onClick={() => setContests([...contests, ...buildDemoContests().slice(0, 2)])}
                  className="flex items-start gap-3 rounded-[14px] border border-dashed border-mauve/50 bg-white p-4 text-left hover:border-mauve disabled:opacity-50"
                >
                  <FlaskConical size={18} className="mt-0.5 text-mauve" />
                  <span>
                    <span className="block font-semibold text-ink">Usar exemplos fictícios</span>
                    <span className="mt-0.5 block text-[13px] text-ink-3">Dois concursos inventados, só para testar o planejamento. Não são oportunidades reais.</span>
                  </span>
                </button>
              </div>
              {contests.length > 0 ? (
                <ul className="mt-5 divide-y divide-line rounded-[14px] border border-line bg-white">
                  {contests.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-ink">{c.name}</p>
                        <p className="truncate text-[12.5px] text-ink-3">
                          {c.organization} · {c.subjects.length} disciplinas
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {c.isDemo && <DemoNotice>fictício</DemoNotice>}
                        {!c.isDemo && (
                          <button type="button" aria-label={`Editar ${c.name}`} onClick={() => { setEditing(c); setFormOpen(true); }} className="rounded-[8px] p-2 text-ink-3 hover:bg-canvas hover:text-ink">
                            <Pencil size={15} />
                          </button>
                        )}
                        <button type="button" aria-label={`Remover ${c.name}`} onClick={() => setContests(contests.filter((x) => x.id !== c.id))} className="rounded-[8px] p-2 text-ink-3 hover:bg-danger-soft hover:text-danger">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 text-[13px] text-ink-3">Sem concursos por enquanto? Tudo bem: avance e o plano usará todas as disciplinas básicas. Você pode cadastrar editais depois.</p>
              )}
              {formOpen && (
                <ContestForm
                  key={editing?.id ?? "novo"}
                  open
                  initial={editing}
                  onClose={() => setFormOpen(false)}
                  onSave={(c) => {
                    setContests(editing ? contests.map((x) => (x.id === c.id ? c : x)) : [...contests, c]);
                    setFormOpen(false);
                  }}
                />
              )}
            </StepBody>
          )}

          {step === 6 && (
            <StepBody
              title={skipDx ? "Diagnóstico pulado" : "Diagnóstico rápido"}
              description={skipDx ? "Sem problema. O domínio de cada assunto será medido conforme você resolver questões." : "Uma questão por disciplina para calibrar seu ponto de partida. As respostas não valem XP e o gabarito não aparece agora."}
            >
              {skipDx ? (
                <Button variant="secondary" onClick={() => setSkipDx(false)}>
                  Fazer o diagnóstico
                </Button>
              ) : (
                <>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="text-[13px] text-ink-3 tabular">
                      Questão {qIndex + 1} de {questions.length}
                    </span>
                    <button type="button" onClick={() => { setSkipDx(true); setStepError(null); }} className="text-[13px] font-medium text-mauve hover:text-ink">
                      Pular diagnóstico
                    </button>
                  </div>
                  <ProgressBar value={(qIndex + 1) / questions.length} size="sm" tone="mauve" label="Progresso do diagnóstico" className="mb-4" />
                  <QuestionCard key={questions[qIndex].id} question={questions[qIndex]} selected={answers[questions[qIndex].id]} onSelect={(id) => { setAnswers({ ...answers, [questions[qIndex].id]: id }); setStepError(null); }} />
                </>
              )}
            </StepBody>
          )}

          {step === 7 && (
            <StepBody title={`Tudo pronto${firstName ? ", " + firstName : ""}.`} description="Confira o resumo. Ao criar o plano, montamos seu cronograma das próximas duas semanas e as missões de hoje.">
              <dl className="divide-y divide-line rounded-[14px] border border-line bg-white text-[13.5px]">
                <Row label="Objetivo">{goal ? GOAL_LABEL[goal].label : "—"}</Row>
                <Row label="Áreas">{areas.map((a) => AREA_LABEL[a]).join(", ")}</Row>
                <Row label="Rotina">
                  {formatMinutes(minutes)} por dia · {[1, 2, 3, 4, 5, 6, 0].filter((d) => weekdays.includes(d as Weekday)).map((d) => WEEKDAY_SHORT[d]).join(", ")}
                </Row>
                <Row label="Concursos">{contests.length ? contests.map((c) => c.name + (c.isDemo ? " (fictício)" : "")).join(", ") : "Nenhum por enquanto"}</Row>
                <Row label="Disciplinas no plano">{planSubjects.length}</Row>
                <Row label="Menor nível informado">
                  {SUBJECTS.filter((s) => planSubjects.includes(s.id))
                    .sort((a, b) => knowledge[a.id] - knowledge[b.id])
                    .slice(0, 2)
                    .map((s) => `${s.name} (${KNOWLEDGE_LABEL[knowledge[s.id]]})`)
                    .join(", ")}
                </Row>
                <Row label="Diagnóstico">{skipDx || answeredCount === 0 ? "Pulado" : `${dxCorrect} de ${questions.length} acertos`}</Row>
              </dl>
              {creating && (
                <div className="mt-5 space-y-2" role="status" aria-label="Criando seu plano">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              )}
            </StepBody>
          )}

          {stepError && (
            <p role="alert" className="mt-4 text-[13px] text-danger">
              {stepError}
            </p>
          )}
        </div>

        <div className="mx-auto mt-10 flex w-full max-w-2xl items-center justify-between gap-3 border-t border-line pt-5">
          {step > 0 ? (
            <Button variant="ghost" onClick={back} disabled={creating}>
              Voltar
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => router.push("/")}>
              Cancelar
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button onClick={next}>{step === 6 && !skipDx && qIndex < questions.length - 1 ? "Próxima questão" : "Continuar"}</Button>
          ) : (
            <Button onClick={finish} disabled={creating}>
              {creating ? "Criando seu plano…" : "Criar meu plano"}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}

function StepBody({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="animate-rise">
      <h1 className="mt-2 font-display text-[30px] leading-tight sm:text-[36px]">{title}</h1>
      <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-ink-2">{description}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="text-ink-3">{label}</dt>
      <dd className="font-medium text-ink sm:text-right">{children}</dd>
    </div>
  );
}

export function OnboardingFallback() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[320px_1fr]">
      <div className="bg-navy" />
      <div className="space-y-4 p-10">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}
