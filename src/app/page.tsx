import { Suspense } from "react";
import { Welcome, WelcomeFallback } from "@/features/welcome/welcome";

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Home() {
  return (
    <Suspense fallback={<WelcomeFallback />}>
      <Welcome />
    </Suspense>
  );
}
