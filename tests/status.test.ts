import { describe, expect, it } from "vitest";
import { deriveInvoiceStatus, paymentState } from "@/lib/status";

const due = new Date("2026-06-15T00:00:00Z");
const before = new Date("2026-06-10T12:00:00Z");
const onDay = new Date("2026-06-15T23:00:00Z");
const after = new Date("2026-06-16T08:00:00Z");

describe("paymentState", () => {
  it("classifies payments", () => {
    expect(paymentState(100, 0)).toBe("unpaid");
    expect(paymentState(100, 40)).toBe("partial");
    expect(paymentState(100, 100)).toBe("paid");
    expect(paymentState(100, 99.996)).toBe("paid");
  });
});

describe("deriveInvoiceStatus", () => {
  const base = { grandTotal: 1000, dueDate: due };

  it("keeps drafts and cancelled invoices as they are", () => {
    expect(deriveInvoiceStatus({ ...base, status: "draft", amountPaid: 0, now: after })).toBe("draft");
    expect(deriveInvoiceStatus({ ...base, status: "cancelled", amountPaid: 1000, now: after })).toBe("cancelled");
  });

  it("moves through partially paid to paid", () => {
    expect(deriveInvoiceStatus({ ...base, status: "sent", amountPaid: 400, now: before })).toBe("partially_paid");
    expect(deriveInvoiceStatus({ ...base, status: "partially_paid", amountPaid: 1000, now: after })).toBe("paid");
  });

  it("becomes overdue only after the due date has passed", () => {
    expect(deriveInvoiceStatus({ ...base, status: "sent", amountPaid: 0, now: onDay })).toBe("sent");
    expect(deriveInvoiceStatus({ ...base, status: "viewed", amountPaid: 0, now: after })).toBe("overdue");
  });

  it("goes back to sent when a payment is removed or the due date moves out", () => {
    expect(deriveInvoiceStatus({ ...base, status: "paid", amountPaid: 0, now: before })).toBe("sent");
    expect(deriveInvoiceStatus({ ...base, status: "overdue", amountPaid: 0, now: before })).toBe("sent");
  });

  it("keeps the viewed status while not overdue", () => {
    expect(deriveInvoiceStatus({ ...base, status: "viewed", amountPaid: 0, now: before })).toBe("viewed");
  });
});
