"use client";

import { create } from "zustand";
import type { User } from "@supabase/supabase-js";
import type { StudyState } from "@/domain/types";
import type { QuestionPack } from "@/domain/questions/pack";
import { STATE_VERSION } from "@/data/demo/seed";
import { useAppStore } from "@/store/app-store";
import { usePackStore } from "@/services/questions/packs";
import { getSupabase } from "@/services/supabase/client";

/**
 * SINCRONIZAÇÃO ENTRE DISPOSITIVOS (Supabase)
 * - O app continua salvando tudo no navegador, como antes.
 * - Com login, cada mudança também é enviada para a conta (tabela user_state).
 * - Ao entrar num dispositivo, vale a versão mais recente: a da conta ou a deste navegador.
 * - Dados de demonstração e estados vazios nunca são enviados, para não apagar a conta.
 */

export type SyncStatus = "desligado" | "deslogado" | "sincronizando" | "sincronizado" | "erro";

interface SyncStore {
  status: SyncStatus;
  user: { id: string; email: string } | null;
  lastSyncedAt: string | null;
  error: string | null;
  /** true depois que a primeira leitura da conta terminou (ou não havia login). */
  ready: boolean;
}

export const useSyncStore = create<SyncStore>(() => ({
  status: "desligado",
  user: null,
  lastSyncedAt: null,
  error: null,
  ready: false,
}));

const UPDATED_KEY = "mauv:state:updatedAt";
const PUSH_DELAY_MS = 1500;

let started = false;
let applyingRemote = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;

function localUpdatedAt(): string {
  return window.localStorage.getItem(UPDATED_KEY) ?? "1970-01-01T00:00:00.000Z";
}

function markLocalChange() {
  if (applyingRemote) return;
  window.localStorage.setItem(UPDATED_KEY, new Date().toISOString());
  schedulePush();
}

function shouldUpload(state: StudyState) {
  return state.onboarded && !state.isDemo;
}

function schedulePush() {
  const user = useSyncStore.getState().user;
  if (!user) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void push(), PUSH_DELAY_MS);
}

async function push(): Promise<void> {
  const supabase = getSupabase();
  const user = useSyncStore.getState().user;
  const state = useAppStore.getState().state;
  if (!supabase || !user || !shouldUpload(state)) return;
  useSyncStore.setState({ status: "sincronizando" });
  const updatedAt = localUpdatedAt();
  const { error } = await supabase.from("user_state").upsert({
    user_id: user.id,
    state,
    state_version: STATE_VERSION,
    question_packs: usePackStore.getState().packs,
    updated_at: updatedAt,
  });
  if (error) {
    console.error("Falha ao sincronizar", error);
    useSyncStore.setState({ status: "erro", error: "Não foi possível salvar na sua conta. Seus dados continuam neste navegador." });
  } else {
    useSyncStore.setState({ status: "sincronizado", error: null, lastSyncedAt: new Date().toISOString() });
  }
}

async function pull(user: User): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  useSyncStore.setState({ status: "sincronizando", user: { id: user.id, email: user.email ?? "" } });
  const { data, error } = await supabase
    .from("user_state")
    .select("state, state_version, question_packs, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Falha ao ler a conta", error);
    useSyncStore.setState({ status: "erro", error: "Não foi possível ler os dados da sua conta.", ready: true });
    return;
  }

  const local = useAppStore.getState().state;
  const remoteIsNewer = data && new Date(data.updated_at).getTime() > new Date(localUpdatedAt()).getTime();
  if (data && data.state_version === STATE_VERSION && (!shouldUpload(local) || remoteIsNewer)) {
    applyingRemote = true;
    try {
      useAppStore.getState().replaceState(data.state as StudyState);
      usePackStore.getState().replaceAll((data.question_packs ?? []) as QuestionPack[]);
      window.localStorage.setItem(UPDATED_KEY, data.updated_at);
    } finally {
      applyingRemote = false;
    }
    useSyncStore.setState({ status: "sincronizado", error: null, lastSyncedAt: new Date().toISOString(), ready: true });
  } else {
    useSyncStore.setState({ ready: true });
    if (shouldUpload(local)) await push();
    else useSyncStore.setState({ status: "sincronizado" });
  }
}

/** Liga a sincronização. Chamado uma vez quando o app abre no navegador. */
export function startSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;

  useAppStore.subscribe((s, prev) => {
    if (s.state !== prev.state) markLocalChange();
  });
  usePackStore.subscribe((s, prev) => {
    if (s.packs !== prev.packs) markLocalChange();
  });

  const supabase = getSupabase();
  if (!supabase) {
    useSyncStore.setState({ status: "desligado", ready: true });
    return;
  }
  useSyncStore.setState({ status: "deslogado" });

  supabase.auth.onAuthStateChange((event, session) => {
    // O callback não deve aguardar outras chamadas do Supabase; agenda a leitura para depois.
    if (event === "SIGNED_OUT") {
      useSyncStore.setState({ status: "deslogado", user: null, ready: true });
    } else if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session?.user) {
      const current = useSyncStore.getState().user;
      if (current?.id !== session.user.id) setTimeout(() => void pull(session.user), 0);
    } else if (event === "INITIAL_SESSION" && !session) {
      useSyncStore.setState({ ready: true });
    }
  });
}

export async function syncNow(): Promise<void> {
  await push();
}

export async function signInWithEmail(email: string): Promise<{ error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { error: "O login ainda não foi configurado neste site." };
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}/entrar` },
  });
  if (error) return { error: error.status === 429 ? "Muitas tentativas. Aguarde alguns minutos." : "Não foi possível enviar o link. Confira o e-mail." };
  return {};
}

export async function signOut(): Promise<void> {
  if (pushTimer) {
    clearTimeout(pushTimer);
    await push();
  }
  await getSupabase()?.auth.signOut();
}
