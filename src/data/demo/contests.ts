import type { Contest } from "@/domain/types";
import { addDays, toDateKey } from "@/lib/date";

/**
 * CONCURSOS FICTÍCIOS — DEMONSTRAÇÃO
 * Órgãos, bancas, datas e salários abaixo são inventados para ilustrar a plataforma.
 * Eles NÃO representam editais, vagas ou oportunidades reais.
 */
export function buildDemoContests(now = new Date()): Contest[] {
  const today = toDateKey(now);
  const createdAt = now.toISOString();
  return [
    {
      id: "demo-tre",
      name: "Técnico Judiciário — Área Administrativa",
      organization: "Tribunal Regional Exemplo (fictício)",
      board: "Banca fictícia · formato certo/errado",
      boardStyle: "cebraspe",
      examDate: addDays(today, 96),
      salary: 8500,
      education: "medio",
      status: "em-preparacao",
      favorite: true,
      isDemo: true,
      createdAt,
      subjects: [
        { subjectId: "port", weight: 20, topicIds: ["port-interp", "port-conc", "port-crase", "port-pont"] },
        { subjectId: "const", weight: 15, topicIds: ["const-princ", "const-dir", "const-rem", "const-adm"] },
        { subjectId: "adm", weight: 20, topicIds: ["adm-princ", "adm-atos", "adm-poderes", "adm-agentes"] },
        { subjectId: "rlm", weight: 10, topicIds: ["rlm-prop", "rlm-equiv", "rlm-porc"] },
        { subjectId: "info", weight: 10, topicIds: ["info-seg", "info-redes", "info-plan"] },
      ],
      notes: "Concurso fictício criado para demonstrar a plataforma.",
    },
    {
      id: "demo-agencia",
      name: "Analista Administrativo",
      organization: "Agência Nacional Exemplo (fictícia)",
      board: "Banca fictícia · múltipla escolha",
      boardStyle: "fgv",
      examDate: addDays(today, 68),
      salary: 13200,
      education: "superior",
      status: "edital-publicado",
      favorite: true,
      isDemo: true,
      createdAt,
      subjects: [
        { subjectId: "port", weight: 15, topicIds: ["port-interp", "port-conc", "port-reg"] },
        { subjectId: "const", weight: 10, topicIds: ["const-princ", "const-dir", "const-org", "const-adm"] },
        { subjectId: "adm", weight: 20, topicIds: ["adm-princ", "adm-atos", "adm-poderes", "adm-licit"] },
        { subjectId: "admpub", weight: 15, topicIds: ["admpub-modelos", "admpub-gov", "admpub-plan", "admpub-qual"] },
        { subjectId: "rlm", weight: 10, topicIds: ["rlm-prop", "rlm-equiv", "rlm-comb"] },
      ],
      notes: "Concurso fictício criado para demonstrar a plataforma.",
    },
    {
      id: "demo-prefeitura",
      name: "Assistente Administrativo",
      organization: "Prefeitura de Cidade Modelo (fictícia)",
      board: "Banca fictícia · múltipla escolha",
      boardStyle: "vunesp",
      salary: 3900,
      education: "medio",
      status: "previsto",
      favorite: false,
      isDemo: true,
      createdAt,
      subjects: [
        { subjectId: "port", weight: 20, topicIds: ["port-interp", "port-crase", "port-pont", "port-reg"] },
        { subjectId: "info", weight: 15, topicIds: ["info-so", "info-plan", "info-redes"] },
        { subjectId: "rlm", weight: 10, topicIds: ["rlm-porc", "rlm-prop"] },
        { subjectId: "adm", weight: 10, topicIds: ["adm-princ", "adm-agentes"] },
      ],
      notes: "Concurso fictício criado para demonstrar a plataforma.",
    },
  ];
}
