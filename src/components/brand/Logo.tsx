import { cn } from "@/lib/cn";

/** InvoiceFlow mark: a page whose lower edge turns into a flowing line. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="64" height="64" rx="14" fill="#0e6b53" />
      <path d="M19 13h20l8 8v18" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M19 13v38c6-5 11 5 17 0s8-5 11-3" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 27h12M26 35h8" stroke="#bfe5d3" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={cn("font-display text-[1.2rem] font-semibold tracking-tight", tone === "light" ? "text-white" : "text-ink")}>
        Invoice<span className="font-bold">Flow</span>
      </span>
    </span>
  );
}
