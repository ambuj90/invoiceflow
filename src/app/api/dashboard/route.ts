import { Types } from "mongoose";
import { authed } from "@/lib/api";
import { BusinessSettings, Customer, Invoice, Payment } from "@/models";
import { markOverdue, serializeDocument } from "@/lib/server/documents";
import { clean, fromIsoDate, toIsoDate } from "@/lib/server/serialize";

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Dashboard figures. Money totals use the business's default currency only;
 * invoices in other currencies are counted separately rather than mixed in.
 */
export const GET = authed(async (_req, { auth }) => {
  await markOverdue(auth.businessId);
  const business = new Types.ObjectId(auth.businessId);
  const settings = await BusinessSettings.findOne({ business }).select("defaultCurrency").lean();
  const currency = settings?.defaultCurrency ?? "INR";
  const today = fromIsoDate(toIsoDate(new Date()));
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1));
  const live = { business, currency, status: { $nin: ["draft", "cancelled"] } };

  const [statusCounts, money, billedByMonth, collectedByMonth, recentInvoices, recentCustomers, otherCurrencies] =
    await Promise.all([
      Invoice.aggregate<{ _id: string; n: number; amount: number }>([
        { $match: { business } },
        { $group: { _id: "$status", n: { $sum: 1 }, amount: { $sum: "$totals.grandTotal" } } },
      ]),
      Invoice.aggregate<{ billed: number; paid: number; due: number; overdue: number }>([
        { $match: live },
        {
          $group: {
            _id: null,
            billed: { $sum: "$totals.grandTotal" },
            paid: { $sum: "$amountPaid" },
            due: { $sum: "$amountDue" },
            overdue: { $sum: { $cond: [{ $lt: ["$dueDate", today] }, "$amountDue", 0] } },
          },
        },
      ]),
      Invoice.aggregate<{ _id: string; amount: number }>([
        { $match: { ...live, issueDate: { $gte: start } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$issueDate" } }, amount: { $sum: "$totals.grandTotal" } } },
      ]),
      Payment.aggregate<{ _id: string; amount: number }>([
        { $match: { business, currency, date: { $gte: start } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$date" } }, amount: { $sum: "$amount" } } },
      ]),
      Invoice.find({ business })
        .sort({ issueDate: -1, number: -1 })
        .limit(6)
        .select("number status billTo.name billTo.company issueDate dueDate currency totals.grandTotal amountDue")
        .lean(),
      Customer.find({ business }).sort({ createdAt: -1 }).limit(5).select("name company email createdAt").lean(),
      Invoice.aggregate<{ _id: string; n: number }>([
        { $match: { business, currency: { $ne: currency }, status: { $nin: ["draft", "cancelled"] } } },
        { $group: { _id: "$currency", n: { $sum: 1 } } },
      ]),
    ]);

  const counts = Object.fromEntries(statusCounts.map((s) => [s._id, s.n])) as Record<string, number>;
  const m = money[0] ?? { billed: 0, paid: 0, due: 0, overdue: 0 };
  const billedMap = new Map(billedByMonth.map((b) => [b._id, b.amount]));
  const collectedMap = new Map(collectedByMonth.map((b) => [b._id, b.amount]));
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    const key = d.toISOString().slice(0, 7);
    return { month: key, billed: round(billedMap.get(key) ?? 0), collected: round(collectedMap.get(key) ?? 0) };
  });

  return {
    currency,
    counts: {
      total: statusCounts.reduce((s, c) => s + c.n, 0),
      draft: counts.draft ?? 0,
      sent: (counts.sent ?? 0) + (counts.viewed ?? 0),
      partiallyPaid: counts.partially_paid ?? 0,
      paid: counts.paid ?? 0,
      overdue: counts.overdue ?? 0,
      cancelled: counts.cancelled ?? 0,
    },
    statusBreakdown: statusCounts.map((s) => ({ status: s._id, count: s.n, amount: round(s.amount) })),
    money: {
      billed: round(m.billed),
      paid: round(m.paid),
      outstanding: round(m.due - m.overdue),
      overdue: round(m.overdue),
    },
    months,
    recentInvoices: recentInvoices.map((i) => serializeDocument(i)),
    recentCustomers: recentCustomers.map((c) => clean(c)),
    otherCurrencies: otherCurrencies.map((c) => ({ currency: c._id, count: c.n })),
  };
});
