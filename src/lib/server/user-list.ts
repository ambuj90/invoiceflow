import "server-only";
import { Business, Invoice, User } from "@/models";
import { PRIVATE_DEMO_EMAIL, SEEDED_EMAILS } from "./demo";

export interface UserRow {
  id: string;
  name: string;
  business: string;
  email: string;
  phone: string;
  contactOk: boolean;
  joined: Date;
  bills: number;
  lastBill?: Date;
}

/** Real accounts, newest first, with how many bills each has made. Never reads what is on a bill. */
export async function listUsers(limit = 300) {
  const real = { $and: [{ email: { $not: PRIVATE_DEMO_EMAIL } }, { email: { $nin: SEEDED_EMAILS } }] };
  const [users, total, openDemos] = await Promise.all([
    User.find(real).select("name email phone contactOk business createdAt").sort({ createdAt: -1 }).limit(limit).lean(),
    User.countDocuments(real),
    User.countDocuments({ email: PRIVATE_DEMO_EMAIL }),
  ]);
  const ids = users.map((u) => u.business);
  const [businesses, counts] = await Promise.all([
    Business.find({ _id: { $in: ids } }).select("name").lean(),
    Invoice.aggregate<{ _id: unknown; n: number; last: Date }>([
      { $match: { business: { $in: ids } } },
      { $group: { _id: "$business", n: { $sum: 1 }, last: { $max: "$createdAt" } } },
    ]),
  ]);
  const nameOf = new Map(businesses.map((b) => [String(b._id), b.name]));
  const billsOf = new Map(counts.map((c) => [String(c._id), c]));
  const rows: UserRow[] = users.map((u) => {
    const bills = billsOf.get(String(u.business));
    return {
      id: String(u._id),
      name: u.name,
      business: nameOf.get(String(u.business)) ?? "",
      email: u.email,
      phone: u.phone ?? "",
      contactOk: u.contactOk ?? false,
      joined: u.createdAt,
      bills: bills?.n ?? 0,
      lastBill: bills?.last,
    };
  });
  return { rows, total, openDemos };
}
