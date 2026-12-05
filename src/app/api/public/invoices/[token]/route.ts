import { open, notFound } from "@/lib/api";
import { Business, Invoice } from "@/models";
import { loadItems, serializeDocument } from "@/lib/server/documents";

const TOKEN = /^[A-Za-z0-9_-]{20,40}$/;

/** Read-only invoice for whoever holds the share link. Opening it marks a sent invoice as viewed. */
export const GET = open(async (_req, { params }) => {
  if (!TOKEN.test(params.token)) throw notFound("Invoice");
  const invoice = await Invoice.findOne({ shareToken: params.token, status: { $nin: ["draft", "cancelled"] } });
  if (!invoice) throw notFound("Invoice");
  if (invoice.status === "sent") {
    invoice.status = "viewed";
    invoice.viewedAt = new Date();
    await invoice.save();
  }
  const [items, business] = await Promise.all([
    loadItems(String(invoice.business), invoice._id),
    Business.findById(invoice.business).select("+logo").lean(),
  ]);
  const doc = serializeDocument(invoice.toObject());
  // Never leak internal ids to the public page.
  delete doc.business;
  delete doc.customer;
  delete doc.customerId;
  return { ...doc, items: items.map(({ productId: _pid, ...i }) => (void _pid, i)), logo: business?.logo ?? "" };
});
