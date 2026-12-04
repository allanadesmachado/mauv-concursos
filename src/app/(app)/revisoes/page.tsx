import type { Metadata } from "next";
import { Reviews } from "@/features/reviews/reviews";

export const metadata: Metadata = { title: "Revisões" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Reviews />;
}
