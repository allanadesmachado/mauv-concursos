"use client";

import { create } from "zustand";
import type {
  CardGrade,
  Contest,
  ExamAttempt,
  ISODate,
  PlanSettings,
  StudyState,
  UserProfile,
} from "@/domain/types";
import * as engine from "@/domain/engine";
import type { Outcome } from "@/domain/engine";
import type { ReplanPreview } from "@/domain/planning/planner";
import { buildDemoState, emptyState, DEFAULT_NOTIFICATIONS } from "@/data/demo/seed";
import { localRepository } from "@/services/storage/local-repository";
import type { StateRepository } from "@/services/storage/repository";
import { toDateKey } from "@/lib/date";
import { uid } from "@/lib/id";
import { XP_RULES } from "@/domain/gamification/xp";
import { achievementById } from "@/domain/gamification/achievements";

/**
 * STORE DA APLICAÇÃO
 * Ponte entre a interface e o motor de regras. Toda alteração:
 *  1. copia o estado; 2. aplica uma função do motor; 3. salva no repositório;
 *  4. transforma o resultado (XP, conquistas, nível) em notificações visuais.
 */

export type ToastTone = "xp" | "success" | "error" | "info" | "level" | "achievement";

export interface Toast {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

export interface OnboardingInput {
  name: string;
  email: string;
  goal: UserProfile["goal"];
  areas: UserProfile["areas"];
  contests: Contest[];
  plan: PlanSettings;
  diagnostic: { questionId: string; selectedId: string }[];
}

interface AppStore {
  state: StudyState;
  hydrated: boolean;
  saveError: boolean;
  toasts: Toast[];
  repository: StateRepository;

  init(): void;
  today(): ISODate;

  // sessão
  startDemo(): void;
  resetAll(): void;
  /** Troca todo o estado (usado ao trazer os dados da conta na sincronização). */
  replaceState(state: StudyState): void;
  completeOnboarding(input: OnboardingInput): void;

  // estudo
  answerQuestion(questionId: string, selectedId: string): { correct: boolean; outcome: Outcome };
  finishExam(exam: Omit<ExamAttempt, "correct" | "id">): { exam: ExamAttempt; outcome: Outcome };
  reviewCard(cardId: string, grade: CardGrade): void;
  logStudy(input: { subjectId: string; topicId?: string; minutes: number; sessionId?: string }): void;
  markRead(topicId: string): void;

  // planejamento
  savePlan(settings: PlanSettings): void;
  completeSession(id: string): void;
  undoSession(id: string): void;
  moveSession(id: string, toDate: ISODate): void;
  applyReplan(preview: ReplanPreview): void;

  // missões e temporadas
  startMission(id: string): void;
  claimMission(id: string): void;
  toggleSeason(id: string): void;

  // concursos
  saveContest(contest: Contest): void;
  removeContest(id: string): void;
  toggleContestFavorite(id: string): void;

  // perfil e favoritos
  updateProfile(patch: Partial<UserProfile>): void;
  toggleFavorite(kind: "questions" | "cards" | "topics", id: string): void;

  // notificações
  notify(t: Omit<Toast, "id">): void;
  dismissToast(id: string): void;
}

function outcomeToasts(o: Outcome): Omit<Toast, "id">[] {
  const out: Omit<Toast, "id">[] = [];
  const total = o.xp.filter((e) => e.rule !== "conquista-desbloqueada").reduce((s, e) => s + e.amount, 0);
  if (total > 0) {
    const main = o.xp.find((e) => e.rule !== "conquista-desbloqueada");
    out.push({ tone: "xp", title: `+${total} XP`, description: main ? (o.xp.length > 1 ? `${main.label} e bônus` : main.label) : undefined });
  }
  for (const id of o.unlocked) {
    const a = achievementById(id);
    if (a) out.push({ tone: "achievement", title: `Conquista desbloqueada: ${a.name}`, description: `+${XP_RULES["conquista-desbloqueada"].base} XP` });
  }
  if (o.levelUp) out.push({ tone: "level", title: `Novo nível: ${o.levelUp.name}`, description: o.levelUp.tagline });
  return out;
}

export const useAppStore = create<AppStore>((set, get) => {
  const persist = (state: StudyState) => {
    try {
      get().repository.save(state);
      if (get().saveError) set({ saveError: false });
    } catch {
      set({ saveError: true });
    }
  };

  /** Aplica uma mutação sobre uma cópia do estado e salva. */
  function mutate<T>(fn: (draft: StudyState, at: string, today: ISODate) => T): T {
    const draft = structuredClone(get().state);
    const now = new Date();
    const at = now.toISOString();
    const today = toDateKey(now);
    const result = fn(draft, at, today);
    if (draft.onboarded) engine.ensureMissions(draft, today);
    set({ state: draft });
    persist(draft);
    return result;
  }

  function report(o: Outcome | null | undefined) {
    if (!o) return;
    for (const t of outcomeToasts(o)) get().notify(t);
  }

  // No navegador, o estado salvo é carregado na criação da store (sem esperar um efeito).
  const isBrowser = typeof window !== "undefined";
  const initial = (isBrowser && localRepository.load()) || emptyState();
  if (isBrowser && initial.onboarded) engine.ensureMissions(initial, toDateKey(new Date()));

  return {
    state: initial,
    hydrated: isBrowser,
    saveError: false,
    toasts: [],
    repository: localRepository,

    init() {
      if (get().hydrated) return;
      const loaded = get().repository.load();
      const state = loaded ?? emptyState();
      if (state.onboarded) engine.ensureMissions(state, toDateKey(new Date()));
      set({ state, hydrated: true });
    },

    today: () => toDateKey(new Date()),

    startDemo() {
      const state = buildDemoState(new Date());
      set({ state });
      persist(state);
      get().notify({ tone: "info", title: "Modo demonstração ativado", description: "Você está explorando com dados fictícios da Ana Beatriz." });
    },

    replaceState(next) {
      const state = structuredClone(next);
      if (state.onboarded) engine.ensureMissions(state, toDateKey(new Date()));
      set({ state, hydrated: true });
      persist(state);
    },

    resetAll() {
      get().repository.clear();
      set({ state: emptyState(), toasts: [] });
    },

    completeOnboarding(input) {
      mutate((d, at, today) => {
        const fresh = emptyState();
        Object.assign(d, fresh);
        d.user = {
          name: input.name.trim(),
          email: input.email.trim(),
          avatarColor: "#A982A8",
          goal: input.goal,
          areas: input.areas,
          createdAt: at,
          notifications: { ...DEFAULT_NOTIFICATIONS },
        };
        d.contests = input.contests;
        d.onboarded = true;
        // O diagnóstico inicial alimenta o domínio (sem XP de questão: é uma avaliação).
        if (input.diagnostic.length) {
          engine.finishExam(d, {
            kind: "diagnostico",
            templateId: "diagnostico",
            title: "Diagnóstico inicial",
            questionIds: input.diagnostic.map((a) => a.questionId),
            answers: Object.fromEntries(input.diagnostic.map((a) => [a.questionId, a.selectedId])),
            flagged: [],
            startedAt: at,
            finishedAt: at,
            timeUsedSec: 0,
          });
        }
        engine.buildPlan(d, input.plan, today);
      });
      get().notify({ tone: "success", title: "Seu plano está pronto", description: "Criamos seu primeiro cronograma e as missões de hoje." });
    },

    answerQuestion(questionId, selectedId) {
      const res = mutate((d, at) => engine.answerQuestion(d, questionId, selectedId, at));
      report(res.outcome);
      return { correct: res.attempt.correct, outcome: res.outcome };
    },

    finishExam(exam) {
      const res = mutate((d) => engine.finishExam(d, exam));
      report(res.outcome);
      return res;
    },

    reviewCard(cardId, grade) {
      report(mutate((d, at) => engine.reviewCard(d, cardId, grade, at)));
    },

    logStudy(input) {
      report(mutate((d, at) => engine.logStudy(d, { ...input, at })));
    },

    markRead(topicId) {
      mutate((d, at) => {
        d.readingHistory = [{ topicId, at }, ...d.readingHistory.filter((h) => h.topicId !== topicId)].slice(0, 30);
      });
    },

    savePlan(settings) {
      mutate((d, _at, today) => engine.buildPlan(d, settings, today));
      get().notify({ tone: "success", title: "Cronograma atualizado", description: "As próximas duas semanas foram reorganizadas." });
    },

    completeSession(id) {
      report(mutate((d, at) => engine.completeSession(d, id, at)));
    },

    undoSession(id) {
      mutate((d) => engine.undoSession(d, id));
      get().notify({ tone: "info", title: "Sessão reaberta", description: "O XP da sessão foi estornado." });
    },

    moveSession(id, toDate) {
      mutate((d) => {
        const s = d.sessions.find((x) => x.id === id);
        if (!s || s.status === "concluida") return;
        s.date = toDate;
        s.status = "planejada";
        s.order = d.sessions.filter((x) => x.date === toDate && x.id !== id).length;
      });
    },

    applyReplan(preview) {
      mutate((d) => engine.replan(d, preview));
      get().notify({
        tone: "success",
        title: "Cronograma reorganizado",
        description: `${preview.moves.length} sessão(ões) redistribuída(s)${preview.unplaced.length ? `, ${preview.unplaced.length} sem espaço` : ""}.`,
      });
    },

    startMission(id) {
      mutate((d, at) => engine.startMission(d, id, at));
    },

    claimMission(id) {
      report(mutate((d, at) => engine.claimMission(d, id, at)));
    },

    toggleSeason(id) {
      mutate((d) => {
        d.joinedSeasons = d.joinedSeasons.includes(id) ? d.joinedSeasons.filter((s) => s !== id) : [...d.joinedSeasons, id];
      });
    },

    saveContest(contest) {
      mutate((d) => {
        const i = d.contests.findIndex((c) => c.id === contest.id);
        if (i >= 0) d.contests[i] = contest;
        else d.contests.push(contest);
      });
    },

    removeContest(id) {
      mutate((d) => {
        d.contests = d.contests.filter((c) => c.id !== id);
        if (d.plan) d.plan.contestIds = d.plan.contestIds.filter((c) => c !== id);
      });
    },

    toggleContestFavorite(id) {
      mutate((d) => {
        const c = d.contests.find((x) => x.id === id);
        if (c) c.favorite = !c.favorite;
      });
    },

    updateProfile(patch) {
      mutate((d) => {
        if (d.user) d.user = { ...d.user, ...patch };
      });
    },

    toggleFavorite(kind, id) {
      mutate((d) => {
        const list = d.favorites[kind];
        d.favorites[kind] = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      });
    },

    notify(t) {
      const toast = { ...t, id: uid("toast") };
      set({ toasts: [...get().toasts, toast].slice(-4) });
      setTimeout(() => get().dismissToast(toast.id), t.tone === "level" || t.tone === "achievement" ? 6000 : 3500);
    },

    dismissToast(id) {
      set({ toasts: get().toasts.filter((t) => t.id !== id) });
    },
  };
});

/** Atalho para ler o estado de estudo. */
export function useStudy<T>(selector: (s: StudyState) => T): T {
  return useAppStore((st) => selector(st.state));
}
