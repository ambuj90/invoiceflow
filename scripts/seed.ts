/**
 * Loads fictional demo data. Safe to re-run: it only replaces the two demo
 * accounts and never touches other users.
 *
 *   npm run seed
 */
import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { seedDemoData } from "../src/lib/server/demo-seed";
import { DEMO_PASSWORD } from "../src/lib/server/demo";

// Read .env.local / .env like Next.js does (Node 20.12+).
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI (see .env.example) before seeding.");
  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB || undefined });
  console.log("Connected. Seeding demo data…");
  const r = await seedDemoData();
  console.log(`Done: 1 business, ${r.customers} customers, ${r.products} products, ${r.invoices} invoices, ${r.payments} payments, ${r.estimates} estimates.`);
  for (const email of r.accounts) console.log(`Sign in: ${email} / ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
