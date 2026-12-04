import type { Metadata } from "next";
import { Quest } from "@/features/quest/quest";

export const metadata: Metadata = { title: "MAUV Quest" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Quest />;
}
