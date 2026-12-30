import "server-only";
import type { Model, Types } from "mongoose";
import { calculateDocument, type TaxRate } from "@/lib/calc";
import type { CurrencyCode } from "@/lib/currency";
import { deriveInvoiceStatus, type InvoiceStatus } from "@/lib/status";
import type { z } from "zod";
import type { lineItemSchema } from "@/lib/validation";
import { BusinessSettings, Customer, Invoice, InvoiceItem, Payment } from "@/models";
import { badRequest, notFound } from "@/lib/api";
import { clean, fromIsoDate, toIsoDate } from "./serialize";

type LineItem = z.output<typeof lineItemSchema>;
export type DocumentKind = "invoice" | "estimate";

export interface DocumentPayload {
  customerId: string;
  number: string;
  issueDate: string;
  reference: string;
  currency: CurrencyCode;
  from: Record<string, string>;
  billTo: Record<string, string>;
  items: LineItem[];
  taxRates: TaxRate[];
  shipping: number;
  otherCharges: number;
  otherChargesLabel: string;
  notes: string;
  terms: string;
  paymentInfo: string;
  design: Record<string, unknown>;
}

/** Reserves the next number for a business atomically, e.g. INV-0042. */
export async function reserveNumber(businessId: string, kind: DocumentKind): Promise<string> {
  const counter = kind === "invoice" ? "nextInvoiceNumber" : "nextEstimateNumber";
  const settings = await BusinessSettings.findOneAndUpdate(
    { business: businessId },
    { $inc: { [counter]: 1 } },
    { new: false, upsert: true, setDefaultsOnInsert: true },
  ).lean();
  const n = settings?.[counter] ?? 1;
  const prefix = (kind === "invoice" ? settings?.invoicePrefix : settings?.estimatePrefix) ?? (kind === "invoice" ? "INV-" : "EST-");
  return `${prefix}${String(n).padStart(settings?.numberPadding ?? 4, "0")}`;
}

/**
 * Turns validated input into the fields we store. Totals are always worked
 * out here — totals sent by the browser are ignored.
 */
export async function buildDocument(businessId: string, input: DocumentPayload, amountPaid = 0) {
  const customer = await Customer.exists({ _id: input.customerId, business: businessId });
  if (!customer) throw badRequest("Choose a customer from your list", { customerId: "Customer not found" });

  // Every tax an item points at must exist in the document's tax list.
  const rateIds = new Set(input.taxRates.map((r) => r.id));
  input.items.forEach((item, i) => {
    if (item.taxRateId && !rateIds.has(item.taxRateId)) {
      throw badRequest("An item uses a tax that isn't set up", { [`items.${i}.taxRateId`]: "Unknown tax" });
    }
  });

  const totals = calculateDocument(
    { items: input.items, shipping: input.shipping, otherCharges: input.otherCharges, amountPaid },
    input.taxRates,
  );

  const fields = {
    customer: input.customerId,
    issueDate: fromIsoDate(input.issueDate),
    reference: input.reference,
    currency: input.currency,
    from: input.from,
    billTo: input.billTo,
    // Keep only the taxes actually used, so old documents don't change if settings do.
    taxRates: input.taxRates.filter((r) => input.items.some((i) => i.taxRateId === r.id)),
    shipping: totals.shipping,
    otherCharges: totals.otherCharges,
    otherChargesLabel: input.otherChargesLabel,
    notes: input.notes,
    terms: input.terms,
    paymentInfo: input.paymentInfo,
    design: input.design,
    totals: {
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxableTotal: totals.taxableTotal,
      taxTotal: totals.taxTotal,
      taxSummary: totals.taxSummary,
      grandTotal: totals.grandTotal,
    },
    itemCount: input.items.length,
  };

  const items = input.items.map((item, position) => ({
    position,
    product: item.productId || undefined,
    name: item.name,
    description: item.description,
    quantity: item.quantity,
    unit: item.unit,
    hsn: item.hsn,
    unitPrice: item.unitPrice,
    discountType: item.discountType,
    discountValue: item.discountValue,
    taxRateId: item.taxRateId,
    gross: totals.lines[position].gross,
    discount: totals.lines[position].discount,
    taxable: totals.lines[position].taxable,
    tax: totals.lines[position].tax,
    total: totals.lines[position].total,
  }));

  return { fields, items, totals };
}

export async function replaceItems(
  businessId: string,
  kind: DocumentKind,
  documentId: Types.ObjectId | string,
  items: Awaited<ReturnType<typeof buildDocument>>["items"],
) {
  await InvoiceItem.deleteMany({ business: businessId, document: documentId });
  if (items.length) {
    await InvoiceItem.insertMany(
      items.map((i) => ({ ...i, business: businessId, documentType: kind, document: documentId })),
    );
  }
}

export interface ItemRow {
  id: string;
  productId: string;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  hsn: string;
  unitPrice: number;
  discountType: "percent" | "amount";
  discountValue: number;
  taxRateId: string;
  total: number;
}

export async function loadItems(businessId: string, documentId: Types.ObjectId | string): Promise<ItemRow[]> {
  const items = await InvoiceItem.find({ business: businessId, document: documentId }).sort({ position: 1 }).lean();
  return items.map((i) => ({
    id: String(i._id),
    productId: i.product ? String(i.product) : "",
    name: i.name,
    description: i.description ?? "",
    quantity: i.quantity,
    unit: i.unit ?? "",
    hsn: i.hsn ?? "",
    unitPrice: i.unitPrice,
    discountType: (i.discountType ?? "percent") as "percent" | "amount",
    discountValue: i.discountValue ?? 0,
    taxRateId: i.taxRateId ?? "",
    total: i.total ?? 0,
  }));
}

/** Shapes a stored invoice/estimate for the client, with date-only fields as yyyy-mm-dd. */
export function serializeDocument(doc: Record<string, unknown>) {
  const out = clean(doc);
  for (const key of ["issueDate", "dueDate", "expiryDate"]) {
    if (key in out) out[key] = toIsoDate(out[key] as string);
  }
  out.customerId = String(out.customer ?? "");
  return out;
}

export async function findOwned<T>(model: Model<T>, businessId: string, id: string, what: string) {
  const doc = await model.findOne({ _id: id, business: businessId });
  if (!doc) throw notFound(what);
  return doc;
}

/** Re-totals payments on an invoice and moves its status along (sent → partially paid → paid). */
export async function syncInvoicePayments(businessId: string, invoiceId: Types.ObjectId | string) {
  const invoice = await Invoice.findOne({ _id: invoiceId, business: businessId });
  if (!invoice) return;
  const [agg] = await Payment.aggregate<{ total: number; last: Date }>([
    { $match: { business: invoice.business, invoice: invoice._id } },
    { $group: { _id: null, total: { $sum: "$amount" }, last: { $max: "$date" } } },
  ]);
  const paid = Math.round((agg?.total ?? 0) * 100) / 100;
  const grand = invoice.totals?.grandTotal ?? 0;
  invoice.amountPaid = paid;
  invoice.amountDue = Math.max(Math.round((grand - paid) * 100) / 100, 0);
  invoice.status = deriveInvoiceStatus({
    status: invoice.status as InvoiceStatus,
    grandTotal: grand,
    amountPaid: paid,
    dueDate: invoice.dueDate,
  });
  invoice.paidAt = invoice.status === "paid" ? (agg?.last ?? new Date()) : undefined;
  await invoice.save();
}

/** Flags unpaid sent/viewed invoices whose due date has passed. Cheap: one indexed update. */
export async function markOverdue(businessId: string) {
  const today = fromIsoDate(toIsoDate(new Date()));
  await Invoice.updateMany(
    { business: businessId, status: { $in: ["sent", "viewed"] }, dueDate: { $lt: today }, amountDue: { $gt: 0 } },
    { $set: { status: "overdue" } },
  );
}
