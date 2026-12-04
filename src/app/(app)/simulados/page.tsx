import type { Metadata } from "next";
import { Simulados } from "@/features/exams/simulados";

export const metadata: Metadata = { title: "Simulados" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Simulados />;
}
