import { authed, parseBody, clientIp } from "@/lib/api";
import { invoiceStatusSchema } from "@/lib/validation";
import { Invoice } from "@/models";
import { findOwned, serializeDocument, syncInvoicePayments } from "@/lib/server/documents";
import { STATUS_LABELS } from "@/lib/status";
import { logActivity } from "@/lib/activity";

/**
 * Sets the manual part of the status (draft / sent / cancelled). Payment and
 * due-date driven statuses are then re-derived, so marking a fully paid
 * invoice as "sent" still shows it as paid.
 */
export const PATCH = authed(async (req, { auth, params }) => {
  const { status } = await parseBody(req, invoiceStatusSchema);
  const invoice = await findOwned(Invoice, auth.businessId, params.id, "Invoice");
  invoice.status = status;
  if (status === "sent") invoice.sentAt ??= new Date();
  await invoice.save();
  if (status !== "cancelled") await syncInvoicePayments(auth.businessId, invoice._id);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "invoice.status_changed",
    entityType: "invoice",
    entityId: invoice._id,
    summary: `Marked ${invoice.number} as ${STATUS_LABELS[status].toLowerCase()}`,
    ip: clientIp(req),
  });
  const fresh = await Invoice.findById(invoice._id).lean();
  return serializeDocument(fresh ?? invoice.toObject());
});
