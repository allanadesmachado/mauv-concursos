import { z } from "zod";
import { extractText, getDocumentProxy } from "unpdf";
import { parseEditalText, type EditalDraft } from "@/domain/editais/parse-edital";
import { SUBJECTS } from "@/data/demo/subjects";
import { generateStructured, isAIConfigured } from "@/services/ai/server";
import { guardAIRequest } from "@/services/api-guard";

/**
 * LEITURA DE EDITAL EM PDF
 * O PDF é lido em memória e descartado ao fim da requisição: nada é gravado no servidor.
 * 1) Extrai o texto do PDF. 2) Aplica as regras de leitura. 3) Se a IA estiver
 * ativada, ela refina o resultado. A pessoa sempre revisa antes de salvar.
 */

const MAX_BYTES = 20 * 1024 * 1024;
/** Limite de texto enviado à IA (editais muito longos são lidos até aqui, e a tela avisa). */
const MAX_AI_CHARS = 400_000;

const SUBJECT_IDS = SUBJECTS.map((s) => s.id) as [string, ...string[]];

const aiSchema = z.object({
  cargo: z.string().nullable(),
  orgao: z.string().nullable(),
  banca: z.string().nullable(),
  estiloBanca: z.enum(["cebraspe", "fgv", "fcc", "vunesp"]).nullable(),
  dataProva: z.string().nullable().describe("Data da prova objetiva no formato AAAA-MM-DD, se o edital informar"),
  remuneracao: z.number().nullable().describe("Maior remuneração inicial do cargo em reais"),
  escolaridade: z.enum(["fundamental", "medio", "superior"]).nullable(),
  disciplinas: z.array(
    z.object({
      subjectId: z.enum(SUBJECT_IDS),
      topicIds: z.array(z.string()),
      questoes: z.number().nullable().describe("Quantidade de questões da disciplina, se informada"),
    }),
  ),
  outrasDisciplinas: z.array(z.string()).describe("Disciplinas do edital que não existem no catálogo"),
});

function catalogText(): string {
  return SUBJECTS.map((s) => `- ${s.id}: ${s.name} (assuntos: ${s.topics.map((t) => `${t.id} = ${t.name}`).join("; ")})`).join("\n");
}

const SYSTEM = `Você lê editais de concursos públicos brasileiros e extrai dados para um formulário.
Responda somente com o que está escrito no edital. Quando uma informação não aparecer, use null.
Se o edital tiver vários cargos, use o primeiro cargo com conteúdo programático completo.
Associe as disciplinas do edital ao catálogo abaixo usando os ids. Em topicIds, liste só os assuntos do catálogo que aparecem no conteúdo programático daquela disciplina (lista vazia se não der para saber).
Disciplinas do edital que não correspondem ao catálogo vão em outrasDisciplinas.

Catálogo:
${catalogText()}`;

function mergeAI(base: EditalDraft, ai: z.infer<typeof aiSchema>): EditalDraft {
  const validTopics = new Map(SUBJECTS.map((s) => [s.id, new Set(s.topics.map((t) => t.id))]));
  const subjects = ai.disciplinas.length
    ? ai.disciplinas.map((d) => {
        const topics = d.topicIds.filter((t) => validTopics.get(d.subjectId)?.has(t));
        const all = SUBJECTS.find((s) => s.id === d.subjectId)!.topics.map((t) => t.id);
        const weight = d.questoes && d.questoes > 0 ? Math.min(100, Math.round(d.questoes)) : 10;
        return { subjectId: d.subjectId, weight, topicIds: topics.length ? topics : all };
      })
    : base.subjects;
  const date = ai.dataProva && /^\d{4}-\d{2}-\d{2}$/.test(ai.dataProva) ? ai.dataProva : base.examDate;
  return {
    name: ai.cargo?.trim() || base.name,
    organization: ai.orgao?.trim() || base.organization,
    board: ai.banca?.trim() || base.board,
    boardStyle: ai.estiloBanca ?? base.boardStyle,
    examDate: date,
    salary: ai.remuneracao && ai.remuneracao > 0 && ai.remuneracao < 200000 ? ai.remuneracao : base.salary,
    education: ai.escolaridade ?? base.education,
    subjects,
    otherSubjects: ai.outrasDisciplinas.slice(0, 20),
  };
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("arquivo");
  if (!(file instanceof File)) return Response.json({ error: "Envie o PDF do edital." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "O PDF passa de 20 MB. Tente uma versão menor do edital." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") {
    return Response.json({ error: "O arquivo não parece ser um PDF." }, { status: 400 });
  }

  let text: string;
  let pages: number;
  try {
    const pdf = await getDocumentProxy(bytes);
    const res = await extractText(pdf, { mergePages: true });
    text = res.text;
    pages = res.totalPages;
  } catch (err) {
    console.error("Falha ao ler PDF", err);
    return Response.json({ error: "Não foi possível ler este PDF. Ele pode estar protegido ou corrompido." }, { status: 422 });
  }

  const warnings: string[] = [];
  if (text.replace(/\s/g, "").length < 200) {
    return Response.json(
      { error: "Quase não há texto neste PDF. Ele parece ser uma imagem escaneada, que ainda não conseguimos ler. Cadastre manualmente." },
      { status: 422 },
    );
  }

  let draft = parseEditalText(text);
  let method: "regras" | "ia" = "regras";

  if (isAIConfigured()) {
    const guard = await guardAIRequest(request);
    if (!guard.ok) {
      warnings.push("A leitura com IA não foi usada (é preciso entrar na conta ou o limite foi atingido). Mostramos a leitura por regras.");
    } else {
      if (text.length > MAX_AI_CHARS) warnings.push("O edital é muito longo: a IA leu só a primeira parte. Confira as disciplinas.");
      try {
        const ai = await generateStructured({
          system: SYSTEM,
          user: `Texto do edital:\n\n${text.slice(0, MAX_AI_CHARS)}`,
          schema: aiSchema,
          effort: "medium",
        });
        if (ai) {
          draft = mergeAI(draft, ai);
          method = "ia";
        } else {
          warnings.push("A IA não conseguiu ler este edital. Mostramos a leitura por regras.");
        }
      } catch (err) {
        console.error("Falha na leitura com IA", err);
        warnings.push("A IA ficou indisponível. Mostramos a leitura por regras.");
      }
    }
  }

  return Response.json({ draft, method, pages, warnings });
}
