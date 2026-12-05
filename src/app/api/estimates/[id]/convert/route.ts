import { authed, ApiError, clientIp } from "@/lib/api";
import { BusinessSettings, Estimate, Invoice, InvoiceItem } from "@/models";
import { findOwned, reserveNumber, serializeDocument } from "@/lib/server/documents";
import { fromIsoDate, toIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

/** Creates a draft invoice from an estimate and links the two. */
export const POST = authed(async (req, { auth, params }) => {
  const estimate = await findOwned(Estimate, auth.businessId, params.id, "Estimate");
  if (estimate.status === "converted" && estimate.convertedInvoice) {
    throw new ApiError(409, "This estimate was already converted");
  }
  const settings = await BusinessSettings.findOne({ business: auth.businessId }).lean();
  const number = await reserveNumber(auth.businessId, "invoice");
  const today = fromIsoDate(toIsoDate(new Date()));
  const days = settings?.defaultPaymentTermsDays ?? 15;
  const src = estimate.toObject();

  const invoice = await Invoice.create({
    business: auth.businessId,
    customer: src.customer,
    number,
    status: "draft",
    issueDate: today,
    dueDate: new Date(today.getTime() + days * 86_400_000),
    paymentTerms: days ? `Net ${days}` : "Due on receipt",
    reference: src.reference || src.number,
    currency: src.currency,
    from: src.from,
    billTo: src.billTo,
    taxRates: src.taxRates,
    shipping: src.shipping,
    otherCharges: src.otherCharges,
    otherChargesLabel: src.otherChargesLabel,
    notes: src.notes,
    terms: src.terms,
    paymentInfo: src.paymentInfo || settings?.paymentInfo || "",
    design: { ...src.design, title: "Invoice" },
    totals: src.totals,
    itemCount: src.itemCount,
    amountPaid: 0,
    amountDue: src.totals?.grandTotal ?? 0,
    fromEstimate: estimate._id,
  });
  const items = await InvoiceItem.find({ business: auth.businessId, document: estimate._id }).lean();
  if (items.length) {
    await InvoiceItem.insertMany(
      items.map(({ _id, ...i }) => (void _id, { ...i, documentType: "invoice", document: invoice._id })),
    );
  }
  estimate.status = "converted";
  estimate.convertedInvoice = invoice._id;
  await estimate.save();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "estimate.converted",
    entityType: "estimate",
    entityId: estimate._id,
    summary: `Converted ${estimate.number} to invoice ${number}`,
    ip: clientIp(req),
  });
  return serializeDocument(invoice.toObject());
});
