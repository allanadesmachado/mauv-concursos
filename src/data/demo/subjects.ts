import type { Subject } from "@/domain/types";

/** Catálogo demonstrativo de disciplinas e assuntos. */
export const SUBJECTS: Subject[] = [
  {
    id: "port",
    name: "Língua Portuguesa",
    short: "Português",
    topics: [
      { id: "port-interp", subjectId: "port", name: "Interpretação de texto", importance: 3 },
      { id: "port-conc", subjectId: "port", name: "Concordância verbal e nominal", importance: 2 },
      { id: "port-crase", subjectId: "port", name: "Crase", importance: 2 },
      { id: "port-pont", subjectId: "port", name: "Pontuação", importance: 2 },
      { id: "port-reg", subjectId: "port", name: "Regência", importance: 1 },
    ],
  },
  {
    id: "const",
    name: "Direito Constitucional",
    short: "Constitucional",
    topics: [
      { id: "const-princ", subjectId: "const", name: "Princípios fundamentais", importance: 2 },
      { id: "const-dir", subjectId: "const", name: "Direitos e garantias fundamentais", importance: 3 },
      { id: "const-rem", subjectId: "const", name: "Remédios constitucionais", importance: 3 },
      { id: "const-org", subjectId: "const", name: "Organização do Estado", importance: 2 },
      { id: "const-adm", subjectId: "const", name: "Administração Pública na Constituição", importance: 2 },
    ],
  },
  {
    id: "adm",
    name: "Direito Administrativo",
    short: "Administrativo",
    topics: [
      { id: "adm-princ", subjectId: "adm", name: "Princípios da Administração", importance: 3 },
      { id: "adm-atos", subjectId: "adm", name: "Atos administrativos", importance: 3 },
      { id: "adm-poderes", subjectId: "adm", name: "Poderes administrativos", importance: 2 },
      { id: "adm-agentes", subjectId: "adm", name: "Agentes públicos", importance: 2 },
      { id: "adm-licit", subjectId: "adm", name: "Licitações e contratos", importance: 3 },
    ],
  },
  {
    id: "rlm",
    name: "Raciocínio Lógico-Matemático",
    short: "Raciocínio Lógico",
    topics: [
      { id: "rlm-prop", subjectId: "rlm", name: "Proposições e conectivos", importance: 3 },
      { id: "rlm-equiv", subjectId: "rlm", name: "Equivalências e negações", importance: 3 },
      { id: "rlm-porc", subjectId: "rlm", name: "Porcentagem", importance: 2 },
      { id: "rlm-comb", subjectId: "rlm", name: "Análise combinatória", importance: 2 },
    ],
  },
  {
    id: "info",
    name: "Noções de Informática",
    short: "Informática",
    topics: [
      { id: "info-seg", subjectId: "info", name: "Segurança da informação", importance: 3 },
      { id: "info-redes", subjectId: "info", name: "Redes e internet", importance: 2 },
      { id: "info-plan", subjectId: "info", name: "Planilhas eletrônicas", importance: 2 },
      { id: "info-so", subjectId: "info", name: "Sistemas operacionais e arquivos", importance: 1 },
    ],
  },
  {
    id: "admpub",
    name: "Administração Pública",
    short: "Adm. Pública",
    topics: [
      { id: "admpub-modelos", subjectId: "admpub", name: "Modelos de administração", importance: 3 },
      { id: "admpub-gov", subjectId: "admpub", name: "Governança e accountability", importance: 2 },
      { id: "admpub-plan", subjectId: "admpub", name: "Planejamento estratégico", importance: 2 },
      { id: "admpub-qual", subjectId: "admpub", name: "Gestão da qualidade", importance: 1 },
    ],
  },
];

export const ALL_TOPICS = SUBJECTS.flatMap((s) => s.topics);

const subjectMap = new Map(SUBJECTS.map((s) => [s.id, s]));
const topicMap = new Map(ALL_TOPICS.map((t) => [t.id, t]));

export function getSubject(id: string): Subject {
  const s = subjectMap.get(id);
  if (!s) throw new Error(`Disciplina desconhecida: ${id}`);
  return s;
}

export function getTopic(id: string) {
  const t = topicMap.get(id);
  if (!t) throw new Error(`Assunto desconhecido: ${id}`);
  return t;
}

export function findTopic(id: string) {
  return topicMap.get(id);
}

/** Cores de apoio para gráficos (derivadas da paleta MAUV). */
/**
 * Cores categóricas das disciplinas (ordem fixa, validada para daltonismo e
 * contraste com scripts de validação de paleta). Sempre acompanhadas de rótulo.
 */
export const SUBJECT_COLORS: Record<string, string> = {
  port: "#7A55D6",
  const: "#E0703A",
  adm: "#12A88A",
  rlm: "#B5820A",
  info: "#D45A97",
  admpub: "#2F7FD8",
};
