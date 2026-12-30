import { authed, parseBody, ApiError } from "@/lib/api";
import { contactSchema } from "@/lib/validation";
import { isDemoEmail } from "@/lib/demo-email";
import { User } from "@/models";
import { contactFields } from "@/lib/contact";

export const GET = authed(async (_req, { auth }) => {
  const user = await User.findById(auth.userId).select("phone contactOk").lean();
  return { phone: user?.phone ?? "", contactOk: user?.contactOk ?? false };
});

/** Changes or withdraws the permission to contact this person. */
export const PUT = authed(async (req, { auth }) => {
  if (isDemoEmail(auth.email)) throw new ApiError(403, "This isn't available in the demo");
  const fields = contactFields(await parseBody(req, contactSchema));
  await User.updateOne({ _id: auth.userId }, { $set: fields });
  return { phone: fields.phone, contactOk: fields.contactOk };
});
