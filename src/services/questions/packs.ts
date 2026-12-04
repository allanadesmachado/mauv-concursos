"use client";

import { create } from "zustand";
import { setLicensedQuestions } from "@/data/demo/questions";
import { parsePack, type PackResult, type QuestionPack } from "@/domain/questions/pack";

/**
 * Pacotes de questões licenciadas importados pela pessoa.
 * Ficam salvos neste navegador e, com login ativo, também na conta (veja services/sync).
 */

const KEY = "mauv:question-packs";

function load(): QuestionPack[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as QuestionPack[]) : [];
  } catch {
    return [];
  }
}

function apply(packs: QuestionPack[]) {
  setLicensedQuestions(packs.flatMap((p) => p.questions));
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(packs));
  } catch (err) {
    console.error("Não foi possível salvar os pacotes de questões", err);
  }
}

interface PackStore {
  packs: QuestionPack[];
  importFile(raw: unknown): PackResult;
  remove(id: string): void;
  replaceAll(packs: QuestionPack[]): void;
}

const initial = load();
setLicensedQuestions(initial.flatMap((p) => p.questions));

export const usePackStore = create<PackStore>((set, get) => ({
  packs: initial,
  importFile(raw) {
    const res = parsePack(raw, new Date().toISOString());
    if (!res.ok) return res;
    const packs = [...get().packs.filter((p) => p.id !== res.pack.id), res.pack];
    apply(packs);
    set({ packs });
    return res;
  },
  remove(id) {
    const packs = get().packs.filter((p) => p.id !== id);
    apply(packs);
    set({ packs });
  },
  replaceAll(packs) {
    apply(packs);
    set({ packs });
  },
}));
