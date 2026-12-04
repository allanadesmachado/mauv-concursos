"use client";

import { use, useEffect } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { Button, LinkButton } from "@/components/ui/button";
import { useAppStore } from "@/store/app-store";
import { isSupabaseConfigured } from "@/services/supabase/config";

const QUESTIONS = [
  { q: "O que devo estudar?", a: "Prioridades calculadas a partir dos editais que você escolhe." },
  { q: "Como devo estudar?", a: "Um cronograma semanal que se reorganiza quando a rotina muda." },
  { q: "Como estou evoluindo?", a: "Domínio por assunto, medido pelas suas respostas." },
  { q: "O que preciso melhorar?", a: "Recomendações com a evidência que as justifica." },
];

export function Welcome() {
  use(browser("A tela inicial depende dos dados salvos neste navegador."));
  const router = useRouter();
  const onboarded = useAppStore((s) => s.state.onboarded);
  const startDemo = useAppStore((s) => s.startDemo);

  useEffect(() => {
    if (onboarded) router.replace("/visao-geral");
  }, [onboarded, router]);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-navy px-6 py-8 text-white sm:px-12 sm:py-12">
        <Logo />
        <div className="my-14 max-w-xl lg:my-0">
          <h1 className="font-display text-[40px] leading-[1.05] sm:text-[56px]">
            Não estude mais por tentativa e erro. Estude com estratégia.
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/65">
            A MAUV organiza seu plano de estudos para concursos públicos, mede sua evolução e transforma a rotina em uma jornada de progresso.
          </p>
        </div>
        <ol className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {QUESTIONS.map((item, i) => (
            <li key={item.q} className="border-t border-white/12 pt-3">
              <p className="flex items-baseline gap-2 text-[14px] font-medium">
                <span className="tabular text-[12px] text-rose">{i + 1}</span>
                {item.q}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-white/55">{item.a}</p>
            </li>
          ))}
        </ol>
        <svg aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] opacity-[0.14]" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="98" fill="none" stroke="#D78BC7" strokeWidth="0.6" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#D78BC7" strokeWidth="0.6" />
          <circle cx="100" cy="100" r="42" fill="none" stroke="#D78BC7" strokeWidth="0.6" />
          <circle cx="170" cy="100" r="3" fill="#D78BC7" />
          <circle cx="100" cy="30" r="2.2" fill="#D78BC7" />
          <circle cx="58" cy="100" r="2" fill="#D78BC7" />
        </svg>
      </section>

      <section className="flex items-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <h2 className="font-display text-[30px] leading-tight">Comece sua preparação</h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">
            Em poucos minutos você define seus objetivos, faz um diagnóstico rápido e recebe o primeiro cronograma.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <LinkButton href="/onboarding" size="lg" className="w-full">
              Criar meu plano de estudos
            </LinkButton>
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => {
                startDemo();
                router.replace("/visao-geral");
              }}
            >
              Explorar com dados de demonstração
            </Button>
            {isSupabaseConfigured() && (
              <LinkButton href="/entrar" variant="ghost" size="lg" className="w-full">
                Já tenho conta: entrar
              </LinkButton>
            )}
          </div>
          <div className="mt-8 rounded-[14px] bg-lilac-soft/70 p-4 text-[13px] leading-relaxed text-ink-2">
            <p className="font-medium text-ink">Sobre esta versão</p>
            <p className="mt-1">
              {isSupabaseConfigured()
                ? "Seus dados ficam salvos neste navegador e, se você entrar com seu e-mail, também na sua conta, para usar em outros dispositivos."
                : "Seus dados ficam salvos apenas neste navegador."}{" "}
              Os concursos de exemplo e as questões demonstrativas são fictícios, criados para apresentar a plataforma.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function WelcomeFallback() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]" aria-busy="true">
      <div className="bg-navy" />
      <div />
    </div>
  );
}
