/**
 * Invoice arithmetic. Pure functions shared by the editor (live totals) and the
 * server (authoritative totals). The server always recomputes; client numbers
 * are only ever a preview.
 *
 * Rounding: every money value is rounded half-away-from-zero to 2 decimals at
 * the line level, and document totals are sums of already-rounded figures, so
 * the printed lines always add up to the printed total.
 */

export type DiscountType = "percent" | "amount";

export interface TaxComponent {
  name: string; // e.g. "CGST"
  rate: number; // percent, e.g. 9
}

/** A tax rate as configured in settings, e.g. "GST 18%" = CGST 9% + SGST 9%. */
export interface TaxRate {
  id: string;
  name: string;
  components: TaxComponent[];
}

export interface LineInput {
  quantity: number;
  unitPrice: number;
  discountType: DiscountType;
  discountValue: number;
  taxRateId?: string | null;
}

export interface DocumentInput {
  items: LineInput[];
  shipping?: number;
  otherCharges?: number;
  amountPaid?: number;
}

export interface LineResult {
  gross: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
  taxes: { name: string; rate: number; amount: number }[];
}

export interface TaxSummaryRow {
  name: string;
  rate: number;
  taxable: number;
  amount: number;
}

export interface DocumentTotals {
  lines: LineResult[];
  subtotal: number; // sum of gross
  discountTotal: number;
  taxableTotal: number;
  taxTotal: number;
  taxSummary: TaxSummaryRow[];
  shipping: number;
  otherCharges: number;
  grandTotal: number;
  amountPaid: number;
  amountDue: number;
}

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * 100 + 1e-9)) / 100;
}

const clampNonNegative = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function totalRate(rate: TaxRate | undefined): number {
  return rate ? rate.components.reduce((s, c) => s + c.rate, 0) : 0;
}

export function calculateLine(line: LineInput, taxRates: TaxRate[]): LineResult {
  const qty = clampNonNegative(line.quantity);
  const price = clampNonNegative(line.unitPrice);
  const gross = round2(qty * price);

  const rawDiscount =
    line.discountType === "percent"
      ? (gross * Math.min(clampNonNegative(line.discountValue), 100)) / 100
      : clampNonNegative(line.discountValue);
  const discount = round2(Math.min(rawDiscount, gross));
  const taxable = round2(gross - discount);

  const rate = line.taxRateId ? taxRates.find((r) => r.id === line.taxRateId) : undefined;
  const taxes = (rate?.components ?? []).map((c) => ({
    name: c.name,
    rate: c.rate,
    amount: round2((taxable * c.rate) / 100),
  }));
  const tax = round2(taxes.reduce((s, t) => s + t.amount, 0));

  return { gross, discount, taxable, tax, total: round2(taxable + tax), taxes };
}

export function calculateDocument(doc: DocumentInput, taxRates: TaxRate[]): DocumentTotals {
  const lines = doc.items.map((l) => calculateLine(l, taxRates));

  const summary = new Map<string, TaxSummaryRow>();
  lines.forEach((line) => {
    line.taxes.forEach((t) => {
      const key = `${t.name}@${t.rate}`;
      const row = summary.get(key) ?? { name: t.name, rate: t.rate, taxable: 0, amount: 0 };
      row.taxable = round2(row.taxable + line.taxable);
      row.amount = round2(row.amount + t.amount);
      summary.set(key, row);
    });
  });

  const sum = (pick: (l: LineResult) => number) => round2(lines.reduce((s, l) => s + pick(l), 0));
  const subtotal = sum((l) => l.gross);
  const discountTotal = sum((l) => l.discount);
  const taxableTotal = sum((l) => l.taxable);
  const taxTotal = sum((l) => l.tax);
  const shipping = round2(clampNonNegative(doc.shipping ?? 0));
  const otherCharges = round2(clampNonNegative(doc.otherCharges ?? 0));
  const grandTotal = round2(taxableTotal + taxTotal + shipping + otherCharges);
  const amountPaid = round2(clampNonNegative(doc.amountPaid ?? 0));
  const amountDue = round2(Math.max(grandTotal - amountPaid, 0));

  return {
    lines,
    subtotal,
    discountTotal,
    taxableTotal,
    taxTotal,
    taxSummary: [...summary.values()],
    shipping,
    otherCharges,
    grandTotal,
    amountPaid,
    amountDue,
  };
}
