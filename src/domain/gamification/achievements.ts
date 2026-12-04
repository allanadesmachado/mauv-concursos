import type { ISODate, StudyState } from "../types";
import { SUBJECTS } from "@/data/demo/subjects";
import { computeSubjectMastery, MASTERED_THRESHOLD } from "../learning/mastery";
import { activeDays, longestStreak } from "./streak";

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: "calendar" | "target" | "file" | "flame" | "crown" | "trend" | "repeat" | "search" | "shield" | "clock";
  tier: "bronze" | "prata" | "ouro";
  /** Progresso atual e meta, para exibir barras mesmo antes do desbloqueio. */
  progress: (state: StudyState, today: ISODate) => { current: number; target: number };
}

function subjectEvolution(state: StudyState): number {
  let best = 0;
  for (const s of SUBJECTS) {
    const list = state.attempts.filter((a) => a.subjectId === s.id).sort((a, b) => a.at.localeCompare(b.at));
    if (list.length < 20) continue;
    const first = list.slice(0, 10).filter((a) => a.correct).length / 10;
    const last = list.slice(-10).filter((a) => a.correct).length / 10;
    best = Math.max(best, Math.round((last - first) * 100));
  }
  return best;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "primeira-semana",
    name: "Primeira semana concluída",
    description: "Estude em 7 dias diferentes.",
    icon: "calendar",
    tier: "bronze",
    progress: (s) => ({ current: activeDays(s).size, target: 7 }),
  },
  {
    id: "cem-questoes",
    name: "100 questões resolvidas",
    description: "Resolva 100 questões em qualquer modo.",
    icon: "target",
    tier: "bronze",
    progress: (s) => ({ current: s.attempts.length, target: 100 }),
  },
  {
    id: "primeiro-simulado",
    name: "Primeiro simulado completo",
    description: "Finalize um simulado.",
    icon: "file",
    tier: "bronze",
    progress: (s) => ({ current: s.examAttempts.filter((e) => e.kind === "simulado").length, target: 1 }),
  },
  {
    id: "trinta-dias",
    name: "30 dias de consistência",
    description: "Alcance uma sequência de 30 dias de estudo.",
    icon: "flame",
    tier: "ouro",
    progress: (s) => ({ current: longestStreak(activeDays(s)), target: 30 }),
  },
  {
    id: "primeira-disciplina",
    name: "Primeira disciplina dominada",
    description: `Atinja ${MASTERED_THRESHOLD}% de domínio em uma disciplina.`,
    icon: "crown",
    tier: "ouro",
    progress: (s, today) => ({
      current: Math.max(0, ...SUBJECTS.map((sub) => computeSubjectMastery(sub, s.attempts, today).mastery)),
      target: MASTERED_THRESHOLD,
    }),
  },
  {
    id: "evolucao-20",
    name: "Evolução de 20%",
    description: "Melhore 20 pontos percentuais de acerto em uma disciplina (primeiras × últimas 10 questões).",
    icon: "trend",
    tier: "prata",
    progress: (s) => ({ current: Math.max(0, subjectEvolution(s)), target: 20 }),
  },
  {
    id: "mestre-revisao",
    name: "Mestre da Revisão",
    description: "Faça 100 revisões de flashcards.",
    icon: "repeat",
    tier: "prata",
    progress: (s) => ({ current: s.cardReviews.length, target: 100 }),
  },
  {
    id: "cacador-erros",
    name: "Caçador de Erros",
    description: "Recupere 15 questões que você havia errado.",
    icon: "search",
    tier: "prata",
    progress: (s) => ({ current: s.xpLedger.filter((e) => e.rule === "erro-recuperado").length, target: 15 }),
  },
  {
    id: "primeiro-chefe",
    name: "Primeiro chefe vencido",
    description: "Vença um chefe de fase com 70% de acerto ou mais.",
    icon: "shield",
    tier: "prata",
    progress: (s) => ({ current: s.xpLedger.filter((e) => e.rule === "chefe-vencido").length, target: 1 }),
  },
  {
    id: "foco-10h",
    name: "10 horas de foco",
    description: "Registre 10 horas de estudo focado.",
    icon: "clock",
    tier: "bronze",
    progress: (s) => ({ current: Math.floor(s.studyLogs.reduce((m, l) => m + l.minutes, 0) / 60), target: 10 }),
  },
];

export function achievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
