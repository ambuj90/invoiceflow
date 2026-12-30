/**
 * Fictional demo data, used by `npm run seed` and by the "Open the demo"
 * button, which gives every visitor a private copy. Every name, address, tax number and
 * figure here is invented.
 */
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { calculateDocument, type TaxRate } from "@/lib/calc";
import { deriveInvoiceStatus, type InvoiceStatus } from "@/lib/status";
import { TEMPLATES, TEMPLATE_IDS, defaultDesign, type TemplateId } from "@/lib/templates";
import {
  ActivityLog,
  Business,
  BusinessSettings,
  Customer,
  Estimate,
  Invoice,
  InvoiceItem,
  InvoiceTemplate,
  Payment,
  Product,
  User,
} from "@/models";
import { STARTER_TAX_RATES } from "./onboarding";
import { DEMO_NAME, DEMO_EMAIL, DEMO_PASSWORD, EMPTY_EMAIL, PRIVATE_DEMO_EMAIL } from "./demo";

// Small deterministic random generator so every seed run produces the same data.
let state = 20261205;
const rand = () => ((state = (state * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];

const DAY = 86_400_000;

const BUSINESS = {
  name: "Kestrel & Fig Studio",
  email: "accounts@kestrelfig.example",
  phone: "+91 80 4718 2290",
  website: "kestrelfig.example",
  address: "4th Floor, Marigold Arcade\n100 Feet Road, Indiranagar\nBengaluru, Karnataka 560038",
  taxId: "29AAKCK4821M1Z7",
  registrationNumber: "U74999KA2019PTC128844",
};

const CUSTOMERS = [
  { name: "Anaya Rao", company: "Tidewater Organics Pvt Ltd", email: "anaya@tidewater.example", phone: "+91 98470 11223", billingAddress: "12 Harbour Road, Ernakulam\nKochi, Kerala 682001", taxId: "32AAHCT1290K1Z2" },
  { name: "Vikram Sethi", company: "Northgate Dental Clinics", email: "vikram@northgate.example", phone: "+91 99001 45678", billingAddress: "88 Residency Road\nBengaluru, Karnataka 560025", taxId: "29AAFCN5521P1Z9" },
  { name: "Meera Iyer", company: "Saffron Table Cafés", email: "meera@saffrontable.example", phone: "+91 98840 33445", billingAddress: "3 Khader Nawaz Khan Road\nChennai, Tamil Nadu 600006", taxId: "33AAJCS7781Q1Z4" },
  { name: "Rohan Malhotra", company: "Harbourline Logistics", email: "rohan@harbourline.example", phone: "+91 98200 77881", billingAddress: "Plot 41, MIDC Turbhe\nNavi Mumbai, Maharashtra 400705", shippingAddress: "Warehouse 7, JNPT Road\nUran, Maharashtra 400702", taxId: "27AAHCH3307L1Z1" },
  { name: "Priya Nair", company: "Lumen Learning Labs", email: "priya@lumenlabs.example", phone: "+91 97400 55667", billingAddress: "201 Koramangala 5th Block\nBengaluru, Karnataka 560095", taxId: "29AACCL8812R1Z6" },
  { name: "Arjun Kapoor", company: "Copperleaf Realty", email: "arjun@copperleaf.example", phone: "+91 98110 22334", billingAddress: "Tower B, Cyber Greens\nGurugram, Haryana 122002", taxId: "06AAGCC4410H1Z3" },
  { name: "Sana Qureshi", company: "Bluebell Boutique Hotels", email: "sana@bluebellhotels.example", phone: "+91 99300 88990", billingAddress: "17 Fontainhas Lane\nPanaji, Goa 403001", taxId: "30AAECB6623J1Z8" },
  { name: "Daniel Okafor", company: "Fernway Analytics Ltd", email: "daniel@fernway.example", phone: "+44 20 7946 0811", billingAddress: "41 Clerkenwell Road\nLondon EC1M 5RN\nUnited Kingdom", taxId: "GB 284 1934 77" },
  { name: "Ishaan Verma", company: "", email: "ishaan.verma@mail.example", phone: "+91 98999 12121", billingAddress: "B-14 Green Park Extension\nNew Delhi 110016", taxId: "" },
  { name: "Kavya Menon", company: "Pebblecraft Toys", email: "kavya@pebblecraft.example", phone: "+91 94470 66554", billingAddress: "Kinfra Park, Kakkanad\nKochi, Kerala 682042", taxId: "32AAKCP9032D1Z5" },
];

const PRODUCTS = [
  { name: "Brand identity system", sku: "BR-ID", category: "Branding", unit: "project", price: 85000, description: "Logo, colour palette, type system and usage guide" },
  { name: "Logo refresh", sku: "BR-LOGO", category: "Branding", unit: "project", price: 32000, description: "Modernised logo with source files" },
  { name: "Brand guidelines document", sku: "BR-GUIDE", category: "Branding", unit: "document", price: 24000, description: "Up to 40 pages, print and PDF" },
  { name: "Packaging design", sku: "PK-SKU", category: "Packaging", unit: "SKU", price: 18000, description: "Print-ready dieline artwork per SKU" },
  { name: "Label design", sku: "PK-LBL", category: "Packaging", unit: "label", price: 6500, description: "Front and back label artwork" },
  { name: "Website design", sku: "WEB-DES", category: "Web", unit: "page", price: 12000, description: "Desktop and mobile layouts per page" },
  { name: "Website development", sku: "WEB-DEV", category: "Web", unit: "page", price: 9500, description: "Responsive build on your CMS" },
  { name: "Landing page", sku: "WEB-LP", category: "Web", unit: "page", price: 22000, description: "Design and build, one page" },
  { name: "Website care plan", sku: "WEB-CARE", category: "Web", unit: "month", price: 7500, description: "Updates, backups and small edits" },
  { name: "Hosting (annual)", sku: "WEB-HOST", category: "Web", unit: "year", price: 9000, description: "Managed hosting with SSL" },
  { name: "Product photography", sku: "PH-DAY", category: "Photography", unit: "day", price: 24000, description: "Studio day, up to 40 edited images" },
  { name: "Photo retouching", sku: "PH-RET", category: "Photography", unit: "image", price: 450, description: "Clean-up and colour correction" },
  { name: "Social media kit", sku: "SM-KIT", category: "Content", unit: "set", price: 15000, description: "12 templates for posts and stories" },
  { name: "Copywriting", sku: "CW-HR", category: "Content", unit: "hr", price: 2200, description: "Web, packaging or campaign copy" },
  { name: "Illustration", sku: "IL-PC", category: "Content", unit: "piece", price: 8500, description: "Custom spot illustration" },
  { name: "Design consultation", sku: "CN-HR", category: "Consulting", unit: "hr", price: 3500, description: "Workshops, reviews and advice" },
  { name: "Print management", sku: "PR-MGT", category: "Print", unit: "job", price: 5000, description: "Vendor coordination and press check" },
  { name: "Brochure design", sku: "PR-BRO", category: "Print", unit: "page", price: 4000, description: "Layout per page, print-ready" },
  { name: "Business cards", sku: "PR-BC", category: "Print", unit: "design", price: 3000, description: "Design for one person, two sides" },
  { name: "Rush delivery", sku: "RUSH", category: "Other", unit: "job", price: 7500, description: "Delivery within 72 hours" },
];

const PAYMENT_METHODS = ["bank_transfer", "upi", "upi", "card", "cheque", "cash"] as const;

/**
 * Creates (or recreates) the two fictional demo accounts and their data.
 * Expects an open Mongoose connection. Other users are never touched.
 */
export async function seedDemoData() {
  await Promise.all([User, Business, BusinessSettings, Customer, Product, Invoice, InvoiceItem, Payment, Estimate, InvoiceTemplate, ActivityLog].map((m) => m.syncIndexes()));

  // Template catalogue
  for (const [i, id] of TEMPLATE_IDS.entries()) {
    const t = TEMPLATES[id];
    await InvoiceTemplate.updateOne(
      { key: id },
      { $set: { key: id, name: t.name, description: t.description, defaultColor: t.defaultColor, defaultFont: t.defaultFont, active: true, sortOrder: i } },
      { upsert: true },
    );
  }

  // Remove previous demo accounts and everything they own.
  for (const email of [DEMO_EMAIL, EMPTY_EMAIL]) {
    const old = await User.findOne({ email });
    if (!old) continue;
    await removeAccount(old);
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  // Second account with no data, for checking empty states.
  const freshBiz = await Business.create({ name: "Fresh Start Co.", email: EMPTY_EMAIL });
  const freshUser = await User.create({ name: "Tara Fresh", email: EMPTY_EMAIL, passwordHash, business: freshBiz._id });
  freshBiz.owner = freshUser._id;
  await freshBiz.save();
  await BusinessSettings.create({ business: freshBiz._id, taxRates: STARTER_TAX_RATES, defaultTaxRateId: "gst18", design: defaultDesign("modern") });

  const { counts } = await createSampleBusiness(DEMO_EMAIL, passwordHash);
  return { ...counts, accounts: [DEMO_EMAIL, EMPTY_EMAIL] };
}

async function removeAccount(account: { _id: Types.ObjectId; business: Types.ObjectId }) {
  const b = account.business;
  await Promise.all([Customer, Product, Invoice, InvoiceItem, Payment, Estimate, ActivityLog, BusinessSettings].map((m) => (m as typeof Customer).deleteMany({ business: b })));
  await Business.deleteOne({ _id: b });
  await User.deleteOne({ _id: account._id });
}

const DEMO_HOURS = 24;
const MAX_DEMOS = 150;

/**
 * Gives one visitor their own copy of the sample business. Copies older than
 * a day are deleted here. Returns null when too many demos are open.
 */
export async function createPrivateDemo() {
  const expired = await User.find({ email: PRIVATE_DEMO_EMAIL, createdAt: { $lt: new Date(Date.now() - DEMO_HOURS * 3_600_000) } })
    .select("business")
    .limit(20)
    .lean();
  await Promise.all(expired.map(removeAccount));
  if ((await User.countDocuments({ email: PRIVATE_DEMO_EMAIL })) >= MAX_DEMOS) return null;
  // Not a bcrypt hash, so nobody can sign in to a copy with a password.
  const { user } = await createSampleBusiness(`demo-${randomBytes(8).toString("hex")}@invoiceflow.app`, "no-password");
  return user;
}

async function createSampleBusiness(email: string, passwordHash: string) {
  state = 20261205;
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const daysAgo = (n: number) => new Date(today.getTime() - n * DAY);

  const business = new Business(BUSINESS);
  const user = new User({ name: DEMO_NAME, email, passwordHash, business: business._id });
  business.owner = user._id;
  // The account goes first: if a later step fails, the daily clean-up still finds everything by it.
  await Promise.all([business.save(), user.save()]);

  // Collected in memory and written together, so opening the demo stays quick.
  const allInvoices: InstanceType<typeof Invoice>[] = [];
  const allEstimates: InstanceType<typeof Estimate>[] = [];
  const allItems: object[] = [];
  const allPayments: object[] = [];
  const allActivity: object[] = [];

  const taxRates: TaxRate[] = STARTER_TAX_RATES;
  const paymentInfo = "HDFC Bank · Kestrel & Fig Studio Pvt Ltd\nA/c 50200012345678 · IFSC HDFC0001234\nUPI: kestrelfig@okhdfc";
  const terms = "Payment is due by the date above. Late payments attract interest at 1.5% per month. All artwork remains our property until paid in full.";
  const settings = new BusinessSettings({
    business: business._id,
    defaultCurrency: "INR",
    defaultTaxRateId: "gst18",
    defaultPaymentTermsDays: 15,
    invoicePrefix: "KF-",
    numberPadding: 4,
    estimatePrefix: "KF-Q-",
    paymentInfo,
    defaultNotes: "Thank you for working with us!",
    defaultTerms: terms,
    taxRates,
    design: { ...defaultDesign("modern"), brandColor: "#0e6b53", footer: "Kestrel & Fig Studio · kestrelfig.example" },
  });

  const customers = await Customer.insertMany(
    CUSTOMERS.map((c, i) => ({ ...c, shippingAddress: c.shippingAddress ?? "", business: business._id, createdAt: daysAgo(300 - i * 25) })),
  );
  const products = await Product.insertMany(
    PRODUCTS.map((p) => ({ ...p, business: business._id, taxRateId: p.category === "Other" ? "" : "gst18" })),
  );

  const from = { ...BUSINESS, company: "", shippingAddress: "" };
  const partyOf = (c: (typeof customers)[number]) => ({
    name: c.name,
    company: c.company,
    email: c.email,
    phone: c.phone,
    address: c.billingAddress,
    shippingAddress: c.shippingAddress,
    website: "",
    taxId: c.taxId,
    registrationNumber: "",
  });

  // Customer tax treatment: same state (Karnataka, 29) → CGST+SGST, other states → IGST, abroad → none.
  const taxFor = (c: (typeof customers)[number]) => (c.taxId.startsWith("GB") ? "" : c.taxId.startsWith("29") ? "gst18" : "igst18");

  function makeItems(c: (typeof customers)[number], count: number) {
    const chosen = new Set<number>();
    while (chosen.size < count) chosen.add(Math.floor(rand() * products.length));
    return [...chosen].map((idx) => {
      const p = products[idx];
      const quantity = p.unit === "hr" ? 4 + Math.floor(rand() * 16) : p.unit === "image" ? 20 + Math.floor(rand() * 40) : 1 + Math.floor(rand() * 3);
      const discount = rand() < 0.2 ? pick([5, 10, 15]) : 0;
      return {
        product: p._id,
        name: p.name,
        description: p.description,
        quantity,
        unit: p.unit,
        unitPrice: p.price,
        discountType: "percent" as const,
        discountValue: discount,
        taxRateId: p.category === "Other" ? "" : taxFor(c),
      };
    });
  }

  /** 28 lines, enough to run the PDF onto a second page. */
  function longItemList(c: (typeof customers)[number]) {
    return Array.from({ length: 28 }, (_, k) => {
      const p = products[k % products.length];
      return {
        product: p._id,
        name: p.name,
        description: `${p.description} (phase ${Math.floor(k / products.length) + 1})`,
        quantity: 1,
        unit: p.unit,
        unitPrice: p.price,
        discountType: "percent" as const,
        discountValue: 0,
        taxRateId: p.category === "Other" ? "" : taxFor(c),
      };
    });
  }

  // 25 invoices across every status. [customer index, issued days ago, plan]
  type Plan = "paid" | "partial" | "sent" | "viewed" | "overdue" | "draft" | "cancelled";
  const plans: [number, number, Plan][] = [
    [0, 330, "paid"], [1, 300, "paid"], [2, 270, "paid"], [3, 240, "paid"], [4, 205, "paid"], [5, 170, "paid"], [6, 140, "paid"],
    [3, 110, "partial"], [0, 75, "partial"], [5, 12, "partial"],
    [1, 9, "sent"], [2, 6, "sent"], [8, 4, "sent"], [9, 2, "sent"],
    [4, 8, "viewed"], [6, 5, "viewed"],
    [0, 62, "overdue"], [9, 48, "overdue"], [2, 37, "overdue"], [7, 33, "overdue"],
    [4, 1, "draft"], [5, 0, "draft"], [3, 0, "draft"],
    [8, 150, "cancelled"], [1, 95, "cancelled"],
  ];

  let number = 1;
  let paymentCount = 0;
  const invoiceIds: Types.ObjectId[] = [];
  for (const [ci, ago, plan] of plans) {
    const c = customers[ci];
    const foreign = c.taxId.startsWith("GB");
    const issueDate = daysAgo(ago);
    const dueDate = new Date(issueDate.getTime() + 15 * DAY);
    // One long invoice shows how PDFs paginate.
    const items = number === 4 ? longItemList(c) : makeItems(c, 1 + Math.floor(rand() * 4));
    const shipping = rand() < 0.15 ? 1500 : 0;
    const totals = calculateDocument({ items, shipping }, taxRates);
    const usedRates = taxRates.filter((r) => items.some((i) => i.taxRateId === r.id));
    const templateId: TemplateId = pick(["modern", "modern", "classic", "professional", "corporate", "minimal"]);

    const invoice = new Invoice({
      business: business._id,
      customer: c._id,
      number: `KF-${String(number++).padStart(4, "0")}`,
      status: "draft",
      issueDate,
      dueDate,
      paymentTerms: "Net 15",
      reference: rand() < 0.3 ? `PO-${4100 + Math.floor(rand() * 800)}` : "",
      currency: foreign ? "USD" : "INR",
      from,
      billTo: partyOf(c),
      taxRates: usedRates,
      shipping: totals.shipping,
      otherCharges: 0,
      notes: "Thank you for working with us!",
      terms,
      paymentInfo: foreign ? "Wise USD account · Kestrel & Fig Studio\nAccount 8310 4432 9921 · ACH routing 026073150" : paymentInfo,
      design: { ...defaultDesign(templateId), title: foreign ? "Invoice" : "Tax Invoice", footer: "Kestrel & Fig Studio · kestrelfig.example" },
      totals: {
        subtotal: totals.subtotal,
        discountTotal: totals.discountTotal,
        taxableTotal: totals.taxableTotal,
        taxTotal: totals.taxTotal,
        taxSummary: totals.taxSummary,
        grandTotal: totals.grandTotal,
      },
      itemCount: items.length,
      amountPaid: 0,
      amountDue: totals.grandTotal,
      createdAt: issueDate,
    });
    allItems.push(...items.map((it, position) => ({ ...it, ...totals.lines[position], business: business._id, documentType: "invoice", document: invoice._id, position })));

    let paid = 0;
    if (plan === "paid" || plan === "partial") {
      paid = plan === "paid" ? totals.grandTotal : Math.round(totals.grandTotal * pick([0.3, 0.5, 0.6]));
      allPayments.push({
        business: business._id,
        invoice: invoice._id,
        customer: c._id,
        currency: invoice.currency,
        date: new Date(issueDate.getTime() + Math.min(ago, 4 + Math.floor(rand() * 14)) * DAY),
        amount: paid,
        method: pick(PAYMENT_METHODS),
        reference: `UTR${Math.floor(1e11 + rand() * 9e11)}`,
        notes: plan === "partial" ? "Advance payment" : "",
      });
      paymentCount++;
    }

    const base: InvoiceStatus = plan === "draft" ? "draft" : plan === "cancelled" ? "cancelled" : plan === "viewed" ? "viewed" : "sent";
    invoice.amountPaid = paid;
    invoice.amountDue = Math.max(0, Math.round((totals.grandTotal - paid) * 100) / 100);
    invoice.status = deriveInvoiceStatus({ status: base, grandTotal: totals.grandTotal, amountPaid: paid, dueDate });
    if (base !== "draft") invoice.sentAt = new Date(issueDate.getTime() + DAY / 2);
    if (base === "viewed") invoice.viewedAt = new Date(issueDate.getTime() + DAY);
    if (plan !== "draft" && plan !== "cancelled") invoice.shareToken = new Types.ObjectId().toHexString() + "x" + invoice.number.replace(/\W/g, "");
    if (invoice.status === "paid") invoice.paidAt = new Date(issueDate.getTime() + 10 * DAY);
    allInvoices.push(invoice);
    invoiceIds.push(invoice._id);

    allActivity.push({ business: business._id, user: user._id, action: "invoice.created", entityType: "invoice", entityId: invoice._id, summary: `Created invoice ${invoice.number}`, createdAt: issueDate });
    if (paid > 0) {
      allActivity.push({ business: business._id, user: user._id, action: "payment.recorded", entityType: "invoice", entityId: invoice._id, summary: `Recorded a payment on ${invoice.number}`, createdAt: new Date(issueDate.getTime() + 8 * DAY) });
    }
  }
  settings.nextInvoiceNumber = number;

  // Estimates in every state, one already converted to an invoice.
  const estimatePlans: [number, number, "draft" | "sent" | "accepted" | "rejected" | "expired" | "converted"][] = [
    [1, 3, "draft"], [6, 6, "sent"], [9, 14, "accepted"], [5, 40, "rejected"], [2, 70, "expired"], [0, 80, "converted"],
  ];
  let estNo = 1;
  for (const [ci, ago, status] of estimatePlans) {
    const c = customers[ci];
    const items = makeItems(c, 2 + Math.floor(rand() * 3));
    const totals = calculateDocument({ items }, taxRates);
    const issueDate = daysAgo(ago);
    const estimate = new Estimate({
      business: business._id,
      customer: c._id,
      number: `KF-Q-${String(estNo++).padStart(4, "0")}`,
      status,
      issueDate,
      expiryDate: new Date(issueDate.getTime() + 30 * DAY),
      currency: "INR",
      from,
      billTo: partyOf(c),
      taxRates: taxRates.filter((r) => items.some((i) => i.taxRateId === r.id)),
      notes: "Prices are valid for 30 days.",
      terms: "50% advance to begin work, balance on delivery.",
      design: { ...defaultDesign("professional"), title: "Quotation" },
      totals: { subtotal: totals.subtotal, discountTotal: totals.discountTotal, taxableTotal: totals.taxableTotal, taxTotal: totals.taxTotal, taxSummary: totals.taxSummary, grandTotal: totals.grandTotal },
      itemCount: items.length,
      convertedInvoice: status === "converted" ? invoiceIds[8] : undefined,
      createdAt: issueDate,
    });
    allEstimates.push(estimate);
    allItems.push(...items.map((it, position) => ({ ...it, ...totals.lines[position], business: business._id, documentType: "estimate", document: estimate._id, position })));
  }
  settings.nextEstimateNumber = estNo;
  await Promise.all([
    settings.save(),
    Invoice.insertMany(allInvoices),
    Estimate.insertMany(allEstimates),
    InvoiceItem.insertMany(allItems),
    Payment.insertMany(allPayments),
    ActivityLog.insertMany(allActivity),
  ]);

  return {
    user,
    counts: { customers: customers.length, products: products.length, invoices: plans.length, payments: paymentCount, estimates: estimatePlans.length },
  };
}
