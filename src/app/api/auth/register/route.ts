import { after } from "next/server";
import { open, parseBody, ApiError, clientIp } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { createBusinessWithDefaults } from "@/lib/server/onboarding";
import { User } from "@/models";
import { logActivity } from "@/lib/activity";
import { contactFields } from "@/lib/contact";
import { notifyOwner } from "@/lib/server/notify";

/** More sign-ups than this in ten minutes is a script, not customers: stop the messages, keep the accounts. */
const MAX_ALERTS = 20;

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
    contact: contactFields(data),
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
  after(async () => {
    const recent = await User.countDocuments({ createdAt: { $gt: new Date(Date.now() - 600_000) }, email: { $not: /@invoiceflow\.app$/ } });
    if (recent > MAX_ALERTS) return;
    await notifyOwner(
      [
        "InvoiceFlow पर नया account 🎉",
        `नाम: ${data.name}`,
        `दुकान/काम: ${data.businessName}`,
        `Email: ${email}`,
        data.contactOk ? `WhatsApp: ${data.phone || "नहीं दिया"}` : "",
        data.contactOk ? "संपर्क की अनुमति: हाँ" : "संपर्क की अनुमति: नहीं, message मत भेजिए",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  });
  return { ok: true };
});
