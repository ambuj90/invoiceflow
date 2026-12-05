import { STATUS_LABELS, type EstimateStatus, type InvoiceStatus } from "@/lib/status";
import { cn } from "@/lib/cn";

const tones: Record<string, string> = {
  draft: "bg-ink/6 text-ink-soft",
  sent: "bg-info-soft text-info",
  viewed: "bg-info-soft text-info",
  partially_paid: "bg-due-soft text-due",
  paid: "bg-brand-100 text-brand-700",
  overdue: "bg-late-soft text-late",
  cancelled: "bg-ink/6 text-ink-faint line-through",
  accepted: "bg-brand-100 text-brand-700",
  rejected: "bg-late-soft text-late",
  expired: "bg-ink/6 text-ink-faint",
  converted: "bg-brand-100 text-brand-700",
};

const dots: Record<string, string> = {
  draft: "bg-ink-faint",
  sent: "bg-info",
  viewed: "bg-info",
  partially_paid: "bg-due",
  paid: "bg-brand-500",
  overdue: "bg-late",
  cancelled: "bg-ink-faint",
  accepted: "bg-brand-500",
  rejected: "bg-late",
  expired: "bg-ink-faint",
  converted: "bg-brand-500",
};

export function StatusBadge({ status, className }: { status: InvoiceStatus | EstimateStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", tones[status], className)}>
      <span className={cn("size-1.5 rounded-full", dots[status])} aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}

export const statusDotClass = (status: string) => dots[status] ?? "bg-ink-faint";
