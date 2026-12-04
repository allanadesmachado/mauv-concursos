import type { Metadata } from "next";
import { Intelligence } from "@/features/intelligence/intelligence";

export const metadata: Metadata = { title: "MAUV Intelligence" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Intelligence />;
}
