import { authed, parseBody, clientIp } from "@/lib/api";
import { productSchema } from "@/lib/validation";
import { Product } from "@/models";
import { clean } from "@/lib/server/serialize";
import { findOwned } from "@/lib/server/documents";
import { logActivity } from "@/lib/activity";

export const GET = authed(async (_req, { auth, params }) => {
  const product = await findOwned(Product, auth.businessId, params.id, "Product");
  return clean(product.toObject());
});

export const PATCH = authed(async (req, { auth, params }) => {
  const data = await parseBody(req, productSchema);
  const product = await findOwned(Product, auth.businessId, params.id, "Product");
  product.set(data);
  await product.save();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "product.updated",
    entityType: "product",
    entityId: product._id,
    summary: `Updated ${product.name}`,
    ip: clientIp(req),
  });
  return clean(product.toObject());
});

/** Existing invoices keep their own copy of the line, so deleting a product is always safe. */
export const DELETE = authed(async (req, { auth, params }) => {
  const product = await findOwned(Product, auth.businessId, params.id, "Product");
  await product.deleteOne();
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "product.deleted",
    entityType: "product",
    entityId: product._id,
    summary: `Deleted ${product.name}`,
    ip: clientIp(req),
  });
  return { ok: true };
});
