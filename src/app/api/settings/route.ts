import { z } from "zod";
import { authed, parseBody, clientIp } from "@/lib/api";
import { businessSchema, settingsSchema } from "@/lib/validation";
import { Business, BusinessSettings } from "@/models";
import { clean } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";
import { defaultDesign } from "@/lib/templates";

export const GET = authed(async (_req, { auth }) => {
  const [business, settings] = await Promise.all([
    Business.findById(auth.businessId).select("+logo").lean(),
    BusinessSettings.findOneAndUpdate(
      { business: auth.businessId },
      { $setOnInsert: { business: auth.businessId, design: defaultDesign() } },
      { upsert: true, new: true },
    ).lean(),
  ]);
  return { business: business ? clean(business) : null, settings: settings ? clean(settings) : null };
});

const updateSchema = z.object({ business: businessSchema.optional(), settings: settingsSchema.optional() });

export const PUT = authed(async (req, { auth }) => {
  const data = await parseBody(req, updateSchema);
  if (data.business) await Business.updateOne({ _id: auth.businessId }, { $set: data.business });
  if (data.settings) {
    await BusinessSettings.updateOne({ business: auth.businessId }, { $set: data.settings }, { upsert: true });
  }
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "settings.updated",
    entityType: "business",
    entityId: auth.businessId,
    summary: data.business ? "Updated business profile" : "Updated invoice settings",
    ip: clientIp(req),
  });
  const [business, settings] = await Promise.all([
    Business.findById(auth.businessId).select("+logo").lean(),
    BusinessSettings.findOne({ business: auth.businessId }).lean(),
  ]);
  return { business: business ? clean(business) : null, settings: settings ? clean(settings) : null };
});
