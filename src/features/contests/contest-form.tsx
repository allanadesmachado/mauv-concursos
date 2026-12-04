"use client";

import { useState } from "react";
import { z } from "zod";
import type { BoardStyle, Contest, ContestStatus, Education } from "@/domain/types";
import { CONTEST_STATUS, EDUCATION_LABEL } from "@/domain/exams/compare";
import { SUBJECTS } from "@/data/demo/subjects";
import { BOARD_STYLE_SHORT } from "@/data/demo/questions";
import { uid } from "@/lib/id";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

/** Validação do cadastro de concurso (zod). */
const schema = z.object({
  name: z.string().trim().min(3, "Informe o cargo (mínimo 3 caracteres)."),
  organization: z.string().trim().min(2, "Informe o órgão."),
  board: z.string().trim().min(2, "Informe a banca organizadora."),
  examDate: z
    .string()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida."),
  salary: z
    .string()
    .optional()
    .refine((v) => !v || (Number(v) > 0 && Number(v) < 200000), "Informe um valor entre 1 e 200.000."),
  subjects: z.array(z.object({ subjectId: z.string(), weight: z.number().min(1).max(100), topicIds: z.array(z.string()).min(1, "Escolha ao menos um assunto.") })).min(1, "Escolha ao menos uma disciplina do edital."),
});

type Errors = Partial<Record<"name" | "organization" | "board" | "examDate" | "salary" | "subjects", string>>;

export function ContestForm({
  open,
  initial,
  onClose,
  onSave,
  prefillNote,
}: {
  open: boolean;
  initial?: Contest;
  onClose: () => void;
  onSave: (c: Contest) => void;
  prefillNote?: string;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [organization, setOrganization] = useState(initial?.organization ?? "");
  const [board, setBoard] = useState(initial?.board ?? "");
  const [boardStyle, setBoardStyle] = useState<BoardStyle | "">(initial?.boardStyle ?? "");
  const [examDate, setExamDate] = useState(initial?.examDate ?? "");
  const [salary, setSalary] = useState(initial?.salary ? String(initial.salary) : "");
  const [education, setEducation] = useState<Education>(initial?.education ?? "medio");
  const [status, setStatus] = useState<ContestStatus>(initial?.status ?? "acompanhamento");
  const [notes, setNotes] = useState(initial?.notes ?? prefillNote ?? "");
  const [subjects, setSubjects] = useState(initial?.subjects ?? []);
  const [errors, setErrors] = useState<Errors>({});

  function toggleSubject(id: string) {
    setSubjects((list) =>
      list.some((s) => s.subjectId === id)
        ? list.filter((s) => s.subjectId !== id)
        : [...list, { subjectId: id, weight: 10, topicIds: SUBJECTS.find((s) => s.id === id)!.topics.map((t) => t.id) }],
    );
  }

  function submit() {
    const parsed = schema.safeParse({ name, organization, board, examDate: examDate || undefined, salary: salary || undefined, subjects });
    if (!parsed.success) {
      const e: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        e[key] ??= issue.message;
      }
      setErrors(e);
      return;
    }
    onSave({
      id: initial?.id || uid("concurso"),
      name: name.trim(),
      organization: organization.trim(),
      board: board.trim(),
      boardStyle: boardStyle || undefined,
      examDate: examDate || undefined,
      salary: salary ? Number(salary) : undefined,
      education,
      status,
      favorite: initial?.favorite ?? true,
      subjects,
      notes: notes.trim() || undefined,
      isDemo: initial?.isDemo ?? false,
      createdAt: initial?.createdAt ?? new Date().toISOString(),
    });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={initial?.id ? "Editar concurso" : "Cadastrar concurso"}
      description={initial && !initial.id ? "Confira os dados lidos do PDF e corrija o que for preciso antes de salvar." : "Registre as informações do edital."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit}>{initial?.id ? "Salvar alterações" : "Cadastrar concurso"}</Button>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cargo" htmlFor="c-name" error={errors.name}>
            <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} placeholder="Ex.: Analista Judiciário" />
          </Field>
          <Field label="Órgão" htmlFor="c-org" error={errors.organization}>
            <Input id="c-org" value={organization} onChange={(e) => setOrganization(e.target.value)} aria-invalid={!!errors.organization} placeholder="Ex.: Tribunal Regional…" />
          </Field>
          <Field label="Banca organizadora" htmlFor="c-board" error={errors.board}>
            <Input id="c-board" value={board} onChange={(e) => setBoard(e.target.value)} aria-invalid={!!errors.board} placeholder="Nome da banca" />
          </Field>
          <Field label="Formato das questões" htmlFor="c-style" hint="Usado para sugerir treinos no mesmo formato">
            <Select id="c-style" value={boardStyle} onChange={(e) => setBoardStyle(e.target.value as BoardStyle | "")}>
              <option value="">Não sei / outro</option>
              {(Object.keys(BOARD_STYLE_SHORT) as BoardStyle[]).map((b) => (
                <option key={b} value={b}>
                  {BOARD_STYLE_SHORT[b]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Data da prova" htmlFor="c-date" error={errors.examDate} hint="Deixe em branco se ainda não divulgada">
            <Input id="c-date" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} aria-invalid={!!errors.examDate} />
          </Field>
          <Field label="Salário (R$)" htmlFor="c-salary" error={errors.salary}>
            <Input id="c-salary" type="number" inputMode="decimal" min={0} value={salary} onChange={(e) => setSalary(e.target.value)} aria-invalid={!!errors.salary} placeholder="Ex.: 8500" />
          </Field>
          <Field label="Escolaridade" htmlFor="c-edu">
            <Select id="c-edu" value={education} onChange={(e) => setEducation(e.target.value as Education)}>
              {(Object.keys(EDUCATION_LABEL) as Education[]).map((k) => (
                <option key={k} value={k}>
                  {EDUCATION_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status" htmlFor="c-status">
            <Select id="c-status" value={status} onChange={(e) => setStatus(e.target.value as ContestStatus)}>
              {CONTEST_STATUS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <p className="text-[13px] font-medium">Disciplinas do edital</p>
          <p className="mb-2 text-[12px] text-ink-3">Marque as disciplinas, ajuste o peso (nº de questões) e os assuntos cobrados.</p>
          {errors.subjects && <p className="mb-2 text-[12px] text-danger">{errors.subjects}</p>}
          <ul className="divide-y divide-line rounded-[12px] border border-line">
            {SUBJECTS.map((s) => {
              const sel = subjects.find((x) => x.subjectId === s.id);
              return (
                <li key={s.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium">
                      <input type="checkbox" checked={!!sel} onChange={() => toggleSubject(s.id)} className="size-4 accent-[#17172A]" />
                      {s.name}
                    </label>
                    {sel && (
                      <label className="flex items-center gap-2 text-[12px] text-ink-3">
                        Peso
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          value={sel.weight}
                          onChange={(e) => setSubjects((list) => list.map((x) => (x.subjectId === s.id ? { ...x, weight: Math.max(1, Math.min(100, Number(e.target.value) || 1)) } : x)))}
                          className="h-8 w-16 px-2 text-center"
                          aria-label={`Peso de ${s.name}`}
                        />
                      </label>
                    )}
                  </div>
                  {sel && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 pl-6">
                      {s.topics.map((t) => {
                        const on = sel.topicIds.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              setSubjects((list) =>
                                list.map((x) => (x.subjectId === s.id ? { ...x, topicIds: on ? x.topicIds.filter((id) => id !== t.id) : [...x.topicIds, t.id] } : x)),
                              )
                            }
                            className={cn("rounded-full border px-2.5 py-1 text-[12px] transition", on ? "border-mauve bg-lilac-soft text-ink" : "border-line text-ink-3 hover:border-lilac")}
                          >
                            {t.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <Field label="Observações" htmlFor="c-notes">
          <Textarea id="c-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Vagas, link do edital, etapas…" />
        </Field>
      </form>
    </Dialog>
  );
}
