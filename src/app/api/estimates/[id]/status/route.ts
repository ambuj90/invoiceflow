import { authed, parseBody, ApiError, clientIp } from "@/lib/api";
import { estimateStatusSchema } from "@/lib/validation";
import { STATUS_LABELS } from "@/lib/status";
import { Estimate } from "@/models";
import { findOwned, serializeDocument } from "@/lib/server/documents";
import { logActivity } from "@/lib/activity";

export const PATCH = authed(async (req, { auth, params }) => {
  const { status } = await parseBody(req, estimateStatusSchema);
  const estimate = await findOwned(Estimate, auth.businessId, params.id, "Estimate");
  if (estimate.status === "converted") throw new ApiError(409, "Converted estimates can't change status");
  estimate.status = status;
  await estimate.save();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "estimate.status_changed",
    entityType: "estimate",
    entityId: estimate._id,
    summary: `Marked ${estimate.number} as ${STATUS_LABELS[status].toLowerCase()}`,
    ip: clientIp(req),
  });
  return serializeDocument(estimate.toObject());
});
