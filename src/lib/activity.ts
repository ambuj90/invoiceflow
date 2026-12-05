import "server-only";
import type { Types } from "mongoose";
import { ActivityLog } from "@/models";

/** Best-effort audit trail; a logging failure never breaks the request. */
export async function logActivity(entry: {
  businessId: string;
  userId?: string;
  action: string;
  entityType: string;
  entityId?: Types.ObjectId | string;
  summary: string;
  ip?: string;
}) {
  try {
    await ActivityLog.create({
      business: entry.businessId,
      user: entry.userId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      summary: entry.summary.slice(0, 300),
      ip: entry.ip ?? "",
    });
  } catch (err) {
    console.warn("[activity] could not record", entry.action, err);
  }
}
