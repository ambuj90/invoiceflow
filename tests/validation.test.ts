import { describe, expect, it } from "vitest";
import { escapeRegex, invoiceSchema, paymentSchema, registerSchema, settingsSchema } from "@/lib/validation";
import { defaultDesign } from "@/lib/templates";

const party = { name: "Acme" };
const validInvoice = {
  customerId: "64b7f0c2a1b2c3d4e5f60718",
  issueDate: "2026-12-01",
  dueDate: "2026-12-15",
  currency: "INR",
  from: party,
  billTo: party,
  items: [{ name: "Design", quantity: 1, unitPrice: 100, discountType: "percent", discountValue: 0 }],
  taxRates: [],
  shipping: 0,
  otherCharges: 0,
  design: defaultDesign(),
};

describe("invoiceSchema", () => {
  it("accepts a minimal valid invoice and fills defaults", () => {
    const parsed = invoiceSchema.parse(validInvoice);
    expect(parsed.items[0].taxRateId).toBe("");
    expect(parsed.notes).toBe("");
  });

  it("rejects a due date before the invoice date", () => {
    const r = invoiceSchema.safeParse({ ...validInvoice, dueDate: "2026-11-30" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["dueDate"]);
  });

  it("rejects empty item lists, zero quantities and negative prices", () => {
    expect(invoiceSchema.safeParse({ ...validInvoice, items: [] }).success).toBe(false);
    expect(invoiceSchema.safeParse({ ...validInvoice, items: [{ ...validInvoice.items[0], quantity: 0 }] }).success).toBe(false);
    expect(invoiceSchema.safeParse({ ...validInvoice, items: [{ ...validInvoice.items[0], unitPrice: -1 }] }).success).toBe(false);
  });

  it("rejects unsupported currencies, bad colours and operator injection in ids", () => {
    expect(invoiceSchema.safeParse({ ...validInvoice, currency: "XYZ" }).success).toBe(false);
    expect(invoiceSchema.safeParse({ ...validInvoice, design: { ...validInvoice.design, brandColor: "red" } }).success).toBe(false);
    expect(invoiceSchema.safeParse({ ...validInvoice, customerId: { $ne: null } }).success).toBe(false);
  });

  it("only allows manual statuses", () => {
    expect(invoiceSchema.safeParse({ ...validInvoice, status: "paid" }).success).toBe(false);
    expect(invoiceSchema.safeParse({ ...validInvoice, status: "sent" }).success).toBe(true);
  });
});

describe("other schemas", () => {
  it("requires strong-enough passwords", () => {
    const base = { name: "A", businessName: "B", email: "a@b.co" };
    expect(registerSchema.safeParse({ ...base, password: "short1" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "lettersonly" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "letters123" }).success).toBe(true);
  });

  it("rejects zero payments", () => {
    const p = { invoiceId: "64b7f0c2a1b2c3d4e5f60718", date: "2026-12-01", amount: 0, method: "upi" };
    expect(paymentSchema.safeParse(p).success).toBe(false);
    expect(paymentSchema.safeParse({ ...p, amount: 10 }).success).toBe(true);
  });

  it("rejects duplicate tax ids in settings", () => {
    const rate = { id: "gst", name: "GST", components: [{ name: "GST", rate: 18 }] };
    const r = settingsSchema.safeParse({
      defaultCurrency: "INR",
      defaultPaymentTermsDays: 15,
      invoicePrefix: "INV-",
      nextInvoiceNumber: 1,
      numberPadding: 4,
      estimatePrefix: "EST-",
      nextEstimateNumber: 1,
      taxRates: [rate, rate],
      design: defaultDesign(),
    });
    expect(r.success).toBe(false);
  });

  it("escapes regex characters in search text", () => {
    expect(escapeRegex("a.b*(c)")).toBe("a\\.b\\*\\(c\\)");
    expect(() => new RegExp(escapeRegex("[[[(("))).not.toThrow();
  });
});
