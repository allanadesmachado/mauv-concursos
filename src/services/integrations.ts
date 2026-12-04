/**
 * STATUS DAS INTEGRAÇÕES EXTERNAS
 * Fonte única de verdade para a interface mostrar, com honestidade, o que está
 * funcionando de verdade e o que ainda depende de integração futura.
 */

export type IntegrationStatus = "ativo" | "nao-configurado" | "planejado";

export interface IntegrationInfo {
  id: string;
  name: string;
  status: IntegrationStatus;
  description: string;
}

/** Variáveis públicas (NEXT_PUBLIC_*) são seguras para o navegador. Chaves secretas nunca ficam aqui. */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function integrations(): IntegrationInfo[] {
  return [
    {
      id: "storage",
      name: "Armazenamento",
      status: "ativo",
      description: "Seus dados ficam salvos neste navegador (modo local).",
    },
    {
      id: "supabase",
      name: "Contas e sincronização (Supabase)",
      status: "planejado",
      description: isSupabaseConfigured()
        ? "Variáveis encontradas, mas a conexão ainda não foi implementada nesta versão."
        : "Login real e sincronização entre dispositivos. Esquema do banco preparado; conexão ainda não implementada.",
    },
    {
      id: "ai",
      name: "Modelos de IA",
      status: "planejado",
      description: "A MAUV Intelligence usa regras transparentes. Um provedor de IA poderá ser plugado no servidor, sem expor chaves.",
    },
    {
      id: "questions",
      name: "Fornecedores licenciados de questões",
      status: "planejado",
      description: "O banco atual contém apenas questões demonstrativas originais.",
    },
    {
      id: "pdf",
      name: "Leitura de editais em PDF",
      status: "planejado",
      description: "Extração automática de disciplinas e datas a partir do PDF do edital.",
    },
  ];
}
