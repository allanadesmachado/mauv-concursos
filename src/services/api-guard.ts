import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./supabase/config";

/**
 * PROTEÇÃO DAS ROTAS QUE GASTAM IA
 * Com o Supabase configurado, só quem está logado pode usar. Sem ele, cada
 * endereço de rede tem um limite por hora, para ninguém gastar a chave à vontade.
 */

const WINDOW_MS = 60 * 60 * 1000;
const LIMIT_PER_WINDOW = Number(process.env.AI_REQUESTS_PER_HOUR || 20);
const hits = new Map<string, number[]>();

function allow(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT_PER_WINDOW) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export type GuardResult = { ok: true; userId?: string } | { ok: false; response: Response };

export async function guardAIRequest(request: Request): Promise<GuardResult> {
  let key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonimo";
  let userId: string | undefined;

  if (isSupabaseConfigured()) {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return { ok: false, response: Response.json({ error: "Entre na sua conta para usar a IA." }, { status: 401 }) };
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return { ok: false, response: Response.json({ error: "Sessão expirada. Entre novamente." }, { status: 401 }) };
    userId = data.user.id;
    key = `user:${userId}`;
  }

  if (!allow(key)) {
    return { ok: false, response: Response.json({ error: "Limite de uso da IA atingido. Tente novamente em uma hora." }, { status: 429 }) };
  }
  return { ok: true, userId };
}
