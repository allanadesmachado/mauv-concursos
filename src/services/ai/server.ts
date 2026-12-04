import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/**
 * PROVEDOR DE IA (SOMENTE NO SERVIDOR)
 * A chave fica na variável ANTHROPIC_API_KEY do servidor e nunca é enviada ao navegador.
 * O `import "server-only"` faz o build falhar se alguém importar este arquivo numa tela.
 */

export const AI_MODEL = process.env.AI_MODEL || "claude-opus-5-5";

export function isAIConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;

function getClient(): Anthropic {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

export class AIUnavailableError extends Error {}

/** Mensagem de texto simples, com fallback automático do servidor em caso de recusa. */
export async function generateText(opts: { system: string; user: string; effort?: "low" | "medium" | "high"; maxTokens?: number }): Promise<string> {
  if (!isAIConfigured()) throw new AIUnavailableError("IA não configurada");
  const response = await getClient().beta.messages.create({
    model: AI_MODEL,
    max_tokens: opts.maxTokens ?? 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: opts.effort ?? "low" },
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
  });
  if (response.stop_reason === "refusal") throw new AIUnavailableError("A IA recusou o pedido");
  return response.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { text: string }).text)
    .join("\n")
    .trim();
}

/** Mensagem com resposta em JSON validada por um esquema zod. */
export async function generateStructured<S extends z.ZodType>(opts: {
  system: string;
  user: string;
  schema: S;
  effort?: "low" | "medium" | "high";
}): Promise<z.infer<S> | null> {
  if (!isAIConfigured()) throw new AIUnavailableError("IA não configurada");
  const response = await getClient().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(opts.schema) },
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
  });
  if (response.stop_reason === "refusal") return null;
  return (response.parsed_output as z.infer<S> | null) ?? null;
}
