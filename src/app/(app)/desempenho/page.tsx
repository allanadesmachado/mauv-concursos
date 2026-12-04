import type { Metadata } from "next";
import { Performance } from "@/features/performance/performance";

export const metadata: Metadata = { title: "Meu desempenho" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Performance />;
}
