import { connection } from "next/server";
import { AI_MODEL, isAIConfigured } from "@/services/ai/server";

/** Informa à interface quais recursos do servidor estão ligados (nunca devolve chaves). */
export async function GET() {
  await connection();
  return Response.json({ ai: isAIConfigured(), model: isAIConfigured() ? AI_MODEL : null });
}
