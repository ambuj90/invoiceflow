import { open, parseBody, clientIp } from "@/lib/api";
import { forgotSchema } from "@/lib/validation";
import { createResetToken } from "@/lib/auth/password";
import { User } from "@/models";
import { logActivity } from "@/lib/activity";

const RESET_MINUTES = 30;

/**
 * Always answers the same way so the form can't be used to discover which
 * emails have accounts. No email provider is wired up yet: the reset link is
 * written to the server log, and returned in the response in development.
 */
export const POST = open(async (req) => {
  const { email } = await parseBody(req, forgotSchema);
  const user = await User.findOne({ email: email.toLowerCase() });
  let devLink: string | undefined;

  if (user) {
    const { token, hash } = createResetToken();
    user.resetTokenHash = hash;
    user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60_000);
    await user.save();
    const base = process.env.APP_URL || new URL(req.url).origin;
    const link = `${base}/reset-password?token=${token}`;
    console.info(`[auth] password reset link for ${user.email}: ${link}`);
    if (process.env.NODE_ENV !== "production") devLink = link;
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
