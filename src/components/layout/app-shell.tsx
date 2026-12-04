"use client";

import { use, useEffect, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Flame, LogOut, Menu, X } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { selectStats, useMemoState } from "@/store/selectors";
import { cn, formatNumber } from "@/lib/cn";
import { NAV, MOBILE_TABS } from "./nav";
import { Logo } from "./logo";
import { Toaster } from "./toaster";
import { ProgressBar } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/dialog";

/**
 * Estrutura da aplicação logada.
 * Renderiza apenas no navegador, porque os dados do estudante estão salvos
 * localmente (localStorage) e não existem no servidor.
 */
export function AppShell({ children }: { children: ReactNode }) {
  use(browser("Os dados do estudante ficam salvos neste navegador."));
  const hydrated = useAppStore((s) => s.hydrated);
  const onboarded = useAppStore((s) => s.state.onboarded);
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !onboarded) router.replace("/");
  }, [hydrated, onboarded, router]);

  if (!onboarded) return <ShellSkeleton />;

  return (
    <div className="min-h-dvh lg:pl-[264px]">
      <Sidebar />
      <MobileTopBar />
      <main id="conteudo" className="mx-auto w-full max-w-[1240px] px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-14">
        {children}
      </main>
      <MobileTabBar />
      <Toaster />
    </div>
  );
}

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(href + "/");
}

function LevelCard({ compact = false }: { compact?: boolean }) {
  const stats = useMemoState(selectStats);
  const { level, next, progress, totalXp, xpForNext, xpIntoLevel } = stats.level;
  return (
    <Link href="/quest" className="group block rounded-[14px] border border-white/8 bg-white/[0.04] p-3.5 transition hover:bg-white/[0.07]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11.5px] text-white/50">Nível {level.index}</p>
          <p className="font-display text-[19px] leading-tight text-white">{level.name}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2 py-1 text-[12px] text-white/85 tabular" title="Dias seguidos de estudo">
          <Flame size={13} className="text-rose" /> {stats.streak}
        </span>
      </div>
      <ProgressBar value={progress} tone="rose" size="sm" className="mt-3 bg-white/10" label="Progresso até o próximo nível" />
      {!compact && (
        <p className="mt-2 text-[11.5px] text-white/55 tabular">
          {next ? `${formatNumber(totalXp)} XP · faltam ${formatNumber(xpForNext - xpIntoLevel)} para ${next.name}` : `${formatNumber(totalXp)} XP · nível máximo`}
        </p>
      )}
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const isActive = useActive();
  const groups: { id: string; label?: string }[] = [{ id: "estudo" }, { id: "progresso", label: "Inteligência e progresso" }, { id: "conta" }];
  return (
    <nav aria-label="Navegação principal" className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g.id} className="flex flex-col gap-0.5">
          {g.label && <p className="px-3 pb-1.5 text-[11.5px] text-white/40">{g.label}</p>}
          {NAV.filter((n) => n.group === g.id).map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-9 items-center gap-3 rounded-[9px] px-3 text-[13.5px] transition",
                  active ? "bg-white/[0.08] text-white" : "text-white/62 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-rose" aria-hidden />}
                <Icon size={17} strokeWidth={1.75} className={active ? "text-rose" : ""} />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function ExitDemo() {
  const isDemo = useAppStore((s) => s.state.isDemo);
  const reset = useAppStore((s) => s.resetAll);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 px-3 text-[12.5px] text-white/45 hover:text-white/80">
        <LogOut size={14} /> {isDemo ? "Sair da demonstração" : "Sair e apagar dados locais"}
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={isDemo ? "Sair da demonstração?" : "Sair e apagar os dados?"}
        description={
          isDemo
            ? "Os dados fictícios serão removidos deste navegador. Você poderá criar seu próprio plano em seguida."
            : "Nesta versão, seus dados ficam apenas neste navegador. Ao sair, todo o histórico será apagado e não poderá ser recuperado."
        }
        confirmLabel={isDemo ? "Sair da demonstração" : "Apagar e sair"}
        tone={isDemo ? "primary" : "danger"}
        onConfirm={() => {
          reset();
          router.replace("/");
        }}
      />
    </>
  );
}

function Sidebar() {
  const isDemo = useAppStore((s) => s.state.isDemo);
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-navy px-4 py-6 lg:flex">
      <div className="flex items-center justify-between px-3">
        <Link href="/visao-geral" aria-label="Ir para a visão geral">
          <Logo />
        </Link>
        {isDemo && <span className="rounded-full border border-rose/40 px-2 py-0.5 text-[11px] text-rose">demo</span>}
      </div>
      <div className="mt-6 px-1">
        <LevelCard />
      </div>
      <div className="mt-6 flex-1 overflow-y-auto scrollbar-none">
        <NavLinks />
      </div>
      <div className="pt-4">
        <ExitDemo />
      </div>
    </aside>
  );
}

function MobileTopBar() {
  const stats = useMemoState(selectStats);
  const isDemo = useAppStore((s) => s.state.isDemo);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/5 bg-navy px-4 lg:hidden">
      <Link href="/visao-geral" aria-label="Ir para a visão geral" className="flex items-center gap-2">
        <Logo />
        {isDemo && <span className="rounded-full border border-rose/40 px-1.5 text-[10.5px] text-rose">demo</span>}
      </Link>
      <Link href="/quest" className="flex items-center gap-2.5 rounded-full bg-white/8 py-1 pl-3 pr-1 text-white">
        <span className="inline-flex items-center gap-1 text-[12.5px] tabular">
          <Flame size={13} className="text-rose" /> {stats.streak}
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px]">{stats.level.level.name}</span>
      </Link>
    </header>
  );
}

function MobileTabBar() {
  const isActive = useActive();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const tabs = NAV.filter((n) => MOBILE_TABS.includes(n.href));
  const moreActive = !MOBILE_TABS.some((h) => isActive(h));
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <nav aria-label="Navegação rápida" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur lg:hidden">
        <div className="mx-auto grid h-[64px] max-w-lg grid-cols-5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = isActive(t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center justify-center gap-1 text-[11px]", active ? "text-navy" : "text-ink-3")}>
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition", active && "bg-rose-soft")}>
                  <Icon size={19} strokeWidth={active ? 2 : 1.75} />
                </span>
                {t.label === "Visão geral" ? "Início" : t.label.replace("MAUV ", "")}
              </Link>
            );
          })}
          <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className={cn("flex flex-col items-center justify-center gap-1 text-[11px]", moreActive ? "text-navy" : "text-ink-3")}>
            <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", moreActive && "bg-rose-soft")}>
              <Menu size={19} strokeWidth={1.75} />
            </span>
            Mais
          </button>
        </div>
      </nav>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu completo">
          <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <div className="pb-safe absolute inset-x-0 bottom-0 max-h-[88dvh] animate-rise overflow-y-auto rounded-t-[22px] bg-navy px-4 pt-3 pb-6">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
            <div className="mb-4 flex items-center justify-between px-1">
              <Logo />
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu" className="rounded-md p-1.5 text-white/60 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <LevelCard compact />
            <div className="mt-5">
              <NavLinks onNavigate={() => setOpen(false)} />
            </div>
            <div className="mt-5 border-t border-white/10 pt-4">
              <ExitDemo />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ShellSkeleton() {
  return (
    <div className="min-h-dvh lg:pl-[264px]" aria-busy="true" aria-label="Carregando sua preparação">
      <div className="fixed inset-y-0 left-0 hidden w-[264px] bg-navy lg:block" />
      <div className="h-14 bg-navy lg:hidden" />
      <div className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6 lg:px-10">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-line" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-line/70" />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-[16px] bg-white" />
          ))}
        </div>
        <div className="mt-4 h-72 animate-pulse rounded-[16px] bg-white" />
      </div>
    </div>
  );
}
