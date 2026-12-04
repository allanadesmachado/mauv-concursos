"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { buildAISummary } from "@/domain/intelligence/ai-summary";
import { toDateKey } from "@/lib/date";
import { authHeader } from "@/services/supabase/client";
import { useServerStatus } from "@/services/server-status";
import { Button } from "@/components/ui/button";
import { Badge, Panel, PanelHeader } from "@/components/ui/primitives";

/**
 * Análise escrita por IA. Roda no servidor (a chave nunca vem ao navegador) e recebe
 * apenas números de desempenho, sem nome ou e-mail da pessoa.
 */
export function AIAnalysis() {
  const status = useServerStatus();
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  if (!status.loaded || !status.ai) return null;

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const summary = buildAISummary(useAppStore.getState().state, toDateKey(new Date()));
      const res = await fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeader()) },
        body: JSON.stringify({ summary }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Não foi possível gerar a análise.");
      setText(data.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível gerar a análise.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Panel>
      <PanelHeader
        title="Análise da semana com IA"
        description="Um texto curto que junta seus números e as recomendações abaixo num plano para os próximos 7 dias."
        action={<Badge tone="info">IA</Badge>}
      />
      <div className="px-5 pb-5">
        {text ? (
          <div className="space-y-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{text}</div>
        ) : (
          <p className="text-[13px] text-ink-3">Enviamos só seus números de desempenho (sem nome nem e-mail).</p>
        )}
        {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button size="sm" icon={<Sparkles size={15} />} onClick={generate} disabled={loading}>
            {loading ? "Gerando…" : text ? "Gerar de novo" : "Gerar análise"}
          </Button>
          <span className="text-[11.5px] text-ink-3">Texto gerado por IA. Pode conter erros; confira antes de seguir.</span>
        </div>
      </div>
    </Panel>
  );
}
