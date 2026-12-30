import { open, parseBody, ApiError, clientIp } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { verifyPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { User } from "@/models";
import { SEEDED_EMAILS } from "@/lib/server/demo";
import { logActivity } from "@/lib/activity";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export const POST = open(async (req) => {
  const { email, password } = await parseBody(req, loginSchema);
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash +failedLogins +lockUntil");
  const invalid = new ApiError(401, "Email or password is incorrect");
  // The seeded accounts have a published password, so it only works in development.
  if (!user || (process.env.NODE_ENV === "production" && SEEDED_EMAILS.includes(user.email))) throw invalid;

  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new ApiError(429, "Too many failed attempts. Try again in a few minutes or reset your password.");
  }

  if (!(await verifyPassword(password, user.passwordHash))) {
    user.failedLogins = (user.failedLogins ?? 0) + 1;
    if (user.failedLogins >= MAX_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60_000);
      user.failedLogins = 0;
    }
    await user.save();
    throw invalid;
  }

  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  await startSession({ id: String(user._id), businessId: String(user.business), sessionVersion: user.sessionVersion ?? 0 });
  await logActivity({
    businessId: String(user.business),
    userId: String(user._id),
    action: "auth.login",
    entityType: "user",
    entityId: user._id,
    summary: `${user.name} signed in`,
    ip: clientIp(req),
  });
  return { ok: true };
});
