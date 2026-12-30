import { open, ApiError } from "@/lib/api";
import { getAuth, startSession } from "@/lib/auth/session";
import { isDemoEmail } from "@/lib/demo-email";
import { DEMO_EMAIL, demoLoginEnabled } from "@/lib/server/demo";
import { createPrivateDemo } from "@/lib/server/demo-seed";

export const maxDuration = 60;

/**
 * Opens a fresh copy of the fictional business that only this visitor can see.
 * Disabled unless DEMO_LOGIN_ENABLED=true. Copies are deleted after a day.
 */
export const POST = open(async () => {
  if (!demoLoginEnabled()) throw new ApiError(404, "Demo sign-in is turned off");
  const current = await getAuth();
  // Someone who already has a private copy goes back to it.
  if (current && isDemoEmail(current.email) && current.email !== DEMO_EMAIL) return { ok: true };
  const user = await createPrivateDemo();
  if (!user) throw new ApiError(503, "The demo is busy right now. Try again later or create a free account.");
  await startSession({ id: String(user._id), businessId: String(user.business), sessionVersion: 0 });
  return { ok: true };
});
