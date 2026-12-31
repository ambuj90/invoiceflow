import { open, parseBody, ApiError, clientIp } from "@/lib/api";
import { resetSchema } from "@/lib/validation";
import { hashPassword, hashToken } from "@/lib/auth/password";
import { endSession } from "@/lib/auth/session";
import { User } from "@/models";
import { logActivity } from "@/lib/activity";

export const POST = open(async (req) => {
  const { token, password } = await parseBody(req, resetSchema);
  const user = await User.findOne({
    resetTokenHash: hashToken(token),
    resetTokenExpires: { $gt: new Date() },
  }).select("+resetTokenHash +resetTokenExpires +failedLogins +lockUntil");
  if (!user) throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");

  user.passwordHash = await hashPassword(password);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  user.failedLogins = 0;
  user.lockUntil = undefined; // a locked-out person can sign in with the new password at once
  user.sessionVersion = (user.sessionVersion ?? 0) + 1; // signs out every existing session
  await user.save();
  await endSession(); // whoever was signed in here (often the demo) makes room for this account
  await logActivity({
    businessId: String(user.business),
    userId: String(user._id),
    action: "auth.password_reset",
    entityType: "user",
    entityId: user._id,
    summary: "Password was reset",
    ip: clientIp(req),
  });
  return { ok: true };
});
