export interface Level {
  index: number;
  name: string;
  minXp: number;
  tagline: string;
}

export const LEVELS: Level[] = [
  { index: 1, name: "Iniciante", minXp: 0, tagline: "Construindo a base e o hábito." },
  { index: 2, name: "Explorador", minXp: 1000, tagline: "Conhecendo o terreno de cada disciplina." },
  { index: 3, name: "Estrategista", minXp: 3000, tagline: "Estudando com método e prioridade." },
  { index: 4, name: "Especialista", minXp: 7000, tagline: "Domínio consistente nos temas centrais." },
  { index: 5, name: "Competidor", minXp: 14000, tagline: "Preparado para disputar as vagas." },
  { index: 6, name: "Elite", minXp: 25000, tagline: "Excelência sustentada e revisão afiada." },
];

export interface LevelProgress {
  level: Level;
  next?: Level;
  totalXp: number;
  xpIntoLevel: number;
  xpForNext: number;
  /** 0–1 */
  progress: number;
}

export function levelForXp(totalXp: number): LevelProgress {
  let level = LEVELS[0];
  for (const l of LEVELS) if (totalXp >= l.minXp) level = l;
  const next = LEVELS.find((l) => l.minXp > totalXp);
  const xpIntoLevel = totalXp - level.minXp;
  const xpForNext = next ? next.minXp - level.minXp : 0;
  return { level, next, totalXp, xpIntoLevel, xpForNext, progress: next ? xpIntoLevel / xpForNext : 1 };
}
