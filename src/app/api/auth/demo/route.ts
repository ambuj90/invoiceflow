import { open, ApiError } from "@/lib/api";
import { startSession } from "@/lib/auth/session";
import { User } from "@/models";
import { DEMO_EMAIL, DEMO_NAME, demoLoginEnabled } from "@/lib/server/demo";
import { seedDemoData } from "@/lib/server/demo-seed";

// Loading the demo data the first time can take a little while.
export const maxDuration = 60;

let seeding: Promise<unknown> | null = null;

/**
 * One-click sign-in to the fictional demo account. Disabled unless
 * DEMO_LOGIN_ENABLED=true. If the demo data isn't in the database yet, it is
 * created on the first click.
 */
export const POST = open(async () => {
  if (!demoLoginEnabled()) throw new ApiError(404, "Demo sign-in is turned off");
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    seeding ??= seedDemoData().finally(() => {
      seeding = null;
    });
    await seeding;
    user = await User.findOne({ email: DEMO_EMAIL });
    if (!user) throw new ApiError(500, "Couldn't create the demo data. Try again.");
  }
  // Keep the demo account's display name in step with DEMO_NAME on existing databases.
  if (user.name !== DEMO_NAME) {
    user.name = DEMO_NAME;
    await user.save();
  }
  await startSession({ id: String(user._id), businessId: String(user.business), sessionVersion: user.sessionVersion ?? 0 });
  return { ok: true };
});
