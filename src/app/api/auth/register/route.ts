import { open, parseBody, ApiError, clientIp } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { createBusinessWithDefaults } from "@/lib/server/onboarding";
import { User } from "@/models";
import { logActivity } from "@/lib/activity";

export const POST = open(async (req) => {
  const data = await parseBody(req, registerSchema);
  const email = data.email.toLowerCase();
  if (await User.exists({ email })) {
    throw new ApiError(409, "An account with this email already exists", { email: "Already registered — try signing in" });
  }
  const passwordHash = await hashPassword(data.password);
  const { user, business } = await createBusinessWithDefaults({
    name: data.name,
    email,
    passwordHash,
    businessName: data.businessName,
  });
  await startSession({ id: String(user._id), businessId: String(business._id), sessionVersion: 0 });
  await logActivity({
    businessId: String(business._id),
    userId: String(user._id),
    action: "auth.registered",
    entityType: "user",
    entityId: user._id,
    summary: `${data.name} created the account`,
    ip: clientIp(req),
  });
  return { ok: true };
});
