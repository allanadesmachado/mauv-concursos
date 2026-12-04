import type { Metadata } from "next";
import { Dashboard } from "@/features/dashboard/dashboard";

export const metadata: Metadata = { title: "Visão geral" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Dashboard />;
}
