import type { StudyState } from "@/domain/types";

/**
 * Contrato de persistência do estado do estudante.
 * Hoje existe apenas a implementação local (navegador). Uma implementação com
 * Supabase deve seguir este mesmo contrato — veja `supabase/migrations` e o README.
 */
export interface StateRepository {
  readonly kind: "local" | "remote";
  load(): StudyState | null;
  save(state: StudyState): void;
  clear(): void;
}
