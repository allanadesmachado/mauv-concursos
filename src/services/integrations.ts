/**
 * STATUS DAS INTEGRAÇÕES EXTERNAS
 * Fonte única de verdade para a interface mostrar, com honestidade, o que está
 * funcionando de verdade e o que depende de configuração.
 */

import { isSupabaseConfigured } from "./supabase/config";

export { isSupabaseConfigured };

export type IntegrationStatus = "ativo" | "nao-configurado" | "planejado";

export interface IntegrationInfo {
  id: string;
  name: string;
  status: IntegrationStatus;
  description: string;
}

export interface IntegrationContext {
  /** A IA está ligada no servidor (vem de /api/status). */
  ai: boolean;
  /** E-mail da conta logada, se houver. */
  signedInAs?: string | null;
  /** Quantidade de pacotes licenciados importados. */
  packCount: number;
}

export function integrations(ctx: IntegrationContext): IntegrationInfo[] {
  const supabase = isSupabaseConfigured();
  return [
    {
      id: "storage",
      name: "Armazenamento",
      status: "ativo",
      description: "Seus dados ficam salvos neste navegador e funcionam mesmo sem internet.",
    },
    {
      id: "supabase",
      name: "Contas e sincronização (Supabase)",
      status: supabase ? "ativo" : "nao-configurado",
      description: !supabase
        ? "Login por e-mail e sincronização entre dispositivos prontos no código; falta ligar o projeto Supabase deste site."
        : ctx.signedInAs
          ? `Conectado como ${ctx.signedInAs}. Seu progresso é salvo na conta.`
          : "Entre com seu e-mail para salvar o progresso na conta e usar em outros dispositivos.",
    },
    {
      id: "ai",
      name: "Modelos de IA",
      status: ctx.ai ? "ativo" : "nao-configurado",
      description: ctx.ai
        ? "A MAUV Intelligence escreve análises semanais e ajuda a ler editais. Roda no servidor, sem expor chaves."
        : "As recomendações usam regras transparentes. A análise com IA aparece quando a chave do provedor for configurada no servidor.",
    },
    {
      id: "questions",
      name: "Fornecedores licenciados de questões",
      status: ctx.packCount > 0 ? "ativo" : "nao-configurado",
      description:
        ctx.packCount > 0
          ? `${ctx.packCount} pacote(s) licenciado(s) importado(s), além das questões demonstrativas originais.`
          : "Importação de pacotes licenciados pronta. Por enquanto, o banco tem só questões demonstrativas originais.",
    },
    {
      id: "pdf",
      name: "Leitura de editais em PDF",
      status: "ativo",
      description: ctx.ai
        ? "Extrai cargo, banca, data, remuneração e disciplinas do PDF com regras e IA. Você revisa antes de salvar."
        : "Extrai cargo, banca, data, remuneração e disciplinas do PDF por regras. Você revisa antes de salvar.",
    },
  ];
}
