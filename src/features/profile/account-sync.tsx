"use client";

import { Cloud, CloudOff, RefreshCw } from "lucide-react";
import { useSyncStore, signOut, syncNow } from "@/services/sync";
import { isSupabaseConfigured } from "@/services/supabase/config";
import { formatShortDate } from "@/lib/date";
import { Button, LinkButton } from "@/components/ui/button";

const STATUS_LABEL = {
  desligado: "Login não configurado",
  deslogado: "Não conectado",
  sincronizando: "Sincronizando…",
  sincronizado: "Sincronizado",
  erro: "Erro ao sincronizar",
} as const;

/** Conta e sincronização: entrar, sair e forçar envio. */
export function AccountSync({ isDemo }: { isDemo: boolean }) {
  const { status, user, lastSyncedAt, error } = useSyncStore();
  if (!isSupabaseConfigured()) return null;

  return (
    <div className="border-b border-line px-5 py-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-mauve">{user ? <Cloud size={18} /> : <CloudOff size={18} />}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-medium text-ink">{user ? user.email : "Sua conta"}</p>
          <p className="mt-0.5 text-[12.5px] text-ink-3">
            {STATUS_LABEL[status]}
            {lastSyncedAt && status === "sincronizado" ? ` · ${formatShortDate(lastSyncedAt.slice(0, 10))}` : ""}
          </p>
          {error && <p className="mt-1 text-[12.5px] text-danger">{error}</p>}
          {user && isDemo && <p className="mt-1 text-[12.5px] text-ink-3">Dados de demonstração não são enviados para a conta.</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {user ? (
          <>
            <Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={() => void syncNow()} disabled={status === "sincronizando"}>
              Sincronizar agora
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void signOut()}>
              Sair da conta
            </Button>
          </>
        ) : (
          <LinkButton href="/entrar" size="sm">
            Entrar com e-mail
          </LinkButton>
        )}
      </div>
      {user && <p className="mt-2 text-[11.5px] text-ink-3">Ao sair, os dados continuam neste navegador. Use “Apagar todos os dados” abaixo em computadores compartilhados.</p>}
    </div>
  );
}
