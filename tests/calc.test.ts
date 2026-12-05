import { describe, expect, it } from "vitest";
import { calculateDocument, calculateLine, round2, type TaxRate } from "@/lib/calc";

const rates: TaxRate[] = [
  { id: "gst18", name: "GST 18%", components: [{ name: "CGST", rate: 9 }, { name: "SGST", rate: 9 }] },
  { id: "igst18", name: "IGST 18%", components: [{ name: "IGST", rate: 18 }] },
  { id: "vat20", name: "VAT 20%", components: [{ name: "VAT", rate: 20 }] },
];

describe("round2", () => {
  it("rounds half away from zero, including float edge cases", () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(2.675)).toBe(2.68);
    expect(round2(-1.005)).toBe(-1.01);
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(Number.NaN)).toBe(0);
  });
});

describe("calculateLine", () => {
  it("handles a plain line with no discount or tax", () => {
    const l = calculateLine({ quantity: 3, unitPrice: 199.99, discountType: "percent", discountValue: 0 }, rates);
    expect(l).toMatchObject({ gross: 599.97, discount: 0, taxable: 599.97, tax: 0, total: 599.97 });
  });

  it("applies a percentage discount before tax and splits GST into CGST + SGST", () => {
    const l = calculateLine({ quantity: 2, unitPrice: 5000, discountType: "percent", discountValue: 10, taxRateId: "gst18" }, rates);
    expect(l.gross).toBe(10000);
    expect(l.discount).toBe(1000);
    expect(l.taxable).toBe(9000);
    expect(l.taxes).toEqual([
      { name: "CGST", rate: 9, amount: 810 },
      { name: "SGST", rate: 9, amount: 810 },
    ]);
    expect(l.tax).toBe(1620);
    expect(l.total).toBe(10620);
  });

  it("caps a fixed discount at the line amount and a percent discount at 100%", () => {
    expect(calculateLine({ quantity: 1, unitPrice: 50, discountType: "amount", discountValue: 80 }, rates).total).toBe(0);
    expect(calculateLine({ quantity: 1, unitPrice: 50, discountType: "percent", discountValue: 150 }, rates).total).toBe(0);
  });

  it("treats negative or invalid numbers as zero", () => {
    const l = calculateLine({ quantity: -2, unitPrice: Number.NaN, discountType: "amount", discountValue: -5 }, rates);
    expect(l.total).toBe(0);
  });

  it("ignores an unknown tax id", () => {
    expect(calculateLine({ quantity: 1, unitPrice: 100, discountType: "percent", discountValue: 0, taxRateId: "nope" }, rates).tax).toBe(0);
  });
});

describe("calculateDocument", () => {
  const items = [
    { quantity: 10, unitPrice: 1250, discountType: "percent" as const, discountValue: 5, taxRateId: "gst18" },
    { quantity: 1, unitPrice: 4999.5, discountType: "amount" as const, discountValue: 499.5, taxRateId: "gst18" },
    { quantity: 3, unitPrice: 333.33, discountType: "percent" as const, discountValue: 0, taxRateId: "igst18" },
  ];

  it("totals lines, groups taxes, adds charges and works out the balance", () => {
    const t = calculateDocument({ items, shipping: 250, otherCharges: 100, amountPaid: 5000 }, rates);
    // line 1: 12500 − 625 = 11875, tax 2137.50 ; line 2: 4999.50 − 499.50 = 4500, tax 810 ; line 3: 999.99, tax 180
    expect(t.subtotal).toBe(18499.49);
    expect(t.discountTotal).toBe(1124.5);
    expect(t.taxableTotal).toBe(17374.99);
    expect(t.taxSummary).toEqual([
      { name: "CGST", rate: 9, taxable: 16375, amount: 1473.75 },
      { name: "SGST", rate: 9, taxable: 16375, amount: 1473.75 },
      { name: "IGST", rate: 18, taxable: 999.99, amount: 180 },
    ]);
    expect(t.taxTotal).toBe(3127.5);
    expect(t.grandTotal).toBe(20852.49);
    expect(t.amountDue).toBe(15852.49);
  });

  it("printed lines always add up to the grand total", () => {
    const t = calculateDocument({ items, shipping: 0.01 }, rates);
    const sumOfLines = round2(t.lines.reduce((s, l) => s + l.total, 0));
    expect(round2(sumOfLines + t.shipping)).toBe(t.grandTotal);
  });

  it("never shows a negative balance when overpaid", () => {
    const t = calculateDocument({ items: [items[2]], amountPaid: 99999 }, rates);
    expect(t.amountDue).toBe(0);
  });

  it("supports VAT and mixed tax systems on one document", () => {
    const t = calculateDocument(
      { items: [{ quantity: 1, unitPrice: 100, discountType: "percent", discountValue: 0, taxRateId: "vat20" }] },
      rates,
    );
    expect(t.taxSummary).toEqual([{ name: "VAT", rate: 20, taxable: 100, amount: 20 }]);
    expect(t.grandTotal).toBe(120);
  });
});
