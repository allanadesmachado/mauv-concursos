import type { Metadata } from "next";
import { Profile } from "@/features/profile/profile";

export const metadata: Metadata = { title: "Meu perfil" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return <Profile />;
}
