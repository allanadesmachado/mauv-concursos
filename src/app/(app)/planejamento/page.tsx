import type { Metadata } from "next";
import { Planning } from "@/features/planning/planning";

export const metadata: Metadata = { title: "Meu planejamento" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Planning />;
}
