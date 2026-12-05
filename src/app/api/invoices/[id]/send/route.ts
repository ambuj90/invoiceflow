import { randomBytes } from "node:crypto";
import { authed, clientIp } from "@/lib/api";
import { Invoice } from "@/models";
import { findOwned, syncInvoicePayments } from "@/lib/server/documents";
import { logActivity } from "@/lib/activity";

/**
 * Creates (or returns) the invoice's private share link and marks a draft as
 * sent. Email delivery isn't built in: the app hands the link to the user's
 * mail client or clipboard.
 */
export const POST = authed(async (req, { auth, params }) => {
  const invoice = await findOwned(Invoice, auth.businessId, params.id, "Invoice");
  const markSent = req.nextUrl.searchParams.get("mark") !== "0";
  invoice.shareToken ??= randomBytes(18).toString("base64url");
  if (markSent && invoice.status === "draft") {
    invoice.status = "sent";
    invoice.sentAt = new Date();
  }
  await invoice.save();
  if (markSent) await syncInvoicePayments(auth.businessId, invoice._id);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: markSent ? "invoice.sent" : "invoice.link_created",
    entityType: "invoice",
    entityId: invoice._id,
    summary: markSent ? `Sent invoice ${invoice.number}` : `Created a share link for ${invoice.number}`,
    ip: clientIp(req),
  });
  const base = process.env.APP_URL || req.nextUrl.origin;
  return { url: `${base}/i/${invoice.shareToken}`, token: invoice.shareToken };
});
