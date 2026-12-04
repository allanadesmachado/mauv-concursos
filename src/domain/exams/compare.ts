import type { Contest, ContestStatus, Education } from "../types";

export const CONTEST_STATUS: { id: ContestStatus; label: string; tone: "neutral" | "info" | "accent" | "success" | "warning" }[] = [
  { id: "acompanhamento", label: "Em acompanhamento", tone: "neutral" },
  { id: "previsto", label: "Previsto", tone: "neutral" },
  { id: "edital-publicado", label: "Edital publicado", tone: "info" },
  { id: "inscricoes-abertas", label: "Inscrições abertas", tone: "warning" },
  { id: "inscricao-realizada", label: "Inscrição realizada", tone: "accent" },
  { id: "em-preparacao", label: "Em preparação", tone: "accent" },
  { id: "prova-realizada", label: "Prova realizada", tone: "success" },
];

export function statusLabel(id: ContestStatus): string {
  return CONTEST_STATUS.find((s) => s.id === id)?.label ?? id;
}

export const EDUCATION_LABEL: Record<Education, string> = {
  fundamental: "Ensino fundamental",
  medio: "Ensino médio",
  superior: "Ensino superior",
};

export interface ContestComparison {
  sharedSubjects: { subjectId: string; sharedTopics: string[]; onlyA: string[]; onlyB: string[] }[];
  onlyA: string[];
  onlyB: string[];
  /** Percentual do conteúdo (em assuntos) que serve aos dois concursos. */
  overlap: number;
}

export function compareContests(a: Contest, b: Contest): ContestComparison {
  const mapA = new Map(a.subjects.map((s) => [s.subjectId, s]));
  const mapB = new Map(b.subjects.map((s) => [s.subjectId, s]));
  const sharedSubjects: ContestComparison["sharedSubjects"] = [];
  const onlyA: string[] = [];
  const onlyB: string[] = [];
  for (const [sid, sa] of mapA) {
    const sb = mapB.get(sid);
    if (!sb) {
      onlyA.push(sid);
      continue;
    }
    sharedSubjects.push({
      subjectId: sid,
      sharedTopics: sa.topicIds.filter((t) => sb.topicIds.includes(t)),
      onlyA: sa.topicIds.filter((t) => !sb.topicIds.includes(t)),
      onlyB: sb.topicIds.filter((t) => !sa.topicIds.includes(t)),
    });
  }
  for (const sid of mapB.keys()) if (!mapA.has(sid)) onlyB.push(sid);
  const allTopics = new Set([...a.subjects.flatMap((s) => s.topicIds), ...b.subjects.flatMap((s) => s.topicIds)]);
  const shared = sharedSubjects.reduce((n, s) => n + s.sharedTopics.length, 0);
  return { sharedSubjects, onlyA, onlyB, overlap: allTopics.size ? shared / allTopics.size : 0 };
}

export function daysUntil(examDate: string | undefined, today: string): number | undefined {
  if (!examDate) return undefined;
  const ms = new Date(examDate + "T12:00:00").getTime() - new Date(today + "T12:00:00").getTime();
  return Math.round(ms / 86_400_000);
}
