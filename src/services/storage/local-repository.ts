import type { StudyState } from "@/domain/types";
import { STATE_VERSION } from "@/data/demo/seed";
import type { StateRepository } from "./repository";

const KEY = "mauv:state";

/** Persistência no navegador (localStorage). Os dados não saem do dispositivo. */
export const localRepository: StateRepository = {
  kind: "local",
  load() {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StudyState;
      if (parsed.version !== STATE_VERSION) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  save(state) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      console.error("Não foi possível salvar os dados localmente", err);
      throw err;
    }
  },
  clear() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(KEY);
  },
};
