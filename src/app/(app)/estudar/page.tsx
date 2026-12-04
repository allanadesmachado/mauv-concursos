import type { Metadata } from "next";
import { StudyCenter } from "@/features/study/study-center";

export const metadata: Metadata = { title: "Estudar" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <StudyCenter />;
}
