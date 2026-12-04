/**
 * Tipos centrais do domínio MAUV.
 * Nenhum tipo aqui depende de React, do armazenamento ou de serviços externos:
 * é o "vocabulário" compartilhado entre regras de negócio, dados e interface.
 */

export type ISODate = string; // "2026-12-04"
export type ISODateTime = string; // "2026-12-04T13:20:00.000Z"

// ---------- Conteúdo ----------

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  /** Relevância em provas (1 = baixa, 3 = alta). */
  importance: 1 | 2 | 3;
}

export interface Subject {
  id: string;
  name: string;
  short: string;
  topics: Topic[];
}

export type Difficulty = "facil" | "medio" | "dificil";

/** Formato/estilo de banca. As questões são originais e apenas seguem o formato. */
export type BoardStyle = "cebraspe" | "fgv" | "fcc" | "vunesp";

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  subjectId: string;
  topicId: string;
  boardStyle: BoardStyle;
  /** Ano de elaboração da questão demonstrativa (não é ano de prova). */
  year: number;
  difficulty: Difficulty;
  statement: string;
  options: QuestionOption[];
  answerId: string;
  explanation: string;
  /** Origem do conteúdo: questão demonstrativa original ou pacote de fornecedor licenciado. */
  source: "demo" | "licenciada";
  /** Presente apenas em questões licenciadas: quem fornece e sob qual licença. */
  license?: QuestionLicense;
}

export interface QuestionLicense {
  packId: string;
  provider: string;
  license: string;
  holder: string;
}

export interface Flashcard {
  id: string;
  subjectId: string;
  topicId: string;
  front: string;
  back: string;
}

export interface Summary {
  topicId: string;
  intro: string;
  keyPoints: string[];
  attention?: string;
}

// ---------- Concursos ----------

export type ContestStatus =
  | "acompanhamento"
  | "previsto"
  | "edital-publicado"
  | "inscricoes-abertas"
  | "inscricao-realizada"
  | "em-preparacao"
  | "prova-realizada";

export type Education = "fundamental" | "medio" | "superior";

export interface ContestSubject {
  subjectId: string;
  /** Peso/quantidade de questões da disciplina no edital. */
  weight: number;
  topicIds: string[];
}

export interface Contest {
  id: string;
  name: string; // cargo
  organization: string; // órgão
  board: string; // banca organizadora (texto livre)
  boardStyle?: BoardStyle;
  examDate?: ISODate;
  salary?: number;
  education: Education;
  status: ContestStatus;
  favorite: boolean;
  subjects: ContestSubject[];
  notes?: string;
  /** Dados fictícios de demonstração: nunca devem ser apresentados como oportunidade real. */
  isDemo: boolean;
  createdAt: ISODateTime;
}

// ---------- Usuário ----------

export type StudyGoal = "primeira-aprovacao" | "mudar-carreira" | "estabilidade" | "promocao";
export type InterestArea = "administrativa" | "tribunais" | "fiscal" | "policial" | "bancaria" | "saude" | "educacao";
export type KnowledgeLevel = 1 | 2 | 3 | 4 | 5;

export interface NotificationPrefs {
  dailyReminder: boolean;
  reviewAlerts: boolean;
  weeklyReport: boolean;
  achievements: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarColor: string;
  goal: StudyGoal;
  areas: InterestArea[];
  createdAt: ISODateTime;
  notifications: NotificationPrefs;
}

// ---------- Planejamento ----------

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = domingo

export interface PlanSettings {
  minutesPerDay: number;
  weekdays: Weekday[];
  contestIds: string[];
  prioritySubjectIds: string[];
  knowledge: Record<string, KnowledgeLevel>;
  blockMinutes: number;
}

export type SessionType = "teoria" | "questoes" | "revisao";
export type SessionStatus = "planejada" | "concluida" | "perdida";

export interface StudySession {
  id: string;
  date: ISODate;
  subjectId: string;
  topicId: string;
  type: SessionType;
  minutes: number;
  status: SessionStatus;
  order: number;
  /** Sessão criada pelo replanejamento a partir de outra perdida. */
  rescheduledFrom?: string;
}

// ---------- Atividade ----------

export type AttemptSource = "banco" | "simulado" | "batalha" | "chefe" | "diagnostico";

export interface QuestionAttempt {
  id: string;
  questionId: string;
  subjectId: string;
  topicId: string;
  selectedId: string;
  correct: boolean;
  at: ISODateTime;
  source: AttemptSource;
}

export interface StudyLog {
  id: string;
  subjectId: string;
  topicId?: string;
  minutes: number;
  at: ISODateTime;
  sessionId?: string;
}

export type CardGrade = "nao-sabia" | "dificil" | "sabia";

export interface CardState {
  cardId: string;
  ease: number;
  intervalDays: number;
  reps: number;
  due: ISODate;
  lastGrade?: CardGrade;
  lastReviewedAt?: ISODateTime;
}

export interface CardReview {
  id: string;
  cardId: string;
  grade: CardGrade;
  at: ISODateTime;
}

export type ExamKind = "simulado" | "batalha" | "chefe" | "diagnostico";

export interface ExamAttempt {
  id: string;
  kind: ExamKind;
  /** Identificador do modelo: tipo de batalha, id do chefe ou "personalizado". */
  templateId: string;
  title: string;
  questionIds: string[];
  answers: Record<string, string>;
  flagged: string[];
  durationLimitSec?: number;
  startedAt: ISODateTime;
  finishedAt: ISODateTime;
  timeUsedSec: number;
  correct: number;
}

// ---------- Gamificação ----------

export type XpRule =
  | "questao-acerto"
  | "questao-erro"
  | "erro-recuperado"
  | "flashcard-revisado"
  | "revisao-em-dia"
  | "sessao-concluida"
  | "estudo-foco"
  | "missao-concluida"
  | "simulado-concluido"
  | "batalha-concluida"
  | "chefe-concluido"
  | "chefe-vencido"
  | "dominio-evoluiu"
  | "sequencia-marco"
  | "conquista-desbloqueada";

export interface XpEntry {
  /** Chave única: impede pontuar duas vezes pela mesma atividade. */
  key: string;
  rule: XpRule;
  amount: number;
  at: ISODateTime;
  label: string;
}

export type MissionPeriod = "diaria" | "semanal";
export type MissionCategory = "questoes" | "estudo" | "revisao" | "simulado" | "batalha";

export type MissionGoal =
  | { kind: "questoes"; target: number; subjectId?: string; topicId?: string }
  | { kind: "acertos"; target: number; subjectId?: string }
  | { kind: "minutos"; target: number; subjectId?: string }
  | { kind: "flashcards"; target: number }
  | { kind: "sessoes"; target: number; subjectId?: string }
  | { kind: "exame"; target: number; examKind: ExamKind };

export interface Mission {
  id: string;
  period: MissionPeriod;
  periodKey: string; // data (diária) ou segunda-feira da semana (semanal)
  title: string;
  description: string;
  category: MissionCategory;
  subjectId?: string;
  estimatedMinutes: number;
  xp: number;
  goal: MissionGoal;
  startedAt?: ISODateTime;
  completedAt?: ISODateTime;
}

export type MissionStatus = "disponivel" | "em-andamento" | "pronta" | "concluida";

// ---------- Estado completo ----------

export interface Favorites {
  questions: string[];
  cards: string[];
  topics: string[];
}

export interface StudyState {
  version: number;
  isDemo: boolean;
  onboarded: boolean;
  user: UserProfile | null;
  contests: Contest[];
  plan: PlanSettings | null;
  sessions: StudySession[];
  attempts: QuestionAttempt[];
  studyLogs: StudyLog[];
  cardStates: Record<string, CardState>;
  cardReviews: CardReview[];
  examAttempts: ExamAttempt[];
  missions: Record<string, Mission[]>;
  xpLedger: XpEntry[];
  achievements: Record<string, ISODateTime>;
  joinedSeasons: string[];
  favorites: Favorites;
  /** Último tópico estudado/lido, para o "histórico de estudos". */
  readingHistory: { topicId: string; at: ISODateTime }[];
}
