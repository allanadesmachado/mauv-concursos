"use client";

import { useRef, useState } from "react";
import { FileJson, Trash2 } from "lucide-react";
import { usePackStore } from "@/services/questions/packs";
import { useAppStore } from "@/store/app-store";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "@/components/ui/primitives";

/** Importação de pacotes de questões entregues por fornecedores licenciados. */
export function QuestionPacks() {
  const packs = usePackStore((s) => s.packs);
  const importFile = usePackStore((s) => s.importFile);
  const remove = usePackStore((s) => s.remove);
  const notify = useAppStore((s) => s.notify);
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  async function onFile(file: File) {
    setErrors([]);
    if (file.size > 15 * 1024 * 1024) {
      setErrors(["O arquivo passa de 15 MB."]);
      return;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      setErrors(["O arquivo não é um JSON válido."]);
      return;
    }
    const res = importFile(raw);
    if (!res.ok) setErrors(res.errors);
    else notify({ tone: "success", title: "Pacote importado", description: `${res.pack.questions.length} questões de ${res.pack.provider}` });
  }

  return (
    <div className="border-t border-line">
      <PanelHeader
        title="Questões licenciadas"
        description="Importe o arquivo de questões entregue por um fornecedor com quem você tem licença. Cada questão mostra o fornecedor e a licença."
      />
      <div className="px-5 pb-4">
        {packs.length > 0 && (
          <ul className="mb-3 divide-y divide-line rounded-[12px] border border-line">
            {packs.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium">{p.title}</p>
                  <p className="text-[12px] text-ink-3">
                    {p.questions.length} questões · {p.provider} · {p.license}
                    {p.validUntil ? ` · válido até ${p.validUntil.split("-").reverse().join("/")}` : ""}
                  </p>
                </div>
                <Button size="sm" variant="ghost" aria-label={`Remover ${p.title}`} onClick={() => remove(p.id)}>
                  <Trash2 size={14} />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          id="pack-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
            e.target.value = "";
          }}
        />
        <Button size="sm" variant="secondary" icon={<FileJson size={14} />} onClick={() => input.current?.click()}>
          Importar pacote (.json)
        </Button>
        {errors.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-[12.5px] text-danger">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[11.5px] text-ink-3">Formato descrito em docs/pacote-de-questoes.md. Não importe questões copiadas de provas sem autorização.</p>
      </div>
    </div>
  );
}
