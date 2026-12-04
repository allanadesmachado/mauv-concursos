import type { BoardStyle, ContestSubject, Education, ISODate } from "@/domain/types";
import { SUBJECTS } from "@/data/demo/subjects";

/**
 * LEITURA DE EDITAL POR REGRAS
 * Recebe o texto extraído do PDF e tenta identificar cargo, órgão, banca, data
 * da prova, remuneração, escolaridade e disciplinas do catálogo da MAUV.
 * É um rascunho: a pessoa sempre revisa os dados antes de salvar.
 */

export interface EditalDraft {
  name?: string;
  organization?: string;
  board?: string;
  boardStyle?: BoardStyle;
  examDate?: ISODate;
  salary?: number;
  education?: Education;
  subjects: ContestSubject[];
  /** Disciplinas encontradas no edital que ainda não existem no catálogo da MAUV. */
  otherSubjects: string[];
}

/** Minúsculas, sem acentos e com espaços simples, para comparar textos com segurança. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const SUBJECT_KEYWORDS: Record<string, string[]> = {
  port: ["lingua portuguesa", "portugues"],
  const: ["direito constitucional"],
  adm: ["direito administrativo"],
  rlm: ["raciocinio logico", "raciocinio logico-matematico", "matematica"],
  info: ["nocoes de informatica", "informatica", "tecnologia da informacao"],
  admpub: ["administracao publica", "gestao publica"],
};

const BOARDS: { pattern: RegExp; name: string; style?: BoardStyle }[] = [
  { pattern: /\b(cebraspe|cespe)\b/, name: "Cebraspe", style: "cebraspe" },
  { pattern: /\bfundacao getulio vargas\b|\bfgv\b/, name: "FGV", style: "fgv" },
  { pattern: /\bfundacao carlos chagas\b|\bfcc\b/, name: "FCC", style: "fcc" },
  { pattern: /\bvunesp\b/, name: "Vunesp", style: "vunesp" },
];

const MONTHS: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

const ORG_WORDS = /^(prefeitura|tribunal|ministerio|secretaria|camara|assembleia|agencia|instituto|universidade|policia|banco|conselho|defensoria|procuradoria|governo|estado|municipio|departamento|empresa|companhia|fundacao)\b/;

function toISO(day: number, month: number, year: number): ISODate | undefined {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) return undefined;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Primeira data (dd/mm/aaaa ou "dd de mês de aaaa") dentro de um trecho normalizado. */
export function firstDate(snippet: string): ISODate | undefined {
  const numeric = snippet.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  const written = snippet.match(/\b(\d{1,2}) de (janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) de (\d{4})\b/);
  const candidates: { index: number; iso?: ISODate }[] = [];
  if (numeric) candidates.push({ index: numeric.index ?? 0, iso: toISO(+numeric[1], +numeric[2], +numeric[3]) });
  if (written) candidates.push({ index: written.index ?? 0, iso: toISO(+written[1], MONTHS[written[2]], +written[3]) });
  return candidates.filter((c) => c.iso).sort((a, b) => a.index - b.index)[0]?.iso;
}

function findExamDate(norm: string): ISODate | undefined {
  const anchors = [/data (provavel )?da(s)? prova/g, /aplicacao da(s)? prova/g, /prova(s)? objetiva(s)? (sera|serao|ocorrera|ocorrerao|esta prevista|estao previstas)/g, /realizacao da(s)? prova/g];
  for (const anchor of anchors) {
    for (const m of norm.matchAll(anchor)) {
      const date = firstDate(norm.slice(m.index ?? 0, (m.index ?? 0) + 220));
      if (date) return date;
    }
  }
  return undefined;
}

function parseMoney(raw: string): number | undefined {
  const value = Number(raw.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(value) && value > 0 && value < 200000 ? value : undefined;
}

function findSalary(norm: string): number | undefined {
  const values: number[] = [];
  for (const m of norm.matchAll(/(remuneracao|vencimento|salario|subsidio)[^r]{0,120}?r\$ ?([\d.]+,\d{2})/g)) {
    const v = parseMoney(m[2]);
    if (v) values.push(v);
  }
  return values.length ? Math.max(...values) : undefined;
}

function findEducation(norm: string): Education | undefined {
  if (/nivel superior|ensino superior|graduacao/.test(norm)) return "superior";
  if (/nivel medio|ensino medio/.test(norm)) return "medio";
  if (/nivel fundamental|ensino fundamental/.test(norm)) return "fundamental";
  return undefined;
}

function findOrganization(lines: string[]): string | undefined {
  for (const line of lines.slice(0, 60)) {
    const clean = line.trim();
    if (clean.length < 6 || clean.length > 140) continue;
    if (ORG_WORDS.test(normalize(clean))) return tidy(clean);
  }
  return undefined;
}

function findRole(lines: string[]): string | undefined {
  for (const line of lines) {
    const m = line.match(/^\s*cargo\s*[:\-–]\s*(.{3,100})$/i);
    if (m) return tidy(m[1]);
  }
  return undefined;
}

/** Remove espaços sobrando e converte textos em CAIXA ALTA para formato de título. */
function tidy(text: string): string {
  const t = text.replace(/\s+/g, " ").trim().replace(/[.;:,]+$/, "");
  if (t === t.toUpperCase() && /[A-ZÀ-Ú]/.test(t)) {
    return t
      .toLowerCase()
      .replace(/(^|\s)(\p{L})/gu, (_m, s: string, c: string) => s + c.toUpperCase())
      .replace(/\s(De|Da|Do|Das|Dos|E)\s/g, (m) => m.toLowerCase());
  }
  return t;
}

function findSubjects(norm: string): ContestSubject[] {
  const found: ContestSubject[] = [];
  for (const subject of SUBJECTS) {
    const keywords = SUBJECT_KEYWORDS[subject.id] ?? [normalize(subject.name)];
    if (!keywords.some((k) => norm.includes(k))) continue;
    const topicIds = subject.topics.filter((t) => norm.includes(normalize(t.name))).map((t) => t.id);
    found.push({ subjectId: subject.id, weight: 10, topicIds: topicIds.length ? topicIds : subject.topics.map((t) => t.id) });
  }
  return found;
}

export function parseEditalText(text: string): EditalDraft {
  const norm = normalize(text);
  const lines = text.split(/\r?\n/);
  const board = BOARDS.find((b) => b.pattern.test(norm));
  return {
    name: findRole(lines),
    organization: findOrganization(lines),
    board: board?.name,
    boardStyle: board?.style,
    examDate: findExamDate(norm),
    salary: findSalary(norm),
    education: findEducation(norm),
    subjects: findSubjects(norm),
    otherSubjects: [],
  };
}
