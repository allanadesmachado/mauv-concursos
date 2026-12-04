"use client";

import { Award, CheckCircle2, CircleAlert, Info, Sparkle, TrendingUp, X } from "lucide-react";
import { useAppStore, type ToastTone } from "@/store/app-store";
import { cn } from "@/lib/cn";

const ICONS: Record<ToastTone, typeof Info> = {
  xp: Sparkle,
  success: CheckCircle2,
  error: CircleAlert,
  info: Info,
  level: TrendingUp,
  achievement: Award,
};

export function Toaster() {
  const toasts = useAppStore((s) => s.toasts);
  const dismiss = useAppStore((s) => s.dismissToast);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[84px] z-50 flex flex-col items-center gap-2 px-3 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end">
      {toasts.map((t) => {
        const Icon = ICONS[t.tone];
        const dark = t.tone === "level" || t.tone === "achievement" || t.tone === "xp";
        return (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex w-full max-w-sm animate-rise items-start gap-3 rounded-[14px] border px-4 py-3 shadow-[0_12px_32px_-12px_rgba(23,23,42,.35)]",
              dark ? "border-navy-3 bg-navy text-white" : "border-line bg-white text-ink",
            )}
          >
            <Icon
              size={18}
              className={cn(
                "mt-0.5 shrink-0",
                t.tone === "xp" || t.tone === "achievement" || t.tone === "level" ? "text-rose" : t.tone === "error" ? "text-danger" : t.tone === "success" ? "text-success" : "text-mauve",
              )}
            />
            <div className="min-w-0 flex-1">
              <p className={cn("text-[14px] font-semibold", t.tone === "xp" && "tabular")}>{t.title}</p>
              {t.description && <p className={cn("mt-0.5 text-[12.5px]", dark ? "text-white/65" : "text-ink-2")}>{t.description}</p>}
            </div>
            <button type="button" aria-label="Dispensar" onClick={() => dismiss(t.id)} className={cn("-mr-1 rounded-md p-1", dark ? "text-white/50 hover:text-white" : "text-ink-3 hover:text-ink")}>
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
