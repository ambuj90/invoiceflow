import { Types } from "mongoose";
import { authed, parseBody, clientIp } from "@/lib/api";
import { invoiceSchema, escapeRegex, objectId } from "@/lib/validation";
import { INVOICE_STATUSES } from "@/lib/status";
import { Invoice } from "@/models";
import { buildDocument, markOverdue, replaceItems, reserveNumber, serializeDocument } from "@/lib/server/documents";
import { fromIsoDate } from "@/lib/server/serialize";
import { logActivity } from "@/lib/activity";

const SORTS: Record<string, Record<string, 1 | -1>> = {
  date: { issueDate: -1, number: -1 },
  "-date": { issueDate: 1, number: 1 },
  due: { dueDate: 1 },
  amount: { "totals.grandTotal": -1 },
  "-amount": { "totals.grandTotal": 1 },
  number: { number: -1 },
};

const LIST_FIELDS = "number status customer billTo.name billTo.company issueDate dueDate currency totals.grandTotal amountPaid amountDue shareToken createdAt";

export const GET = authed(async (req, { auth }) => {
  await markOverdue(auth.businessId);
  const sp = req.nextUrl.searchParams;
  const business = new Types.ObjectId(auth.businessId);
  const filter: Record<string, unknown> = { business };

  const q = (sp.get("q") ?? "").trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ number: rx }, { "billTo.name": rx }, { "billTo.company": rx }, { reference: rx }];
  }
  const statuses = (sp.get("status") ?? "").split(",").filter((s) => (INVOICE_STATUSES as readonly string[]).includes(s));
  if (statuses.length) filter.status = { $in: statuses };
  const customer = sp.get("customer") ?? "";
  if (objectId.safeParse(customer).success) filter.customer = new Types.ObjectId(customer);
  const from = sp.get("from");
  const to = sp.get("to");
  if ((from && /^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && /^\d{4}-\d{2}-\d{2}$/.test(to))) {
    filter.issueDate = {
      ...(from ? { $gte: fromIsoDate(from) } : {}),
      ...(to ? { $lte: fromIsoDate(to) } : {}),
    };
  }

  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 15));
  const sort = SORTS[sp.get("sort") ?? "date"] ?? SORTS.date;

  // Status counts ignore the status filter so the tabs always show every bucket.
  const { status: _ignored, ...countFilter } = filter;
  void _ignored;
  const [items, total, counts] = await Promise.all([
    Invoice.find(filter).select(LIST_FIELDS).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Invoice.countDocuments(filter),
    Invoice.aggregate<{ _id: string; n: number }>([{ $match: countFilter }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);

  return {
    items: items.map((i) => serializeDocument(i)),
    total,
    page,
    limit,
    counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
  };
});

export const POST = authed(async (req, { auth }) => {
  const data = await parseBody(req, invoiceSchema);
  const { fields, items } = await buildDocument(auth.businessId, data);
  const number = data.number || (await reserveNumber(auth.businessId, "invoice"));
  const status = data.status === "sent" ? "sent" : "draft";
  const invoice = await Invoice.create({
    ...fields,
    business: auth.businessId,
    number,
    status,
    dueDate: fromIsoDate(data.dueDate),
    paymentTerms: data.paymentTerms,
    amountPaid: 0,
    amountDue: fields.totals.grandTotal,
    sentAt: status === "sent" ? new Date() : undefined,
  });
  await replaceItems(auth.businessId, "invoice", invoice._id, items);
  await logActivity({
    businessId: auth.businessId,
    userId: auth.userId,
    action: "invoice.created",
    entityType: "invoice",
    entityId: invoice._id,
    summary: `Created invoice ${number}`,
    ip: clientIp(req),
  });
  return serializeDocument(invoice.toObject());
});
