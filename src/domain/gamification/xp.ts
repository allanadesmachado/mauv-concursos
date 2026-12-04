import type { StudyState, XpEntry, XpRule } from "../types";

/**
 * TABELA CENTRAL DE XP
 * Todo XP da plataforma passa por aqui. Os valores priorizam aprendizagem real:
 * revisar, recuperar erros e evoluir o domínio valem mais do que volume puro.
 */
export const XP_RULES: Record<XpRule, { base: number; label: string; description: string }> = {
  "questao-acerto": { base: 8, label: "Questão correta", description: "Primeira resposta do dia para a questão, correta." },
  "questao-erro": { base: 3, label: "Questão respondida", description: "Errar também é treino: você ganha XP por tentar e ler a explicação." },
  "erro-recuperado": { base: 15, label: "Erro recuperado", description: "Acertou uma questão que havia errado antes." },
  "flashcard-revisado": { base: 5, label: "Flashcard revisado", description: "Revisão de cartão (uma vez por cartão por dia)." },
  "revisao-em-dia": { base: 4, label: "Revisão em dia", description: "Bônus por revisar no dia programado." },
  "sessao-concluida": { base: 15, label: "Sessão concluída", description: "Concluir uma sessão do cronograma." },
  "estudo-foco": { base: 1, label: "Minutos de foco", description: "1 XP a cada 2 minutos de estudo focado registrado." },
  "missao-concluida": { base: 0, label: "Missão concluída", description: "XP definido em cada missão." },
  "simulado-concluido": { base: 60, label: "Simulado concluído", description: "60 XP + 2 XP por acerto." },
  "batalha-concluida": { base: 20, label: "Batalha concluída", description: "20 XP + bônus por desempenho." },
  "chefe-concluido": { base: 80, label: "Chefe enfrentado", description: "Enfrentar um chefe de fase." },
  "chefe-vencido": { base: 120, label: "Chefe vencido", description: "Primeira vitória (≥ 70%) contra um chefe." },
  "dominio-evoluiu": { base: 40, label: "Domínio evoluiu", description: "Um assunto subiu de faixa de domínio." },
  "sequencia-marco": { base: 0, label: "Marco de consistência", description: "3, 7, 14 e 30 dias seguidos de estudo." },
  "conquista-desbloqueada": { base: 50, label: "Conquista", description: "Bônus por desbloquear uma conquista." },
};

export const STREAK_MILESTONES: Record<number, number> = { 3: 30, 7: 80, 14: 160, 30: 350 };

export function totalXp(state: Pick<StudyState, "xpLedger">): number {
  return state.xpLedger.reduce((s, e) => s + e.amount, 0);
}

export function hasXpKey(state: Pick<StudyState, "xpLedger">, key: string): boolean {
  return state.xpLedger.some((e) => e.key === key);
}

/**
 * Concede XP de forma idempotente: se a chave já existe, nada acontece.
 * Retorna a entrada criada (ou null se já havia sido concedida).
 */
export function grantXp(
  state: StudyState,
  rule: XpRule,
  key: string,
  at: string,
  opts: { amount?: number; label?: string } = {},
): XpEntry | null {
  if (hasXpKey(state, key)) return null;
  const amount = Math.round(opts.amount ?? XP_RULES[rule].base);
  if (amount <= 0) return null;
  const entry: XpEntry = { key, rule, amount, at, label: opts.label ?? XP_RULES[rule].label };
  state.xpLedger.push(entry);
  return entry;
}

export function xpInWindow(state: Pick<StudyState, "xpLedger">, fromIso: string, toIso: string): number {
  return state.xpLedger.filter((e) => e.at >= fromIso && e.at <= toIso).reduce((s, e) => s + e.amount, 0);
}
