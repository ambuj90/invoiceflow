import { authed, parseBody, ApiError, clientIp } from "@/lib/api";
import { paymentUpdateSchema } from "@/lib/validation";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import { Invoice, Payment } from "@/models";
import { findOwned, syncInvoicePayments } from "@/lib/server/documents";
import { clean, fromIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

export const GET = authed(async (_req, { auth, params }) => {
  const payment = await findOwned(Payment, auth.businessId, params.id, "Payment");
  return clean(payment.toObject());
});

export const PATCH = authed(async (req, { auth, params }) => {
  const data = await parseBody(req, paymentUpdateSchema);
  const payment = await findOwned(Payment, auth.businessId, params.id, "Payment");
  const invoice = await Invoice.findOne({ _id: payment.invoice, business: auth.businessId });
  if (!invoice) throw new ApiError(404, "Invoice not found");
  const maxAllowed = (invoice.amountDue ?? 0) + payment.amount;
  if (data.amount > maxAllowed + 0.005) {
    throw new ApiError(422, "Payment is more than the amount due", {
      amount: `At most ${formatMoney(maxAllowed, invoice.currency as CurrencyCode)}`,
    });
  }
  payment.set({ ...data, date: fromIsoDate(data.date) });
  await payment.save();
  await syncInvoicePayments(auth.businessId, invoice._id);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "payment.updated",
    entityType: "invoice",
    entityId: invoice._id,
    summary: `Edited a payment on ${invoice.number}`,
    ip: clientIp(req),
  });
  return clean(payment.toObject());
});

export const DELETE = authed(async (req, { auth, params }) => {
  const payment = await findOwned(Payment, auth.businessId, params.id, "Payment");
  await payment.deleteOne();
  await syncInvoicePayments(auth.businessId, payment.invoice);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "payment.deleted",
    entityType: "invoice",
    entityId: payment.invoice,
    summary: `Removed a payment of ${formatMoney(payment.amount, payment.currency as CurrencyCode)}`,
    ip: clientIp(req),
  });
  return { ok: true };
});
