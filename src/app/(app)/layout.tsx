import { Suspense, type ReactNode } from "react";
import { AppShell, ShellSkeleton } from "@/components/layout/app-shell";

/**
 * A área logada renderiza só no navegador (dados locais), então a validação de
 * navegação instantânea do Next.js não se aplica a este segmento.
 */
export const instant = false;

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
