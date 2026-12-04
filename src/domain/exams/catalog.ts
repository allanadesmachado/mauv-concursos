import type { BoardStyle, Difficulty, ExamAttempt, Question } from "../types";
import { QUESTIONS } from "@/data/demo/questions";
import { shuffle } from "@/lib/id";

/** Modelos de batalhas, chefes de fase e temporadas da MAUV Quest. */

export type BattleId = "rapida" | "dez-minutos" | "disciplina" | "banca" | "revisao" | "progressiva";

export interface BattleTemplate {
  id: BattleId;
  name: string;
  description: string;
  questionCount: number;
  durationSec?: number;
  needs?: "subject" | "board";
}

export const BATTLES: BattleTemplate[] = [
  { id: "rapida", name: "Batalha de 5 questões", description: "Cinco questões variadas, sem tempo. Ideal para aquecer.", questionCount: 5 },
  { id: "dez-minutos", name: "Desafio de 10 minutos", description: "Quantas você acerta em 10 minutos? Até 12 questões.", questionCount: 12, durationSec: 600 },
  { id: "disciplina", name: "Desafio por disciplina", description: "Oito questões de uma disciplina à sua escolha.", questionCount: 8, needs: "subject" },
  { id: "banca", name: "Desafio por banca", description: "Oito questões no formato de uma banca.", questionCount: 8, needs: "board" },
  { id: "revisao", name: "Desafio de revisão", description: "Questões que você errou ou de assuntos que pedem revisão.", questionCount: 6 },
  { id: "progressiva", name: "Dificuldade progressiva", description: "Começa fácil e termina difícil. Nove questões.", questionCount: 9 },
];

export interface BossTemplate {
  id: string;
  name: string;
  subjectId: string;
  description: string;
  questionCount: number;
  durationSec: number;
  /** Proporção de questões da disciplina principal; o restante é conteúdo misto. */
  mainShare: number;
  winThreshold: number;
}

export const BOSSES: BossTemplate[] = [
  {
    id: "chefe-const",
    name: "Chefe de fase: Direito Constitucional",
    subjectId: "const",
    description: "20 questões, 30 minutos. Conteúdo misto com foco em Constitucional.",
    questionCount: 20,
    durationSec: 1800,
    mainShare: 0.6,
    winThreshold: 0.7,
  },
  {
    id: "chefe-adm",
    name: "Chefe de fase: Direito Administrativo",
    subjectId: "adm",
    description: "20 questões, 30 minutos. Atos, poderes, princípios e licitações.",
    questionCount: 20,
    durationSec: 1800,
    mainShare: 0.6,
    winThreshold: 0.7,
  },
  {
    id: "chefe-port",
    name: "Chefe de fase: Língua Portuguesa",
    subjectId: "port",
    description: "20 questões, 30 minutos. Interpretação, gramática e pontuação.",
    questionCount: 20,
    durationSec: 1800,
    mainShare: 0.6,
    winThreshold: 0.7,
  },
];

export interface Season {
  id: string;
  name: string;
  description: string;
  durationDays: number;
  focus: string;
  /** Temporadas ainda não abertas aparecem como "em breve". */
  status: "ativa" | "em-breve";
}

export const SEASONS: Season[] = [
  { id: "port-30", name: "Desafio 30 dias de Português", description: "Uma meta diária curta de Língua Portuguesa por 30 dias.", durationDays: 30, focus: "port", status: "ativa" },
  { id: "semana-cebraspe", name: "Semana do formato Cebraspe", description: "Sete dias treinando questões certo/errado.", durationDays: 7, focus: "cebraspe", status: "ativa" },
  { id: "maratona-revisao", name: "Maratona de revisão", description: "Zere suas revisões pendentes em uma semana.", durationDays: 7, focus: "revisao", status: "em-breve" },
  { id: "reta-final", name: "Reta final", description: "Plano intensivo nas semanas anteriores à prova escolhida.", durationDays: 21, focus: "prova", status: "em-breve" },
];

// --------- Seleção de questões ---------

export interface QuestionFilter {
  subjectIds?: string[];
  topicIds?: string[];
  boardStyle?: BoardStyle;
  difficulty?: Difficulty;
}

export function filterQuestions(f: QuestionFilter, pool: Question[] = QUESTIONS): Question[] {
  return pool.filter(
    (q) =>
      (!f.subjectIds?.length || f.subjectIds.includes(q.subjectId)) &&
      (!f.topicIds?.length || f.topicIds.includes(q.topicId)) &&
      (!f.boardStyle || q.boardStyle === f.boardStyle) &&
      (!f.difficulty || q.difficulty === f.difficulty),
  );
}

export function pickQuestions(pool: Question[], count: number, rand: () => number = Math.random): Question[] {
  return shuffle(pool, rand).slice(0, count);
}

const DIFF_ORDER: Record<Difficulty, number> = { facil: 0, medio: 1, dificil: 2 };

export function progressiveSet(count: number, rand: () => number = Math.random): Question[] {
  const per = Math.ceil(count / 3);
  const byDiff = (d: Difficulty) => pickQuestions(QUESTIONS.filter((q) => q.difficulty === d), per, rand);
  return [...byDiff("facil"), ...byDiff("medio"), ...byDiff("dificil")]
    .slice(0, count)
    .sort((a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty]);
}

export function bossSet(boss: BossTemplate, rand: () => number = Math.random): Question[] {
  const mainCount = Math.round(boss.questionCount * boss.mainShare);
  const main = pickQuestions(QUESTIONS.filter((q) => q.subjectId === boss.subjectId), mainCount, rand);
  const rest = pickQuestions(QUESTIONS.filter((q) => q.subjectId !== boss.subjectId), boss.questionCount - main.length, rand);
  return shuffle([...main, ...rest], rand);
}

export function examScore(e: Pick<ExamAttempt, "correct" | "questionIds">): number {
  return e.questionIds.length ? e.correct / e.questionIds.length : 0;
}
