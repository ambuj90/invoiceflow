import { authed } from "@/lib/api";
import { ActivityLog } from "@/models";
import { objectId } from "@/lib/validation";
import { clean } from "@/lib/server/serialize";

export const GET = authed(async (req, { auth }) => {
  const entity = req.nextUrl.searchParams.get("entity") ?? "";
  const filter: Record<string, unknown> = { business: auth.businessId };
  if (objectId.safeParse(entity).success) filter.entityId = entity;
  const rows = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(30).select("-ip").lean();
  return rows.map((r) => clean(r));
});
