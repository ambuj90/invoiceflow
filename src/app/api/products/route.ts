import { authed, parseBody, clientIp } from "@/lib/api";
import { productSchema, escapeRegex } from "@/lib/validation";
import { Product } from "@/models";
import { clean } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

const SORTS: Record<string, Record<string, 1 | -1>> = {
  name: { name: 1 },
  price: { price: 1 },
  "-price": { price: -1 },
  recent: { createdAt: -1 },
};

export const GET = authed(async (req, { auth }) => {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const category = (sp.get("category") ?? "").trim();
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(200, Math.max(1, Number(sp.get("limit")) || 50));

  const filter: Record<string, unknown> = { business: auth.businessId };
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: rx }, { sku: rx }, { description: rx }];
  }
  if (category) filter.category = category;

  const [items, total, categories] = await Promise.all([
    Product.find(filter)
      .sort({ ...(SORTS[sp.get("sort") ?? "name"] ?? SORTS.name), _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    Product.distinct("category", { business: auth.businessId }),
  ]);
  return {
    items: items.map((p) => clean(p)),
    total,
    page,
    limit,
    categories: categories.filter(Boolean).sort(),
  };
});

export const POST = authed(async (req, { auth }) => {
  const data = await parseBody(req, productSchema);
  const product = await Product.create({ ...data, business: auth.businessId });
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "product.created",
    entityType: "product",
    entityId: product._id,
    summary: `Added ${product.name}`,
    ip: clientIp(req),
  });
  return clean(product.toObject());
});
