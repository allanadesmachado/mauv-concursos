import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger" | "inverse";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap transition-[background,color,border,box-shadow,transform] duration-150 active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100 select-none";

const variants: Record<Variant, string> = {
  primary: "bg-navy text-white hover:bg-navy-2",
  accent: "bg-rose text-navy hover:bg-[#cf7dbf]",
  secondary: "bg-white text-ink border border-line hover:border-lilac hover:bg-lilac-soft/40",
  ghost: "text-ink-2 hover:text-ink hover:bg-lilac-soft/60",
  danger: "bg-danger text-white hover:bg-[#c85b67]",
  inverse: "bg-white/10 text-white hover:bg-white/15 border border-white/10",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-[8px]",
  md: "h-10 px-4 text-sm rounded-[var(--radius-control)]",
  lg: "h-12 px-5 text-[15px] rounded-[12px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

export function Button({ variant = "primary", size = "md", icon, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

interface LinkButtonProps extends ComponentProps<typeof Link> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

export function LinkButton({ variant = "primary", size = "md", icon, className, children, ...rest }: LinkButtonProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({ label, className, children, ...rest }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn("inline-flex size-9 items-center justify-center rounded-[9px] text-ink-2 transition hover:bg-lilac-soft hover:text-ink", className)}
      {...rest}
    >
      {children}
    </button>
  );
}
