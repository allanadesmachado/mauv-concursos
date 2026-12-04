import { cn } from "@/lib/cn";

/** Marca MAUV: wordmark serifado com o ponto em rosa digital. */
export function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("inline-flex items-baseline gap-[3px] select-none", className)} aria-label="MAUV Concursos">
      <span className={cn("font-display text-[24px] font-medium leading-none tracking-[-0.03em]", tone === "light" ? "text-white" : "text-navy")}>mauv</span>
      <span className="size-[7px] rounded-full bg-rose" aria-hidden />
    </span>
  );
}
