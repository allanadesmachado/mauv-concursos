import type { InterestArea, StudyGoal } from "../types";

export const GOAL_LABEL: Record<StudyGoal, { label: string; description: string }> = {
  "primeira-aprovacao": { label: "Primeira aprovação", description: "Conquistar a primeira vaga no serviço público." },
  "mudar-carreira": { label: "Mudar de carreira", description: "Sair da área atual para um cargo público." },
  estabilidade: { label: "Estabilidade", description: "Buscar segurança e previsibilidade profissional." },
  promocao: { label: "Crescer no serviço público", description: "Já sou servidor e quero um cargo melhor." },
};

export const AREA_LABEL: Record<InterestArea, string> = {
  administrativa: "Administrativa",
  tribunais: "Tribunais",
  fiscal: "Fiscal",
  policial: "Policial",
  bancaria: "Bancária",
  saude: "Saúde",
  educacao: "Educação",
};

export const AVATAR_COLORS = ["#A982A8", "#7A55D6", "#17172A", "#C9559B", "#12A88A", "#B5820A", "#2F7FD8"];
