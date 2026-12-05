import { Types } from "mongoose";
import { authed, parseBody, ApiError, clientIp } from "@/lib/api";
import { paymentSchema, objectId } from "@/lib/validation";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/status";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import { Invoice, Payment } from "@/models";
import { syncInvoicePayments } from "@/lib/server/documents";
import { clean, fromIsoDate, toIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

export const GET = authed(async (req, { auth }) => {
  const sp = req.nextUrl.searchParams;
  const filter: Record<string, unknown> = { business: new Types.ObjectId(auth.businessId) };
  const invoice = sp.get("invoice") ?? "";
  if (objectId.safeParse(invoice).success) filter.invoice = new Types.ObjectId(invoice);
  const method = sp.get("method") ?? "";
  if ((PAYMENT_METHODS as readonly string[]).includes(method)) filter.method = method;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 20));

  const [items, total] = await Promise.all([
    Payment.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("invoice", "number")
      .populate("customer", "name company")
      .lean(),
    Payment.countDocuments(filter),
  ]);
  return {
    items: items.map((p) => {
      const c = clean(p) as Record<string, unknown> & { invoice?: { id: string; number: string }; customer?: { id: string; name: string } };
      return {
        ...c,
        date: toIsoDate(p.date),
        invoiceId: c.invoice?.id ?? "",
        invoiceNumber: c.invoice?.number ?? "—",
        customerName: c.customer?.name ?? "—",
      };
    }),
    total,
    page,
    limit,
  };
});

export const POST = authed(async (req, { auth }) => {
  const data = await parseBody(req, paymentSchema);
  const invoice = await Invoice.findOne({ _id: data.invoiceId, business: auth.businessId });
  if (!invoice) throw new ApiError(404, "Invoice not found");
  if (invoice.status === "cancelled") throw new ApiError(409, "You can't record payments on a cancelled invoice");
  if (invoice.status === "draft") throw new ApiError(409, "Mark the invoice as sent before recording a payment");
  if (data.amount > (invoice.amountDue ?? 0) + 0.005) {
    throw new ApiError(422, "Payment is more than the amount due", {
      amount: `Only ${formatMoney(invoice.amountDue ?? 0, invoice.currency as CurrencyCode)} is due`,
    });
  }
  const payment = await Payment.create({
    business: auth.businessId,
    invoice: invoice._id,
    customer: invoice.customer,
    currency: invoice.currency,
    date: fromIsoDate(data.date),
    amount: data.amount,
    method: data.method,
    reference: data.reference,
    notes: data.notes,
  });
  await syncInvoicePayments(auth.businessId, invoice._id);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "payment.recorded",
    entityType: "invoice",
    entityId: invoice._id,
    summary: `Recorded ${formatMoney(data.amount, invoice.currency as CurrencyCode)} (${PAYMENT_METHOD_LABELS[data.method as PaymentMethod]}) on ${invoice.number}`,
    ip: clientIp(req),
  });
  return clean(payment.toObject());
});
