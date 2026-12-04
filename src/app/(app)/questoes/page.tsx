import type { Metadata } from "next";
import { QuestionBank } from "@/features/questions/question-bank";

export const metadata: Metadata = { title: "Questões" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <QuestionBank />;
}
