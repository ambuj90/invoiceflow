import { open, parseBody, clientIp } from "@/lib/api";
import { forgotSchema } from "@/lib/validation";
import { createResetToken } from "@/lib/auth/password";
import { User } from "@/models";
import { logActivity } from "@/lib/activity";
import { mailEnabled, sendMail } from "@/lib/server/mail";

const RESET_MINUTES = 30;

/**
 * Always answers the same way so the form can't be used to discover which
 * emails have accounts. In development the link is returned in the response;
 * in production it is only ever emailed, never logged.
 */
export const POST = open(async (req) => {
  const { email } = await parseBody(req, forgotSchema);
  const dev = process.env.NODE_ENV !== "production";
  if (!dev && !mailEnabled()) return { ok: true, mailOff: true };
  const user = await User.findOne({ email: email.toLowerCase() });
  let devLink: string | undefined;

  if (user) {
    const { token, hash } = createResetToken();
    user.resetTokenHash = hash;
    user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60_000);
    await user.save();
    const base = process.env.APP_URL || new URL(req.url).origin;
    const link = `${base}/reset-password?token=${token}`;
    if (dev) devLink = link;
    if (mailEnabled()) {
      await sendMail(
        user.email,
        "Reset your InvoiceFlow password",
        `Open this link to choose a new password. It works for ${RESET_MINUTES} minutes.\n\n${link}\n\nIf you didn't ask for this, ignore this email.`,
      ).catch((err) => console.error("[auth] reset email failed:", err instanceof Error ? err.message : err));
    }
    await logActivity({
      businessId: String(user.business),
      userId: String(user._id),
      action: "auth.reset_requested",
      entityType: "user",
      entityId: user._id,
      summary: "Password reset requested",
      ip: clientIp(req),
    });
  }

  return { ok: true, devLink };
});
