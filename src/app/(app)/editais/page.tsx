import type { Metadata } from "next";
import { Contests } from "@/features/contests/contests";

export const metadata: Metadata = { title: "Editais e concursos" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Contests />;
}
