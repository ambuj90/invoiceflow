import { authed, ApiError, clientIp } from "@/lib/api";
import { Business } from "@/models";
import { logActivity } from "@/lib/activity";

const MAX_BYTES = 300 * 1024;

/** Identifies the image from its first bytes; the browser-supplied type isn't trusted. */
function sniffImage(bytes: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return "image/webp";
  return null;
}

export const POST = authed(async (req, { auth }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("logo");
  if (!(file instanceof File)) throw new ApiError(400, "Choose an image to upload");
  if (file.size > MAX_BYTES) throw new ApiError(413, "Logo must be 300 KB or smaller");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) throw new ApiError(415, "Use a PNG, JPEG or WebP image");
  const logo = `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
  await Business.updateOne({ _id: auth.businessId }, { $set: { logo } });
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "business.logo_updated",
    entityType: "business",
    entityId: auth.businessId,
    summary: "Uploaded a new logo",
    ip: clientIp(req),
  });
  return { logo };
});

export const DELETE = authed(async (req, { auth }) => {
  await Business.updateOne({ _id: auth.businessId }, { $set: { logo: "" } });
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "business.logo_removed",
    entityType: "business",
    entityId: auth.businessId,
    summary: "Removed the logo",
    ip: clientIp(req),
  });
  return { ok: true };
});
