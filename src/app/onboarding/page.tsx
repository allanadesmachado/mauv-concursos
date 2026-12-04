import type { Metadata } from "next";
import { Suspense } from "react";
import { Onboarding, OnboardingFallback } from "@/features/onboarding/onboarding";

export const metadata: Metadata = { title: "Criar meu plano" };

/** Renderiza só no navegador (dados locais). */
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<OnboardingFallback />}>
      <Onboarding />
    </Suspense>
  );
}
