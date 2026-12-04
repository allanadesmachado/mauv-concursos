"use client";

import { useEffect } from "react";
import { create } from "zustand";

/** Recursos do servidor (IA) que a interface só descobre perguntando à rota /api/status. */
interface ServerStatus {
  loaded: boolean;
  ai: boolean;
  model: string | null;
}

const useStatusStore = create<ServerStatus>(() => ({ loaded: false, ai: false, model: null }));
let requested = false;

export function useServerStatus(): ServerStatus {
  useEffect(() => {
    if (requested) return;
    requested = true;
    fetch("/api/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => useStatusStore.setState({ loaded: true, ai: Boolean(d?.ai), model: d?.model ?? null }))
      .catch(() => useStatusStore.setState({ loaded: true }));
  }, []);
  return useStatusStore();
}
