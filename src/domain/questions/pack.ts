import { z } from "zod";
import type { Question } from "@/domain/types";
import { ALL_TOPICS } from "@/data/demo/subjects";

/**
 * PACOTES DE QUESTÕES LICENCIADAS
 * Formato de arquivo (JSON) que um fornecedor licenciado entrega para ser
 * importado na MAUV. Toda questão importada carrega quem a fornece e sob qual
 * licença, e isso aparece para a pessoa junto com a questão.
 * Nenhum fornecedor real vem configurado: o arquivo precisa vir de quem detém os direitos.
 */

export const PACK_FORMAT = "mauv-questoes-v1";

const optionSchema = z.object({
  id: z.string().trim().min(1).max(4),
  text: z.string().trim().min(1).max(2000),
});

const questionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  topicId: z.string(),
  boardStyle: z.enum(["cebraspe", "fgv", "fcc", "vunesp"]),
  difficulty: z.enum(["facil", "medio", "dificil"]),
  year: z.number().int().min(1990).max(2100),
  statement: z.string().trim().min(5).max(8000),
  options: z.array(optionSchema).min(2).max(5),
  answerId: z.string(),
  explanation: z.string().trim().min(1).max(8000),
});

export const packSchema = z.object({
  formato: z.literal(PACK_FORMAT),
  id: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{3,40}$/, "O id do pacote deve ter de 3 a 40 letras minúsculas, números ou hífens."),
  titulo: z.string().trim().min(3).max(120),
  fornecedor: z.string().trim().min(2).max(120),
  titular: z.string().trim().min(2).max(160),
  licenca: z.string().trim().min(3).max(500),
  validoAte: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  questoes: z.array(questionSchema).min(1).max(5000),
});

export type QuestionPackFile = z.infer<typeof packSchema>;

export interface QuestionPack {
  id: string;
  title: string;
  provider: string;
  holder: string;
  license: string;
  validUntil?: string;
  importedAt: string;
  questions: Question[];
}

export type PackResult = { ok: true; pack: QuestionPack } | { ok: false; errors: string[] };

/** Valida o arquivo do fornecedor e converte para o formato interno. */
export function parsePack(raw: unknown, importedAt: string): PackResult {
  const parsed = packSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join(".") || "arquivo"}: ${i.message}`),
    };
  }
  const file = parsed.data;
  const topics = new Map(ALL_TOPICS.map((t) => [t.id, t]));
  const errors: string[] = [];
  const seen = new Set<string>();

  const questions: Question[] = file.questoes.map((q, i) => {
    const topic = topics.get(q.topicId);
    if (!topic) errors.push(`questoes.${i}: assunto "${q.topicId}" não existe no catálogo da MAUV.`);
    if (!q.options.some((o) => o.id === q.answerId)) errors.push(`questoes.${i}: o gabarito "${q.answerId}" não está entre as alternativas.`);
    if (seen.has(q.id)) errors.push(`questoes.${i}: id "${q.id}" repetido.`);
    seen.add(q.id);
    return {
      id: `pack:${file.id}:${q.id}`,
      topicId: q.topicId,
      subjectId: topic?.subjectId ?? "",
      boardStyle: q.boardStyle,
      difficulty: q.difficulty,
      year: q.year,
      statement: q.statement,
      options: q.options,
      answerId: q.answerId,
      explanation: q.explanation,
      source: "licenciada",
      license: { packId: file.id, provider: file.fornecedor, license: file.licenca, holder: file.titular },
    };
  });

  if (errors.length) return { ok: false, errors: errors.slice(0, 8) };
  if (file.validoAte && file.validoAte < importedAt.slice(0, 10)) {
    return { ok: false, errors: [`A licença deste pacote venceu em ${file.validoAte}.`] };
  }
  return {
    ok: true,
    pack: {
      id: file.id,
      title: file.titulo,
      provider: file.fornecedor,
      holder: file.titular,
      license: file.licenca,
      validUntil: file.validoAte,
      importedAt,
      questions,
    },
  };
}
