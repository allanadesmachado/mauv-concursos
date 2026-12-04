"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, FileUp, Pencil, Plus, Star, Trash2, Trophy } from "lucide-react";
import type { Contest, ContestStatus } from "@/domain/types";
import { useAppStore } from "@/store/app-store";
import { useToday } from "@/store/selectors";
import { CONTEST_STATUS, EDUCATION_LABEL, compareContests, daysUntil, statusLabel } from "@/domain/exams/compare";
import { buildDemoContests } from "@/data/demo/contests";
import { getSubject, getTopic } from "@/data/demo/subjects";
import { formatShortDate } from "@/lib/date";
import { cn, formatCurrency } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Segmented, Select } from "@/components/ui/form";
import { Badge, EmptyState, PageHeader, Panel, PanelHeader, Ring } from "@/components/ui/primitives";
import { ContestForm } from "./contest-form";
import type { EditalDraft } from "@/domain/editais/parse-edital";
import { authHeader } from "@/services/supabase/client";

type Tab = "concursos" | "comparar" | "importar";

export function Contests() {
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get("aba") as Tab) === "comparar" ? "comparar" : "concursos");
  const contests = useAppStore((s) => s.state.contests);
  const saveContest = useAppStore((s) => s.saveContest);
  const notify = useAppStore((s) => s.notify);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contest | undefined>();
  const [prefill, setPrefill] = useState<string | undefined>();
  const [formKey, setFormKey] = useState(0);

  const [draft, setDraft] = useState<Contest | undefined>();

  function openForm(c?: Contest, note?: string, fromPdf?: Contest) {
    setEditing(c);
    setDraft(fromPdf);
    setPrefill(note);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Editais e concursos"
        description="Acompanhe seus concursos, registre os dados do edital e compare conteúdos para estudar uma vez e aproveitar em várias provas."
        action={
          <Button icon={<Plus size={16} />} onClick={() => openForm()}>
            Cadastrar concurso
          </Button>
        }
      />
      <Segmented
        label="Seções de editais"
        value={tab}
        onChange={setTab}
        className="mb-6"
        options={[
          { value: "concursos", label: "Meus concursos", count: contests.length },
          { value: "comparar", label: "Comparar editais" },
          { value: "importar", label: "Importar edital (PDF)" },
        ]}
      />

      {tab === "concursos" && <ContestList onEdit={(c) => openForm(c)} onAdd={() => openForm()} />}
      {tab === "comparar" && <Compare />}
      {tab === "importar" && (
        <ImportPdf
          onManual={(name) => openForm(undefined, `Arquivo de referência: ${name}`)}
          onDraft={(c) => openForm(undefined, undefined, c)}
        />
      )}

      <ContestForm
        key={formKey}
        open={formOpen}
        initial={editing ?? draft}
        prefillNote={prefill}
        onClose={() => setFormOpen(false)}
        onSave={(c) => {
          saveContest(c);
          setFormOpen(false);
          notify({ tone: "success", title: editing ? "Concurso atualizado" : "Concurso cadastrado", description: c.name });
          setTab("concursos");
        }}
      />
    </div>
  );
}

function ContestList({ onEdit, onAdd }: { onEdit: (c: Contest) => void; onAdd: () => void }) {
  const contests = useAppStore((s) => s.state.contests);
  const saveContest = useAppStore((s) => s.saveContest);
  const removeContest = useAppStore((s) => s.removeContest);
  const toggleFav = useAppStore((s) => s.toggleContestFavorite);
  const notify = useAppStore((s) => s.notify);
  const today = useToday();
  const [filter, setFilter] = useState<ContestStatus | "todos" | "favoritos">("todos");
  const [removing, setRemoving] = useState<Contest | null>(null);

  const list = contests.filter((c) => filter === "todos" || (filter === "favoritos" ? c.favorite : c.status === filter));
  const statusCounts = CONTEST_STATUS.map((s) => ({ ...s, n: contests.filter((c) => c.status === s.id).length })).filter((s) => s.n > 0);

  if (contests.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={<Trophy size={18} />}
          title="Nenhum concurso cadastrado"
          description="Cadastre o concurso que você está estudando ou adicione exemplos fictícios para conhecer a plataforma."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={onAdd}>Cadastrar concurso</Button>
              <Button
                variant="secondary"
                onClick={() => {
                  buildDemoContests().forEach(saveContest);
                  notify({ tone: "info", title: "Exemplos adicionados", description: "Três concursos fictícios, identificados como demonstração." });
                }}
              >
                Adicionar exemplos fictícios
              </Button>
            </div>
          }
        />
      </Panel>
    );
  }

  return (
    <>
      <div className="scrollbar-none mb-4 flex gap-2 overflow-x-auto">
        {[{ id: "todos", label: "Todos", n: contests.length }, { id: "favoritos", label: "Favoritos", n: contests.filter((c) => c.favorite).length }, ...statusCounts.map((s) => ({ id: s.id, label: s.label, n: s.n }))].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id as typeof filter)}
            aria-pressed={filter === f.id}
            className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium", filter === f.id ? "border-navy bg-navy text-white" : "border-line bg-white text-ink-2")}
          >
            {f.label} <span className="tabular opacity-60">{f.n}</span>
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Panel>
          <EmptyState title="Nenhum concurso neste filtro" />
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((c) => {
            const d = daysUntil(c.examDate, today);
            return (
              <article key={c.id} className="flex flex-col rounded-[16px] border border-line bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {c.isDemo && <Badge tone="info">Fictício · demonstração</Badge>}
                      <Badge tone={CONTEST_STATUS.find((s) => s.id === c.status)?.tone === "success" ? "success" : CONTEST_STATUS.find((s) => s.id === c.status)?.tone === "warning" ? "warning" : c.status === "em-preparacao" || c.status === "inscricao-realizada" ? "accent" : "neutral"}>
                        {statusLabel(c.status)}
                      </Badge>
                    </div>
                    <h3 className="mt-2 font-display text-[21px] leading-snug">{c.name}</h3>
                    <p className="text-[13px] text-ink-2">{c.organization}</p>
                  </div>
                  <button type="button" onClick={() => toggleFav(c.id)} aria-pressed={c.favorite} aria-label={c.favorite ? "Remover dos favoritos" : "Favoritar"} className="rounded-md p-1.5 hover:bg-canvas">
                    <Star size={18} className={c.favorite ? "fill-rose text-rose" : "text-ink-3"} />
                  </button>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px] sm:grid-cols-4">
                  <div>
                    <dt className="text-[11.5px] text-ink-3">Prova</dt>
                    <dd className="font-medium tabular">{c.examDate ? formatShortDate(c.examDate) : "A definir"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-ink-3">Faltam</dt>
                    <dd className="font-medium tabular">{d === undefined ? "—" : d < 0 ? "Realizada" : `${d} dias`}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-ink-3">Salário</dt>
                    <dd className="font-medium tabular">{c.salary ? formatCurrency(c.salary) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-ink-3">Escolaridade</dt>
                    <dd className="font-medium">{EDUCATION_LABEL[c.education].replace("Ensino ", "")}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-[12px] text-ink-3">Banca: {c.board}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.subjects.map((s) => (
                    <span key={s.subjectId} className="rounded-full bg-canvas px-2.5 py-1 text-[12px] text-ink-2">
                      {getSubject(s.subjectId).short} <span className="text-ink-3 tabular">· {s.weight}</span>
                    </span>
                  ))}
                </div>
                <div className="min-h-5 flex-1" />
                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <label className="sr-only" htmlFor={`st-${c.id}`}>
                    Status
                  </label>
                  <Select
                    id={`st-${c.id}`}
                    value={c.status}
                    onChange={(e) => saveContest({ ...c, status: e.target.value as ContestStatus })}
                    className="h-8 w-48 text-[12.5px]"
                  >
                    {CONTEST_STATUS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                  <div className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => onEdit(c)}>
                      Editar
                    </Button>
                    <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => setRemoving(c)}>
                      Remover
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remover concurso?"
        description={`“${removing?.name}” deixará de ser considerado no planejamento e nas recomendações. Seu histórico de estudos não é afetado.`}
        confirmLabel="Remover"
        tone="danger"
        onConfirm={() => removing && removeContest(removing.id)}
      />
    </>
  );
}

function Compare() {
  const contests = useAppStore((s) => s.state.contests);
  const [a, setA] = useState(contests[0]?.id ?? "");
  const [b, setB] = useState(contests[1]?.id ?? "");
  if (contests.length < 2) {
    return (
      <Panel>
        <EmptyState title="Cadastre ao menos dois concursos" description="A comparação mostra disciplinas e assuntos em comum e exclusivos de cada edital." />
      </Panel>
    );
  }
  const ca = contests.find((c) => c.id === a);
  const cb = contests.find((c) => c.id === b);
  const cmp = ca && cb && ca.id !== cb.id ? compareContests(ca, cb) : null;

  return (
    <div className="space-y-6">
      <Panel className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Concurso A" htmlFor="cmp-a">
          <Select id="cmp-a" value={a} onChange={(e) => setA(e.target.value)}>
            {contests.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.organization}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Concurso B" htmlFor="cmp-b">
          <Select id="cmp-b" value={b} onChange={(e) => setB(e.target.value)}>
            {contests.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.organization}
              </option>
            ))}
          </Select>
        </Field>
      </Panel>
      {!cmp ? (
        <Panel>
          <EmptyState title="Escolha dois concursos diferentes" />
        </Panel>
      ) : (
        <>
          <section className="grid gap-5 rounded-[20px] bg-navy p-6 text-white sm:grid-cols-[auto_1fr] sm:items-center">
            <Ring value={cmp.overlap} size={110} stroke={8} track="rgba(255,255,255,.12)" label="Conteúdo em comum">
              <span className="font-display text-[26px] tabular">{Math.round(cmp.overlap * 100)}%</span>
            </Ring>
            <div>
              <h2 className="font-display text-[24px] leading-tight">
                {Math.round(cmp.overlap * 100)}% dos assuntos servem para os dois concursos
              </h2>
              <p className="mt-1 text-[13.5px] text-white/60">
                {cmp.sharedSubjects.length} disciplina(s) em comum, {cmp.onlyA.length} exclusiva(s) de A e {cmp.onlyB.length} exclusiva(s) de B. Priorize os assuntos compartilhados para render em dobro.
              </p>
            </div>
          </section>
          <div className="grid gap-6 lg:grid-cols-3">
            <Panel className="lg:col-span-2">
              <PanelHeader title="Disciplinas compartilhadas" description="Assuntos em comum e exclusivos dentro de cada disciplina" />
              <ul className="divide-y divide-line">
                {cmp.sharedSubjects.map((s) => (
                  <li key={s.subjectId} className="px-5 py-4">
                    <p className="text-[14px] font-semibold">{getSubject(s.subjectId).name}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {s.sharedTopics.map((t) => (
                        <span key={t} className="rounded-full bg-rose-soft px-2.5 py-1 text-[12px] text-[#8a3f7c]">
                          {getTopic(t).name}
                        </span>
                      ))}
                      {s.onlyA.map((t) => (
                        <span key={t} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-ink-2">
                          A: {getTopic(t).name}
                        </span>
                      ))}
                      {s.onlyB.map((t) => (
                        <span key={t} className="rounded-full border border-dashed border-line px-2.5 py-1 text-[12px] text-ink-2">
                          B: {getTopic(t).name}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="flex flex-wrap gap-4 border-t border-line px-5 py-3 text-[11.5px] text-ink-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-rose-soft" /> Em comum
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full border border-line" /> Só em A
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full border border-dashed border-ink-3" /> Só em B
                </span>
              </p>
            </Panel>
            <div className="space-y-6">
              <Panel>
                <PanelHeader title="Exclusivas de A" description={ca!.name} />
                <ExclusiveList ids={cmp.onlyA} />
              </Panel>
              <Panel>
                <PanelHeader title="Exclusivas de B" description={cb!.name} />
                <ExclusiveList ids={cmp.onlyB} />
              </Panel>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ExclusiveList({ ids }: { ids: string[] }) {
  return ids.length === 0 ? (
    <p className="px-5 pb-5 text-[13px] text-ink-3">Nenhuma disciplina exclusiva.</p>
  ) : (
    <ul className="space-y-1.5 px-5 pb-5">
      {ids.map((id) => (
        <li key={id} className="text-[13.5px]">
          {getSubject(id).name}
        </li>
      ))}
    </ul>
  );
}

interface ExtractResponse {
  draft: EditalDraft;
  method: "regras" | "ia";
  pages: number;
  warnings: string[];
}

function draftToContest(d: EditalDraft, fileName: string, method: ExtractResponse["method"]): Contest {
  const notes = [
    `Lido automaticamente de "${fileName}" (${method === "ia" ? "com IA" : "por regras"}). Confira os dados no edital oficial.`,
    d.otherSubjects.length ? `Outras disciplinas do edital (fora do catálogo): ${d.otherSubjects.join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return {
    id: "",
    name: d.name ?? "",
    organization: d.organization ?? "",
    board: d.board ?? "",
    boardStyle: d.boardStyle,
    examDate: d.examDate,
    salary: d.salary,
    education: d.education ?? "medio",
    status: "acompanhamento",
    favorite: true,
    subjects: d.subjects,
    notes,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
}

function ImportPdf({ onManual, onDraft }: { onManual: (fileName: string) => void; onDraft: (c: Contest) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExtractResponse | null>(null);

  async function read() {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const body = new FormData();
      body.append("arquivo", file);
      const res = await fetch("/api/editais/extrair", { method: "POST", body, headers: await authHeader() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Não foi possível ler o edital.");
      setResult(data as ExtractResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível ler o edital.");
    } finally {
      setLoading(false);
    }
  }

  const d = result?.draft;
  const found = d
    ? ([
        ["Cargo", d.name],
        ["Órgão", d.organization],
        ["Banca", d.board],
        ["Data da prova", d.examDate ? formatShortDate(d.examDate) : undefined],
        ["Remuneração", d.salary ? formatCurrency(d.salary) : undefined],
        ["Escolaridade", d.education ? EDUCATION_LABEL[d.education] : undefined],
        ["Disciplinas", d.subjects.length ? d.subjects.map((s) => getSubject(s.subjectId).name).join(", ") : undefined],
      ] as const)
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Panel className="p-5">
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          className="sr-only"
          id="pdf-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setResult(null);
            if (!f) return;
            if (f.type !== "application/pdf") {
              setError("Selecione um arquivo PDF.");
              setFile(null);
              return;
            }
            if (f.size > 20 * 1024 * 1024) {
              setError("O PDF passa de 20 MB.");
              setFile(null);
              return;
            }
            setError("");
            setFile(f);
          }}
        />
        <label
          htmlFor="pdf-input"
          className="flex cursor-pointer flex-col items-center rounded-[14px] border-2 border-dashed border-lilac px-6 py-12 text-center transition hover:bg-lilac-soft/40"
        >
          <FileUp size={28} className="text-mauve" />
          <p className="mt-3 text-[15px] font-medium">{file ? file.name : "Selecione o PDF do edital"}</p>
          <p className="mt-1 text-[12.5px] text-ink-3">
            {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "Até 20 MB. O arquivo é lido e descartado, sem ficar guardado no servidor."}
          </p>
        </label>
        {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
        {file && !result && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={read} disabled={loading}>
              {loading ? "Lendo o edital…" : "Ler edital"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onManual(file.name)}>
              Cadastrar manualmente
            </Button>
          </div>
        )}
        {result && d && file && (
          <div className="mt-4 animate-rise rounded-[12px] bg-lilac-soft/50 p-4 text-[13.5px] leading-relaxed">
            <p className="font-semibold">
              Encontramos isto em {result.pages} página(s) {result.method === "ia" ? "(leitura com IA)" : "(leitura por regras)"}
            </p>
            <dl className="mt-2 grid gap-1">
              {found.map(([label, value]) => (
                <div key={label} className="flex gap-2">
                  <dt className="w-28 shrink-0 text-ink-3">{label}</dt>
                  <dd className={cn(!value && "text-ink-3")}>{value ?? "não encontrado"}</dd>
                </div>
              ))}
            </dl>
            {d.otherSubjects.length > 0 && (
              <p className="mt-2 text-[12.5px] text-ink-3">Fora do catálogo da MAUV: {d.otherSubjects.join(", ")}.</p>
            )}
            {result.warnings.map((w) => (
              <p key={w} className="mt-2 text-[12.5px] text-warning">
                {w}
              </p>
            ))}
            <p className="mt-2 text-[12.5px] text-ink-3">A leitura automática pode errar. Você revisa tudo antes de salvar.</p>
            <Button className="mt-3" size="sm" onClick={() => onDraft(draftToContest(d, file.name, result.method))}>
              Revisar e cadastrar
            </Button>
          </div>
        )}
      </Panel>
      <Panel className="p-5">
        <p className="text-[14px] font-semibold">Como funciona</p>
        <ol className="mt-3 space-y-3 text-[13px] text-ink-2">
          {[
            "Você envia o PDF do edital oficial.",
            "A MAUV identifica cargo, órgão, banca, data da prova, remuneração e o conteúdo programático.",
            "Você revisa e corrige as informações antes de salvar.",
            "Disciplinas e assuntos passam a alimentar o planejamento e a comparação entre editais.",
          ].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="font-display text-[15px] text-mauve tabular">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-center gap-2 text-[12px] text-ink-3">
          <CalendarDays size={13} /> PDFs escaneados (só imagem) ainda não são lidos.
        </p>
      </Panel>
    </div>
  );
}
