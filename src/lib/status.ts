export const INVOICE_STATUSES = [
  "draft",
  "sent",
  "viewed",
  "partially_paid",
  "paid",
  "overdue",
  "cancelled",
] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const ESTIMATE_STATUSES = ["draft", "sent", "accepted", "rejected", "expired", "converted"] as const;
export type EstimateStatus = (typeof ESTIMATE_STATUSES)[number];

export const PAYMENT_METHODS = ["bank_transfer", "cash", "card", "upi", "cheque", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type PaymentState = "unpaid" | "partial" | "paid";

export const STATUS_LABELS: Record<InvoiceStatus | EstimateStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  viewed: "Viewed",
  partially_paid: "Partially paid",
  paid: "Paid",
  overdue: "Overdue",
  cancelled: "Cancelled",
  accepted: "Accepted",
  rejected: "Rejected",
  expired: "Expired",
  converted: "Converted",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: "Bank transfer",
  cash: "Cash",
  card: "Card",
  upi: "UPI",
  cheque: "Cheque",
  other: "Other",
};

/** Statuses a user may set by hand. Payment-driven ones are derived. */
export const MANUAL_INVOICE_STATUSES: InvoiceStatus[] = ["draft", "sent", "cancelled"];

export function paymentState(grandTotal: number, amountPaid: number): PaymentState {
  if (amountPaid <= 0) return "unpaid";
  return amountPaid + 0.005 >= grandTotal ? "paid" : "partial";
}

function startOfDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Works out the status an invoice should have from its stored "base" status,
 * its payments and its due date. Draft and cancelled invoices are never
 * changed by payments or dates.
 */
export function deriveInvoiceStatus(input: {
  status: InvoiceStatus;
  grandTotal: number;
  amountPaid: number;
  dueDate: Date;
  now?: Date;
}): InvoiceStatus {
  const { status, grandTotal, amountPaid, dueDate } = input;
  if (status === "cancelled") return "cancelled";
  const pay = paymentState(grandTotal, amountPaid);
  if (pay === "paid" && grandTotal > 0) return "paid";
  if (status === "draft") return "draft";
  if (pay === "partial") return "partially_paid";
  const now = input.now ?? new Date();
  if (startOfDay(dueDate) < startOfDay(now)) return "overdue";
  // Overdue invoices whose due date was pushed out go back to sent.
  if (status === "overdue" || status === "paid" || status === "partially_paid") return "sent";
  return status;
}
