import { authed, clientIp } from "@/lib/api";
import { Invoice, InvoiceItem, BusinessSettings } from "@/models";
import { findOwned, reserveNumber, serializeDocument } from "@/lib/server/documents";
import { fromIsoDate, toIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

/** Copies an invoice as a new draft dated today, with no payments or share link. */
export const POST = authed(async (req, { auth, params }) => {
  const source = await findOwned(Invoice, auth.businessId, params.id, "Invoice");
  const settings = await BusinessSettings.findOne({ business: auth.businessId }).lean();
  const number = await reserveNumber(auth.businessId, "invoice");
  const today = fromIsoDate(toIsoDate(new Date()));
  const termDays = settings?.defaultPaymentTermsDays ?? 15;

  const { _id: _sid, createdAt: _c, updatedAt: _u, ...rest } = source.toObject();
  void _sid; void _c; void _u;
  const copy = await Invoice.create({
    ...rest,
    number,
    status: "draft",
    issueDate: today,
    dueDate: new Date(today.getTime() + termDays * 86_400_000),
    amountPaid: 0,
    amountDue: source.totals?.grandTotal ?? 0,
    shareToken: undefined,
    sentAt: undefined,
    viewedAt: undefined,
    paidAt: undefined,
    fromEstimate: undefined,
  });
  const items = await InvoiceItem.find({ business: auth.businessId, document: source._id }).lean();
  if (items.length) {
    await InvoiceItem.insertMany(items.map(({ _id, ...i }) => (void _id, { ...i, document: copy._id })));
  }
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "invoice.duplicated",
    entityType: "invoice",
    entityId: copy._id,
    summary: `Duplicated ${source.number} as ${number}`,
    ip: clientIp(req),
  });
  return serializeDocument(copy.toObject());
});
