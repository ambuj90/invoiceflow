import { describe, expect, it } from "vitest";
import { buildDocumentView } from "@/lib/document-view";
import { defaultDesign } from "@/lib/templates";

const src = {
  kind: "invoice" as const,
  number: "INV-1",
  issueDate: "2026-11-24",
  dueDate: "2026-12-09",
  currency: "INR" as const,
  from: { name: "Seller" },
  billTo: { name: "Buyer", company: "Buyer Co", address: "1 Road", shippingAddress: "1 Road" },
  items: [
    { name: "A", quantity: 1, unitPrice: 85000, discountType: "percent" as const, discountValue: 10, taxRateId: "g" },
    { name: "B", quantity: 2, unitPrice: 500, discountType: "amount" as const, discountValue: 0, taxRateId: "" },
  ],
  taxRates: [{ id: "g", name: "GST 18%", components: [{ name: "CGST", rate: 9 }, { name: "SGST", rate: 9 }] }],
  shipping: 0,
  otherCharges: 250,
  otherChargesLabel: "Packaging",
  amountPaid: 10000,
  design: defaultDesign("modern"),
};

describe("buildDocumentView", () => {
  it("shows pre-tax line amounts that add up to the taxable amount", () => {
    const v = buildDocumentView(src);
    expect(v.items.map((i) => i.total)).toEqual(["₹76,500.00", "₹1,000.00"]);
    expect(v.totals.find((t) => t.label === "Taxable amount")?.value).toBe("₹77,500.00");
    expect(v.totals.map((t) => t.label)).toEqual(["Gross amount", "Discount", "Taxable amount", "CGST (9%)", "SGST (9%)", "Packaging"]);
    // 77,500 + 6,885 + 6,885 + 250
    expect(v.grandTotal).toBe("₹91,520.00");
    expect(v.balance?.value).toBe("₹81,520.00");
  });

  it("hides the ship-to block when it matches the billing address, and formats dates", () => {
    const v = buildDocumentView(src);
    expect(v.shipTo).toBe("");
    expect(v.meta[1]).toEqual({ label: "Issue date", value: "24 Nov 2026" });
  });

  it("uses estimate wording and never shows a balance on estimates", () => {
    const v = buildDocumentView({ ...src, kind: "estimate" });
    expect(v.meta[2].label).toBe("Valid until");
    expect(v.balance).toBeNull();
  });

  it("formats other currencies in their own locale", () => {
    expect(buildDocumentView({ ...src, currency: "EUR" }).grandTotal.replace(/\s/g, " ")).toBe("91.520,00 €");
    expect(buildDocumentView({ ...src, currency: "USD" }).grandTotal).toBe("$91,520.00");
  });
});
