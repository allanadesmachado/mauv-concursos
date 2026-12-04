"use client";

import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { MailCheck } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button, LinkButton } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Panel } from "@/components/ui/primitives";
import { useAppStore } from "@/store/app-store";
import { isSupabaseConfigured } from "@/services/supabase/config";
import { signInWithEmail, useSyncStore } from "@/services/sync";

const emailSchema = z.string().trim().email("Informe um e-mail válido.");

export function SignIn() {
  use(browser("A tela de login depende da sessão salva neste navegador."));
  const router = useRouter();
  const user = useSyncStore((s) => s.user);
  const ready = useSyncStore((s) => s.ready);
  const status = useSyncStore((s) => s.status);
  const onboarded = useAppStore((s) => s.state.onboarded);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  // Depois do login (e da leitura da conta), segue para o painel ou para a criação do plano.
  useEffect(() => {
    if (user && ready && status !== "sincronizando") router.replace(onboarded ? "/visao-geral" : "/onboarding");
  }, [user, ready, status, onboarded, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setSending(true);
    const res = await signInWithEmail(parsed.data);
    setSending(false);
    if (res.error) setError(res.error);
    else {
      setError("");
      setSent(true);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo tone="dark" />
        </div>
        <Panel className="p-6">
          {!isSupabaseConfigured() ? (
            <>
              <h1 className="font-display text-[24px]">Login ainda não disponível</h1>
              <p className="mt-2 text-[14px] text-ink-2">Este site ainda não tem contas ativadas. Seus dados ficam salvos neste navegador.</p>
              <LinkButton href="/" className="mt-5">
                Voltar
              </LinkButton>
            </>
          ) : user ? (
            <>
              <h1 className="font-display text-[24px]">Você entrou</h1>
              <p className="mt-2 text-[14px] text-ink-2">Trazendo seus dados da conta {user.email}…</p>
            </>
          ) : sent ? (
            <>
              <MailCheck className="text-mauve" size={28} />
              <h1 className="mt-3 font-display text-[24px]">Confira seu e-mail</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
                Enviamos um link de acesso para <strong>{email}</strong>. Abra o link <strong>neste mesmo navegador</strong> para entrar. Se não chegar em alguns
                minutos, olhe a caixa de spam.
              </p>
              <Button variant="ghost" size="sm" className="mt-4" onClick={() => setSent(false)}>
                Usar outro e-mail
              </Button>
            </>
          ) : (
            <form onSubmit={submit} noValidate>
              <h1 className="font-display text-[24px]">Entrar na MAUV</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
                Sem senha: enviamos um link para o seu e-mail. Com a conta, seu plano e seu progresso ficam salvos e aparecem em qualquer dispositivo.
              </p>
              <Field label="E-mail" htmlFor="email" error={error} className="mt-5">
                <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" />
              </Field>
              <Button type="submit" className="mt-5 w-full" disabled={sending}>
                {sending ? "Enviando…" : "Enviar link de acesso"}
              </Button>
              <p className="mt-4 text-[12px] text-ink-3">
                Se você já usa a MAUV neste navegador, seus dados atuais serão levados para a conta ao entrar.
              </p>
            </form>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function SignInFallback() {
  return <div className="min-h-dvh bg-canvas" aria-busy="true" />;
}
