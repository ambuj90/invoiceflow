import { authed, parseBody, clientIp } from "@/lib/api";
import { invoiceSchema } from "@/lib/validation";
import type { InvoiceStatus } from "@/lib/status";
import { Invoice, InvoiceItem, Payment } from "@/models";
import {
  buildDocument,
  findOwned,
  loadItems,
  replaceItems,
  serializeDocument,
  syncInvoicePayments,
} from "@/lib/server/documents";
import { clean, fromIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

export const GET = authed(async (_req, { auth, params }) => {
  const invoice = await findOwned(Invoice, auth.businessId, params.id, "Invoice");
  const [items, payments] = await Promise.all([
    loadItems(auth.businessId, invoice._id),
    Payment.find({ business: auth.businessId, invoice: invoice._id }).sort({ date: 1 }).lean(),
  ]);
  return { ...serializeDocument(invoice.toObject()), items, payments: payments.map((p) => clean(p)) };
});

export const PUT = authed(async (req, { auth, params }) => {
  const data = await parseBody(req, invoiceSchema);
  const invoice = await findOwned(Invoice, auth.businessId, params.id, "Invoice");
  const { fields, items } = await buildDocument(auth.businessId, data, invoice.amountPaid ?? 0);

  invoice.set({
    ...fields,
    number: data.number || invoice.number,
    dueDate: fromIsoDate(data.dueDate),
    paymentTerms: data.paymentTerms,
  });
  if (data.status && data.status !== invoice.status) {
    invoice.status = data.status as InvoiceStatus;
    if (data.status === "sent") invoice.sentAt ??= new Date();
  }
  await invoice.save();
  await replaceItems(auth.businessId, "invoice", invoice._id, items);
  await syncInvoicePayments(auth.businessId, invoice._id); // totals may have changed
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "invoice.updated",
    entityType: "invoice",
    entityId: invoice._id,
    summary: `Updated invoice ${invoice.number}`,
    ip: clientIp(req),
  });
  const fresh = await Invoice.findById(invoice._id).lean();
  return serializeDocument(fresh ?? invoice.toObject());
});

export const DELETE = authed(async (req, { auth, params }) => {
  const invoice = await findOwned(Invoice, auth.businessId, params.id, "Invoice");
  await Promise.all([
    InvoiceItem.deleteMany({ business: auth.businessId, document: invoice._id }),
    Payment.deleteMany({ business: auth.businessId, invoice: invoice._id }),
  ]);
  await invoice.deleteOne();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "invoice.deleted",
    entityType: "invoice",
    entityId: invoice._id,
    summary: `Deleted invoice ${invoice.number} and its payments`,
    ip: clientIp(req),
  });
  return { ok: true };
});
