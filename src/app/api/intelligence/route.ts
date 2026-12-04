import { aiSummarySchema } from "@/domain/intelligence/ai-summary";
import { AIUnavailableError, generateText, isAIConfigured } from "@/services/ai/server";
import { guardAIRequest } from "@/services/api-guard";

const SYSTEM = `Você é a MAUV Intelligence, assistente de estudos da plataforma MAUV Concursos, que prepara pessoas para concursos públicos no Brasil.
Você recebe um resumo em JSON com o desempenho da pessoa: acerto geral, domínio por disciplina (0 a 100), assuntos fracos, acerto semanal, concursos que ela acompanha e as recomendações já geradas pelas regras da plataforma.

Escreva uma análise curta e prática, em português do Brasil, falando diretamente com a pessoa ("você"):
1. Um parágrafo com a leitura geral do momento (o que vai bem e o que preocupa), citando os números.
2. De 3 a 5 ações concretas para os próximos 7 dias, em lista com hífen, cada uma dizendo o que estudar e por quê.
3. Uma frase final de incentivo, sem exageros.

Regras:
- Use apenas os dados recebidos. Não invente notas de corte, datas, vagas, editais, bancas ou leis que não estejam no resumo.
- Concursos com "fictional": true são de demonstração. Se citar, diga que são fictícios.
- Não prometa aprovação. Linguagem simples, sem jargão técnico. No máximo 250 palavras. Sem títulos nem tabelas.`;

export async function POST(request: Request) {
  if (!isAIConfigured()) {
    return Response.json({ error: "A análise com IA ainda não foi ativada neste site." }, { status: 503 });
  }
  const guard = await guardAIRequest(request);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = aiSummarySchema.safeParse(body?.summary);
  if (!parsed.success) return Response.json({ error: "Resumo de desempenho inválido." }, { status: 400 });

  try {
    const text = await generateText({ system: SYSTEM, user: JSON.stringify(parsed.data), effort: "low" });
    return Response.json({ text, generatedAt: new Date().toISOString() });
  } catch (err) {
    if (err instanceof AIUnavailableError) return Response.json({ error: err.message }, { status: 503 });
    console.error("Falha na análise com IA", err);
    return Response.json({ error: "Não foi possível gerar a análise agora. Tente novamente em instantes." }, { status: 502 });
  }
}
