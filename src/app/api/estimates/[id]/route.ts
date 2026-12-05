import { authed, parseBody, ApiError, clientIp } from "@/lib/api";
import { estimateSchema } from "@/lib/validation";
import type { EstimateStatus } from "@/lib/status";
import { Estimate, InvoiceItem } from "@/models";
import { buildDocument, findOwned, loadItems, replaceItems, serializeDocument } from "@/lib/server/documents";
import { fromIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

export const GET = authed(async (_req, { auth, params }) => {
  const estimate = await findOwned(Estimate, auth.businessId, params.id, "Estimate");
  const items = await loadItems(auth.businessId, estimate._id);
  return { ...serializeDocument(estimate.toObject()), items };
});

export const PUT = authed(async (req, { auth, params }) => {
  const data = await parseBody(req, estimateSchema);
  const estimate = await findOwned(Estimate, auth.businessId, params.id, "Estimate");
  if (estimate.status === "converted") throw new ApiError(409, "This estimate has been converted to an invoice and can't be edited");
  const { fields, items } = await buildDocument(auth.businessId, data);
  estimate.set({ ...fields, number: data.number || estimate.number, expiryDate: fromIsoDate(data.expiryDate) });
  if (data.status && data.status !== "converted") estimate.status = data.status as EstimateStatus;
  await estimate.save();
  await replaceItems(auth.businessId, "estimate", estimate._id, items);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "estimate.updated",
    entityType: "estimate",
    entityId: estimate._id,
    summary: `Updated estimate ${estimate.number}`,
    ip: clientIp(req),
  });
  return serializeDocument(estimate.toObject());
});

export const DELETE = authed(async (req, { auth, params }) => {
  const estimate = await findOwned(Estimate, auth.businessId, params.id, "Estimate");
  await InvoiceItem.deleteMany({ business: auth.businessId, document: estimate._id });
  await estimate.deleteOne();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "estimate.deleted",
    entityType: "estimate",
    entityId: estimate._id,
    summary: `Deleted estimate ${estimate.number}`,
    ip: clientIp(req),
  });
  return { ok: true };
});
