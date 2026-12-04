import { describe, expect, it } from "vitest";
import { firstDate, parseEditalText } from "./editais/parse-edital";
import { PACK_FORMAT, parsePack } from "./questions/pack";
import { buildAISummary, aiSummarySchema } from "./intelligence/ai-summary";
import { buildDemoState } from "@/data/demo/seed";
import { getQuestion, setLicensedQuestions, QUESTIONS } from "@/data/demo/questions";
import { toDateKey } from "@/lib/date";
import examplePack from "../../docs/exemplo-pacote-ficticio.json";

// Trecho FICTÍCIO de edital, escrito só para os testes.
const EDITAL_FICTICIO = `PREFEITURA MUNICIPAL DE VILA SERENA
EDITAL Nº 01/2027 - CONCURSO PÚBLICO (exemplo fictício)
A Prefeitura torna pública a realização de concurso, sob responsabilidade da Fundação Getulio Vargas (FGV).
Cargo: ASSISTENTE ADMINISTRATIVO
Escolaridade: nível médio completo.
Remuneração inicial: R$ 3.250,40 (três mil, duzentos e cinquenta reais e quarenta centavos).
A prova objetiva será aplicada em 14 de março de 2027, em local a ser divulgado.
CONHECIMENTOS BÁSICOS
LÍNGUA PORTUGUESA: Interpretação de texto. Crase. Pontuação.
RACIOCÍNIO LÓGICO: Proposições e conectivos. Porcentagem.
NOÇÕES DE INFORMÁTICA: Segurança da informação. Planilhas eletrônicas.
CONHECIMENTOS ESPECÍFICOS
DIREITO ADMINISTRATIVO: Atos administrativos. Licitações e contratos.`;

describe("leitura de edital por regras", () => {
  const d = parseEditalText(EDITAL_FICTICIO);

  it("identifica cargo, órgão, banca, escolaridade, data e remuneração", () => {
    expect(d.name).toBe("Assistente Administrativo");
    expect(d.organization).toBe("Prefeitura Municipal de Vila Serena");
    expect(d.board).toBe("FGV");
    expect(d.boardStyle).toBe("fgv");
    expect(d.education).toBe("medio");
    expect(d.examDate).toBe("2027-03-14");
    expect(d.salary).toBe(3250.4);
  });

  it("associa disciplinas e assuntos ao catálogo", () => {
    const ids = d.subjects.map((s) => s.subjectId).sort();
    expect(ids).toEqual(["adm", "info", "port", "rlm"]);
    const port = d.subjects.find((s) => s.subjectId === "port")!;
    expect(port.topicIds.sort()).toEqual(["port-crase", "port-interp", "port-pont"]);
  });

  it("lê datas numéricas e por extenso", () => {
    expect(firstDate("prova em 05/11/2027 às 8h")).toBe("2027-11-05");
    expect(firstDate("no dia 2 de fevereiro de 2028")).toBe("2028-02-02");
    expect(firstDate("sem data")).toBeUndefined();
  });

  it("não inventa dados quando o texto não tem a informação", () => {
    const empty = parseEditalText("Documento sem informações relevantes.");
    expect(empty.board).toBeUndefined();
    expect(empty.examDate).toBeUndefined();
    expect(empty.subjects).toEqual([]);
  });
});

function pack(overrides: Record<string, unknown> = {}) {
  return {
    formato: PACK_FORMAT,
    id: "fornecedor-teste",
    titulo: "Pacote de teste (fictício)",
    fornecedor: "Fornecedor Fictício",
    titular: "Fornecedor Fictício Ltda.",
    licenca: "Uso individual, não comercial",
    questoes: [
      {
        id: "1",
        topicId: "port-crase",
        boardStyle: "fgv",
        difficulty: "facil",
        year: 2026,
        statement: "Questão fictícia de teste sobre crase.",
        options: [
          { id: "a", text: "Opção A" },
          { id: "b", text: "Opção B" },
        ],
        answerId: "b",
        explanation: "Explicação fictícia.",
      },
    ],
    ...overrides,
  };
}

describe("pacotes de questões licenciadas", () => {
  it("importa um pacote válido com a licença em cada questão", () => {
    const res = parsePack(pack(), "2026-12-04T10:00:00.000Z");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const q = res.pack.questions[0];
    expect(q.id).toBe("pack:fornecedor-teste:1");
    expect(q.source).toBe("licenciada");
    expect(q.subjectId).toBe("port");
    expect(q.license?.provider).toBe("Fornecedor Fictício");
  });

  it("recusa assunto inexistente, gabarito fora das alternativas e licença vencida", () => {
    const bad = pack();
    (bad.questoes as { topicId: string; answerId: string }[])[0].topicId = "nao-existe";
    (bad.questoes as { topicId: string; answerId: string }[])[0].answerId = "z";
    const res = parsePack(bad, "2026-12-04T10:00:00.000Z");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.length).toBe(2);

    const expired = parsePack(pack({ validoAte: "2025-01-01" }), "2026-12-04T10:00:00.000Z");
    expect(expired.ok).toBe(false);
  });

  it("o pacote de exemplo da documentação é válido", () => {
    expect(parsePack(examplePack, "2026-12-04T10:00:00.000Z").ok).toBe(true);
  });

  it("recusa arquivos sem fornecedor ou no formato errado", () => {
    expect(parsePack({ formato: "outro" }, "2026-12-04T10:00:00.000Z").ok).toBe(false);
    expect(parsePack(pack({ fornecedor: "" }), "2026-12-04T10:00:00.000Z").ok).toBe(false);
  });

  it("registra as questões no banco e mantém o histórico se o pacote sair", () => {
    const demoCount = QUESTIONS.length;
    const res = parsePack(pack(), "2026-12-04T10:00:00.000Z");
    if (!res.ok) throw new Error("pacote inválido");
    setLicensedQuestions(res.pack.questions);
    expect(QUESTIONS.length).toBe(demoCount + 1);
    expect(getQuestion("pack:fornecedor-teste:1").statement).toContain("crase");
    setLicensedQuestions([]);
    expect(QUESTIONS.length).toBe(demoCount);
    expect(getQuestion("pack:fornecedor-teste:1").source).toBe("licenciada");
    expect(getQuestion("pack:outro:9").statement).toContain("removido");
  });
});

describe("resumo enviado à IA", () => {
  it("é válido e não contém nome nem e-mail", () => {
    const now = new Date("2026-12-04T15:00:00.000Z");
    const state = buildDemoState(now);
    const summary = buildAISummary(state, toDateKey(now));
    expect(aiSummarySchema.safeParse(summary).success).toBe(true);
    const json = JSON.stringify(summary);
    if (state.user?.email) expect(json).not.toContain(state.user.email);
    if (state.user?.name) expect(json).not.toContain(state.user.name);
    expect(summary.contests.every((c) => c.fictional)).toBe(true);
  });
});
