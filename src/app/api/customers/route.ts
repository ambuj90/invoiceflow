import type { PipelineStage } from "mongoose";
import { Types } from "mongoose";
import { authed, parseBody, clientIp } from "@/lib/api";
import { customerSchema, escapeRegex } from "@/lib/validation";
import { Customer } from "@/models";
import { clean } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

const SORTS: Record<string, Record<string, 1 | -1>> = {
  name: { name: 1 },
  "-name": { name: -1 },
  billed: { "stats.billed": -1 },
  outstanding: { "stats.outstanding": -1 },
  recent: { "stats.lastInvoice": -1 },
  created: { createdAt: -1 },
};

/** Customer list with invoice totals worked out in the same query. */
export const GET = authed(async (req, { auth }) => {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const filter = sp.get("filter") ?? "all"; // all | outstanding | none
  const sort = SORTS[sp.get("sort") ?? "name"] ?? SORTS.name;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 20));
  const business = new Types.ObjectId(auth.businessId);

  const match: Record<string, unknown> = { business };
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    match.$or = [{ name: rx }, { company: rx }, { email: rx }, { phone: rx }];
  }

  const pipeline: PipelineStage[] = [
    { $match: match },
    {
      $lookup: {
        from: "invoices",
        let: { cid: "$_id" },
        pipeline: [
          { $match: { $expr: { $and: [{ $eq: ["$customer", "$$cid"] }, { $eq: ["$business", business] }] } } },
          { $match: { status: { $nin: ["draft", "cancelled"] } } },
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              billed: { $sum: "$totals.grandTotal" },
              outstanding: { $sum: "$amountDue" },
              lastInvoice: { $max: "$issueDate" },
            },
          },
        ],
        as: "agg",
      },
    },
    {
      $addFields: {
        stats: {
          invoices: { $ifNull: [{ $first: "$agg.count" }, 0] },
          billed: { $ifNull: [{ $first: "$agg.billed" }, 0] },
          outstanding: { $ifNull: [{ $first: "$agg.outstanding" }, 0] },
          lastInvoice: { $first: "$agg.lastInvoice" },
        },
      },
    },
    { $project: { agg: 0 } },
  ];
  if (filter === "outstanding") pipeline.push({ $match: { "stats.outstanding": { $gt: 0 } } });
  if (filter === "none") pipeline.push({ $match: { "stats.invoices": 0 } });
  pipeline.push({
    $facet: {
      items: [{ $sort: { ...sort, _id: 1 } }, { $skip: (page - 1) * limit }, { $limit: limit }],
      total: [{ $count: "n" }],
    },
  });

  const [result] = await Customer.aggregate<{ items: Record<string, unknown>[]; total: { n: number }[] }>(pipeline);
  return {
    items: result.items.map((c) => clean(c)),
    total: result.total[0]?.n ?? 0,
    page,
    limit,
  };
});

export const POST = authed(async (req, { auth }) => {
  const data = await parseBody(req, customerSchema);
  const customer = await Customer.create({ ...data, business: auth.businessId });
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "customer.created",
    entityType: "customer",
    entityId: customer._id,
    summary: `Added customer ${customer.name}`,
    ip: clientIp(req),
  });
  return clean(customer.toObject());
});
