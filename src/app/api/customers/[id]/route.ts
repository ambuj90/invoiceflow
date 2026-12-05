import { Types } from "mongoose";
import { authed, parseBody, ApiError, clientIp } from "@/lib/api";
import { customerSchema } from "@/lib/validation";
import { Customer, Estimate, Invoice, Payment } from "@/models";
import { clean } from "@/lib/server/serialize";
import { findOwned, serializeDocument } from "@/lib/server/documents";
import { logActivity } from "@/lib/activity";

/** Customer profile: details, invoice history, payment history and balances. */
export const GET = authed(async (_req, { auth, params }) => {
  const customer = await Customer.findOne({ _id: params.id, business: auth.businessId }).lean();
  if (!customer) throw new ApiError(404, "Customer not found");
  const scope = { business: auth.businessId, customer: customer._id };
  const [invoices, payments, estimates] = await Promise.all([
    Invoice.find(scope).sort({ issueDate: -1 }).limit(100).select("-from -billTo -design -notes -terms -paymentInfo -taxRates").lean(),
    Payment.find(scope).sort({ date: -1 }).limit(100).populate("invoice", "number").lean(),
    Estimate.find(scope).sort({ issueDate: -1 }).limit(50).select("number status issueDate expiryDate totals currency").lean(),
  ]);
  const live = invoices.filter((i) => i.status !== "draft" && i.status !== "cancelled");
  const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;
  return {
    customer: clean(customer),
    stats: {
      invoices: live.length,
      billed: sum(live.map((i) => i.totals?.grandTotal ?? 0)),
      paid: sum(payments.map((p) => p.amount)),
      outstanding: sum(live.map((i) => i.amountDue ?? 0)),
      lastInvoice: live[0]?.issueDate ?? null,
    },
    invoices: invoices.map((i) => serializeDocument(i)),
    estimates: estimates.map((e) => serializeDocument(e)),
    payments: payments.map((p) => {
      const c = clean(p);
      const inv = p.invoice as unknown as { _id: Types.ObjectId; number: string } | null;
      return { ...c, invoiceId: inv ? String(inv._id) : "", invoiceNumber: inv?.number ?? "" };
    }),
  };
});

export const PATCH = authed(async (req, { auth, params }) => {
  const data = await parseBody(req, customerSchema);
  const customer = await findOwned(Customer, auth.businessId, params.id, "Customer");
  customer.set(data);
  await customer.save();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "customer.updated",
    entityType: "customer",
    entityId: customer._id,
    summary: `Updated customer ${customer.name}`,
    ip: clientIp(req),
  });
  return clean(customer.toObject());
});

export const DELETE = authed(async (req, { auth, params }) => {
  const customer = await findOwned(Customer, auth.businessId, params.id, "Customer");
  const [invoices, estimates] = await Promise.all([
    Invoice.countDocuments({ business: auth.businessId, customer: customer._id }),
    Estimate.countDocuments({ business: auth.businessId, customer: customer._id }),
  ]);
  if (invoices || estimates) {
    throw new ApiError(
      409,
      `${customer.name} has ${invoices} invoice(s) and ${estimates} estimate(s). Delete those first to keep your records consistent.`,
    );
  }
  await customer.deleteOne();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "customer.deleted",
    entityType: "customer",
    entityId: customer._id,
    summary: `Deleted customer ${customer.name}`,
    ip: clientIp(req),
  });
  return { ok: true };
});
