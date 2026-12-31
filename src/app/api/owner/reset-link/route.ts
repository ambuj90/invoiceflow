import { ApiError, clientIp, open, parseBody } from "@/lib/api";
import { createResetToken } from "@/lib/auth/password";
import { logActivity } from "@/lib/activity";
import { isDemoEmail } from "@/lib/demo-email";
import { isOwner, ownerPageEnabled } from "@/lib/server/owner";
import { SITE_URL } from "@/lib/site";
import { resetLinkSchema } from "@/lib/validation";
import { whatsappUrl } from "@/lib/whatsapp";
import { User } from "@/models";

const HOURS = 2;

/**
 * For someone who can't sign in while reset emails are off. The link comes back only inside a
 * WhatsApp chat with the number saved on that account, so it goes to the person who signed up.
 */
export const POST = open(async (req) => {
  if (!ownerPageEnabled()) throw new ApiError(404, "Not found");
  if (!(await isOwner())) throw new ApiError(403, "पहले key डालकर page खोलिए");
  const { id } = await parseBody(req, resetLinkSchema);
  const user = await User.findById(id);
  if (!user || isDemoEmail(user.email)) throw new ApiError(404, "यह account नहीं मिला");
  if (!user.contactOk || !user.phone) throw new ApiError(400, "इनका number या संपर्क की हाँ नहीं है");

  const { token, hash } = createResetToken();
  user.resetTokenHash = hash;
  user.resetTokenExpires = new Date(Date.now() + HOURS * 3_600_000);
  await user.save();
  await logActivity({
    businessId: String(user.business),
    userId: String(user._id),
    action: "auth.reset_requested",
    entityType: "user",
    entityId: user._id,
    summary: "InvoiceFlow support made a password reset link",
    ip: clientIp(req),
  });
  const text = [
    `नमस्ते ${user.name} जी, InvoiceFlow का नया password इस link से बना लीजिए (link ${HOURS} घंटे चलेगा):`,
    `${SITE_URL}/reset-password?token=${token}`,
    `फिर इसी email से sign in कीजिए: ${user.email}`,
    "यह link किसी और को मत दीजिए।",
  ].join("\n\n");
  return { whatsapp: whatsappUrl(text, user.phone) };
});
