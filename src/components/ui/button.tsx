import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 shadow-[inset_0_-1px_0_rgba(0,0,0,0.15)]",
  secondary: "bg-white text-ink border border-line-strong hover:border-ink-faint hover:bg-paper",
  ghost: "text-ink-soft hover:text-ink hover:bg-ink/5",
  danger: "bg-late text-white hover:bg-[#971c31]",
  "danger-ghost": "text-late hover:bg-late-soft",
} as const;

const sizes = {
  sm: "h-8 px-3 text-[0.8125rem] gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-[0.9375rem] gap-2",
  icon: "size-9 justify-center",
} as const;

type Common = { variant?: keyof typeof variants; size?: keyof typeof sizes; loading?: boolean; icon?: ReactNode };

export function buttonClass(variant: keyof typeof variants = "primary", size: keyof typeof sizes = "md", extra?: string) {
  return cn(
    "inline-flex items-center rounded-field font-semibold whitespace-nowrap transition-colors select-none",
    "disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    extra,
  );
}

export function Button({ variant, size, loading, icon, className, children, disabled, ...rest }: Common & ComponentProps<"button">) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, icon, className, children, ...rest }: Omit<Common, "loading"> & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
