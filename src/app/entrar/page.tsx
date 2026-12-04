import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn, SignInFallback } from "@/features/auth/sign-in";

export const metadata: Metadata = { title: "Entrar" };

/** Renderiza só no navegador (sessão salva localmente). */
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignIn />
    </Suspense>
  );
}
