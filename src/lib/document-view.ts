import { calculateDocument, totalRate, type DiscountType, type TaxRate } from "./calc";
import { formatMoney, type CurrencyCode } from "./currency";
import { TEMPLATES, type DocumentDesign, type TemplateLayout } from "./templates";

export interface PartyView {
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  address?: string;
  shippingAddress?: string;
  website?: string;
  taxId?: string;
  registrationNumber?: string;
}

export interface DocumentSource {
  kind: "invoice" | "estimate";
  number: string;
  issueDate: string;
  dueDate: string; // due date for invoices, expiry for estimates
  reference?: string;
  paymentTerms?: string;
  currency: CurrencyCode;
  from: PartyView;
  billTo: PartyView;
  logo?: string;
  items: {
    name: string;
    description?: string;
    quantity: number;
    unit?: string;
    hsn?: string;
    unitPrice: number;
    discountType: DiscountType;
    discountValue: number;
    taxRateId?: string;
  }[];
  taxRates: TaxRate[];
  shipping: number;
  otherCharges: number;
  otherChargesLabel?: string;
  amountPaid?: number;
  notes?: string;
  terms?: string;
  paymentInfo?: string;
  design: DocumentDesign;
}

export interface DocumentView {
  layout: TemplateLayout;
  design: DocumentDesign;
  kind: DocumentSource["kind"];
  title: string;
  number: string;
  meta: { label: string; value: string }[];
  from: PartyView;
  billTo: PartyView;
  shipTo: string;
  logo: string;
  columns: DocumentDesign["columns"];
  showLineTax: boolean;
  items: {
    index: number;
    name: string;
    description: string;
    quantity: string;
    unit: string;
    hsn: string;
    unitPrice: string;
    discount: string;
    tax: string;
    total: string;
  }[];
  totals: { label: string; value: string; muted?: boolean }[];
  grandTotal: string;
  balance: { label: string; value: string } | null;
  notes: string;
  terms: string;
  paymentInfo: string;
  footer: string;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}

function qty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

/** Builds everything a template needs to draw a document: formatted, ordered and totalled. */
export function buildDocumentView(src: DocumentSource): DocumentView {
  const money = (n: number) => formatMoney(n, src.currency);
  const totals = calculateDocument(
    { items: src.items, shipping: src.shipping, otherCharges: src.otherCharges, amountPaid: src.amountPaid ?? 0 },
    src.taxRates,
  );
  const design = src.design;
  const showLineTax = design.columns.tax && design.taxDisplay !== "summary";

  const items = src.items.map((item, i) => {
    const line = totals.lines[i];
    const rate = src.taxRates.find((r) => r.id === item.taxRateId);
    return {
      index: i + 1,
      name: item.name || "Untitled item",
      description: item.description ?? "",
      quantity: qty(item.quantity),
      unit: item.unit ?? "",
      hsn: item.hsn ?? "",
      unitPrice: money(item.unitPrice),
      discount:
        line.discount > 0
          ? item.discountType === "percent"
            ? `${qty(item.discountValue)}%`
            : money(line.discount)
          : "—",
      tax: rate ? `${qty(totalRate(rate))}%` : "—",
      // Lines show the taxable value; tax is added in the totals, so the column sums to the subtotal.
      total: money(line.taxable),
    };
  });

  const rows: DocumentView["totals"] =
    totals.discountTotal > 0
      ? [
          { label: "Gross amount", value: money(totals.subtotal), muted: true },
          { label: "Discount", value: `− ${money(totals.discountTotal)}`, muted: true },
          { label: "Taxable amount", value: money(totals.taxableTotal) },
        ]
      : [{ label: "Subtotal", value: money(totals.taxableTotal) }];
  if (design.taxDisplay !== "per_line") {
    totals.taxSummary.forEach((t) => rows.push({ label: `${t.name} (${qty(t.rate)}%)`, value: money(t.amount), muted: true }));
  } else if (totals.taxTotal > 0) {
    rows.push({ label: "Tax", value: money(totals.taxTotal) });
  }
  if (totals.shipping > 0) rows.push({ label: "Shipping", value: money(totals.shipping) });
  if (totals.otherCharges > 0) rows.push({ label: src.otherChargesLabel || "Other charges", value: money(totals.otherCharges) });

  const isInvoice = src.kind === "invoice";
  const meta = [
    { label: isInvoice ? "Invoice no." : "Estimate no.", value: src.number || "Assigned on save" },
    { label: isInvoice ? "Issue date" : "Date", value: formatDate(src.issueDate) },
    { label: isInvoice ? "Due date" : "Valid until", value: formatDate(src.dueDate) },
  ];
  if (src.paymentTerms) meta.push({ label: "Terms", value: src.paymentTerms });
  if (src.reference) meta.push({ label: "Reference", value: src.reference });

  return {
    layout: TEMPLATES[design.templateId] ?? TEMPLATES.modern,
    design,
    kind: src.kind,
    title: design.title || (isInvoice ? "Invoice" : "Estimate"),
    number: src.number,
    meta,
    from: src.from,
    billTo: src.billTo,
    shipTo:
      src.billTo.shippingAddress && src.billTo.shippingAddress.trim() !== (src.billTo.address ?? "").trim()
        ? src.billTo.shippingAddress
        : "",
    logo: design.showLogo ? (src.logo ?? "") : "",
    columns: design.columns,
    showLineTax,
    items,
    totals: rows,
    grandTotal: money(totals.grandTotal),
    balance:
      isInvoice && totals.amountPaid > 0
        ? { label: `Paid ${money(totals.amountPaid)} · Balance due`, value: money(totals.amountDue) }
        : null,
    notes: src.notes ?? "",
    terms: src.terms ?? "",
    paymentInfo: src.paymentInfo ?? "",
    footer: design.footer ?? "",
  };
}

/** Light tint of a hex colour for backgrounds (mixes with white). */
export function tint(hex: string, amount: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Black or white text, whichever reads better on the given colour. */
export function onColor(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#111827" : "#ffffff";
}

const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i;

/** "GSTIN: …" for an Indian GST number, "Tax ID: …" for anything else. */
export const taxIdLine = (taxId: string) => `${GSTIN.test(taxId.trim()) ? "GSTIN" : "Tax ID"}: ${taxId}`;
