import { open, ApiError } from "@/lib/api";
import { startSession } from "@/lib/auth/session";
import { User } from "@/models";
import { DEMO_EMAIL, demoLoginEnabled } from "@/lib/server/demo";

/** One-click sign-in to the seeded demo account. Disabled unless DEMO_LOGIN_ENABLED=true. */
export const POST = open(async () => {
  if (!demoLoginEnabled()) throw new ApiError(404, "Demo sign-in is turned off");
  const user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) throw new ApiError(404, "Demo data isn't loaded yet. Run `npm run seed` first.");
  await startSession({ id: String(user._id), businessId: String(user.business), sessionVersion: user.sessionVersion ?? 0 });
  return { ok: true };
});
