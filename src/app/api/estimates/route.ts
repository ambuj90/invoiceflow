import { Types } from "mongoose";
import { authed, parseBody, clientIp } from "@/lib/api";
import { estimateSchema, escapeRegex, objectId } from "@/lib/validation";
import { ESTIMATE_STATUSES } from "@/lib/status";
import { Estimate } from "@/models";
import { buildDocument, replaceItems, reserveNumber, serializeDocument } from "@/lib/server/documents";
import { fromIsoDate, toIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

/** Sent estimates past their expiry date become expired. */
async function markExpired(businessId: string) {
  await Estimate.updateMany(
    { business: businessId, status: "sent", expiryDate: { $lt: fromIsoDate(toIsoDate(new Date())) } },
    { $set: { status: "expired" } },
  );
}

export const GET = authed(async (req, { auth }) => {
  await markExpired(auth.businessId);
  const sp = req.nextUrl.searchParams;
  const filter: Record<string, unknown> = { business: new Types.ObjectId(auth.businessId) };
  const q = (sp.get("q") ?? "").trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ number: rx }, { "billTo.name": rx }, { "billTo.company": rx }, { reference: rx }];
  }
  const status = sp.get("status") ?? "";
  if ((ESTIMATE_STATUSES as readonly string[]).includes(status)) filter.status = status;
  const customer = sp.get("customer") ?? "";
  if (objectId.safeParse(customer).success) filter.customer = new Types.ObjectId(customer);
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 15));
  const sort: Record<string, 1 | -1> = sp.get("sort") === "amount" ? { "totals.grandTotal": -1 } : { issueDate: -1, number: -1 };

  const [items, total] = await Promise.all([
    Estimate.find(filter)
      .select("number status customer billTo.name billTo.company issueDate expiryDate currency totals.grandTotal convertedInvoice")
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Estimate.countDocuments(filter),
  ]);
  return { items: items.map((e) => serializeDocument(e)), total, page, limit };
});

export const POST = authed(async (req, { auth }) => {
  const data = await parseBody(req, estimateSchema);
  const { fields, items } = await buildDocument(auth.businessId, data);
  const number = data.number || (await reserveNumber(auth.businessId, "estimate"));
  const estimate = await Estimate.create({
    ...fields,
    business: auth.businessId,
    number,
    status: data.status === "sent" ? "sent" : "draft",
    expiryDate: fromIsoDate(data.expiryDate),
  });
  await replaceItems(auth.businessId, "estimate", estimate._id, items);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "estimate.created",
    entityType: "estimate",
    entityId: estimate._id,
    summary: `Created estimate ${number}`,
    ip: clientIp(req),
  });
  return serializeDocument(estimate.toObject());
});
