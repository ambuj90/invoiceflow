import { z } from "zod";
import { CURRENCY_CODES } from "./currency";
import { ESTIMATE_STATUSES, MANUAL_INVOICE_STATUSES, PAYMENT_METHODS } from "./status";
import { FONT_KEYS, TAX_DISPLAYS, TEMPLATE_IDS } from "./templates";

/* ----------------------------- building blocks ---------------------------- */

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const optionalText = (max: number) => text(max).optional().default("");
const required = (label: string, max = 120) => text(max).min(1, `${label} is required`);
const email = z.union([z.literal(""), z.email("Enter a valid email address").max(160)]).optional().default("");
const money = z
  .number({ error: "Enter a number" })
  .finite()
  .min(0, "Can't be negative")
  .max(1_000_000_000, "That amount is too large");
const isoDate = z.iso.date({ error: "Pick a date" });
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a hex colour like #0d9488");

export const currencySchema = z.enum(CURRENCY_CODES);

/* --------------------------------- auth ---------------------------------- */

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/\d/, "Include a number");

/** A number WhatsApp can open: 10-digit Indian mobile, or any number with + and country code. */
const whatsappNumber = z
  .string()
  .trim()
  .max(24, "That number is too long")
  .refine((v) => {
    const digits = v.replace(/\D/g, "");
    if (!v) return true;
    if (!/^\+?[\d\s()-]+$/.test(v)) return false;
    return v.startsWith("+") ? digits.length >= 8 && digits.length <= 15 : /^[6-9]\d{9}$/.test(digits);
  }, "Enter a 10-digit mobile number, or start with + and the country code")
  .optional()
  .default("");

const contactShape = { phone: whatsappNumber, contactOk: z.boolean().optional().default(false) };
const phoneNeedsYes = { message: "Tick the box below so we may use this number, or leave it empty", path: ["phone"] };
const phoneAllowed = (d: { phone: string; contactOk: boolean }) => !d.phone || d.contactOk;

/** Settings: unticking the box is enough to withdraw, the number is then dropped. */
export const contactSchema = z.object(contactShape);

export const registerSchema = z
  .object({
    ...contactShape,
    name: required("Your name", 80),
    businessName: required("Business name", 120),
    email: z.email("Enter a valid email address").max(160),
    password: passwordSchema,
  })
  .refine(phoneAllowed, phoneNeedsYes);

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(128),
});

export const forgotSchema = z.object({ email: z.email("Enter a valid email address") });

export const resetSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});

/** Owner page: whose reset link to make. */
export const resetLinkSchema = z.object({ id: objectId });

/* ------------------------------- customers -------------------------------- */

export const customerSchema = z.object({
  name: required("Customer name"),
  company: optionalText(120),
  email,
  phone: optionalText(40),
  billingAddress: optionalText(400),
  shippingAddress: optionalText(400),
  taxId: optionalText(40),
  notes: optionalText(1000),
});
export type CustomerInput = z.input<typeof customerSchema>;

/** HSN code for goods or SAC for services: 2 to 8 digits. */
const hsnCode = z
  .string()
  .trim()
  .regex(/^(\d{2,8})?$/, "Use 2 to 8 digits")
  .optional()
  .default("");

/* -------------------------------- products -------------------------------- */

export const productSchema = z.object({
  name: required("Name"),
  sku: optionalText(40),
  description: optionalText(500),
  unit: optionalText(20),
  hsn: hsnCode,
  price: money,
  taxRateId: z.string().max(40).optional().default(""),
  category: optionalText(60),
});
export type ProductInput = z.input<typeof productSchema>;

/* ------------------------------ tax settings ------------------------------ */

export const taxRateSchema = z.object({
  id: z.string().trim().min(1).max(40),
  name: required("Tax name", 40),
  components: z
    .array(z.object({ name: required("Component name", 20), rate: z.number().min(0).max(100) }))
    .min(1, "Add at least one component")
    .max(4),
});

/* ------------------------------ documents -------------------------------- */

export const designSchema = z.object({
  templateId: z.enum(TEMPLATE_IDS),
  brandColor: hexColor,
  font: z.enum(FONT_KEYS),
  showLogo: z.boolean(),
  title: text(40),
  footer: text(200),
  taxDisplay: z.enum(TAX_DISPLAYS),
  columns: z.object({
    description: z.boolean(),
    unit: z.boolean(),
    discount: z.boolean(),
    tax: z.boolean(),
  }),
});

export const partySchema = z.object({
  name: required("Name"),
  company: optionalText(120),
  email,
  phone: optionalText(40),
  address: optionalText(400),
  shippingAddress: optionalText(400),
  website: optionalText(120),
  taxId: optionalText(40),
  registrationNumber: optionalText(40),
});

export const lineItemSchema = z.object({
  productId: z.union([objectId, z.literal("")]).optional().default(""),
  name: required("Item name", 160),
  description: optionalText(1000),
  quantity: z.number({ error: "Enter a quantity" }).finite().gt(0, "Must be more than 0").max(1_000_000),
  unit: optionalText(20),
  hsn: hsnCode,
  unitPrice: money,
  discountType: z.enum(["percent", "amount"]),
  discountValue: z.number({ error: "Enter a number" }).finite().min(0).max(1_000_000_000),
  taxRateId: z.string().max(40).optional().default(""),
});
export type LineItemInput = z.input<typeof lineItemSchema>;

const documentBase = z.object({
  customerId: objectId,
  number: optionalText(40),
  issueDate: isoDate,
  reference: optionalText(60),
  currency: currencySchema,
  from: partySchema,
  billTo: partySchema,
  items: z.array(lineItemSchema).min(1, "Add at least one item").max(200, "Up to 200 items per document"),
  taxRates: z.array(taxRateSchema).max(20),
  shipping: money,
  otherCharges: money,
  otherChargesLabel: optionalText(40),
  notes: optionalText(2000),
  terms: optionalText(2000),
  paymentInfo: optionalText(1000),
  design: designSchema,
});

const dueAfterIssue = (issue: string, due: string) => due >= issue;

export const invoiceSchema = documentBase
  .extend({
    dueDate: isoDate,
    paymentTerms: optionalText(60),
    status: z.enum(MANUAL_INVOICE_STATUSES as ["draft", "sent", "cancelled"]).optional(),
  })
  .refine((d) => dueAfterIssue(d.issueDate, d.dueDate), {
    message: "Due date can't be before the invoice date",
    path: ["dueDate"],
  });
export type InvoiceInput = z.input<typeof invoiceSchema>;

export const estimateSchema = documentBase
  .extend({
    expiryDate: isoDate,
    status: z.enum(ESTIMATE_STATUSES).optional(),
  })
  .refine((d) => dueAfterIssue(d.issueDate, d.expiryDate), {
    message: "Expiry date can't be before the estimate date",
    path: ["expiryDate"],
  });
export type EstimateInput = z.input<typeof estimateSchema>;

export const invoiceStatusSchema = z.object({
  status: z.enum(MANUAL_INVOICE_STATUSES as ["draft", "sent", "cancelled"]),
});

export const estimateStatusSchema = z.object({
  status: z.enum(["draft", "sent", "accepted", "rejected", "expired"]),
});

/* -------------------------------- payments -------------------------------- */

export const paymentSchema = z.object({
  invoiceId: objectId,
  date: isoDate,
  amount: money.gt(0, "Enter an amount above 0"),
  method: z.enum(PAYMENT_METHODS),
  reference: optionalText(80),
  notes: optionalText(500),
});
export type PaymentInput = z.input<typeof paymentSchema>;

export const paymentUpdateSchema = paymentSchema.omit({ invoiceId: true });

/* ------------------------------ business ---------------------------------- */

export const businessSchema = z.object({
  name: required("Business name"),
  email,
  phone: optionalText(40),
  website: optionalText(120),
  address: optionalText(400),
  taxId: optionalText(40),
  registrationNumber: optionalText(40),
});

export const settingsSchema = z.object({
  defaultCurrency: currencySchema,
  defaultTaxRateId: z.string().max(40).default(""),
  defaultPaymentTermsDays: z.number().int().min(0).max(365),
  invoicePrefix: text(12),
  nextInvoiceNumber: z.number().int().min(1).max(99_999_999),
  numberPadding: z.number().int().min(1).max(8),
  estimatePrefix: text(12),
  nextEstimateNumber: z.number().int().min(1).max(99_999_999),
  defaultNotes: optionalText(2000),
  defaultTerms: optionalText(2000),
  paymentInfo: optionalText(1000),
  taxRates: z
    .array(taxRateSchema)
    .max(20)
    .refine((r) => new Set(r.map((t) => t.id)).size === r.length, "Tax ids must be unique"),
  design: designSchema,
});
export type SettingsInput = z.input<typeof settingsSchema>;

/** Escapes user search text before it is used in a MongoDB $regex. */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 80);
}
