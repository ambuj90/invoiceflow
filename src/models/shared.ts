import { Schema } from "mongoose";
import { CURRENCY_CODES } from "@/lib/currency";
import { FONT_KEYS, TAX_DISPLAYS, TEMPLATE_IDS } from "@/lib/templates";

export const taxRateSubSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    components: [{ _id: false, name: { type: String, required: true }, rate: { type: Number, required: true } }],
  },
  { _id: false },
);

export const designSubSchema = new Schema(
  {
    templateId: { type: String, enum: TEMPLATE_IDS, default: "modern" },
    brandColor: { type: String, default: "#0d9488" },
    font: { type: String, enum: FONT_KEYS, default: "sans" },
    showLogo: { type: Boolean, default: true },
    title: { type: String, default: "Invoice" },
    footer: { type: String, default: "" },
    taxDisplay: { type: String, enum: TAX_DISPLAYS, default: "summary" },
    columns: {
      description: { type: Boolean, default: true },
      unit: { type: Boolean, default: true },
      discount: { type: Boolean, default: true },
      tax: { type: Boolean, default: true },
    },
  },
  { _id: false },
);

/** Snapshot of a party as it appeared on the document when it was saved. */
export const partySubSchema = new Schema(
  {
    name: { type: String, default: "" },
    company: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    address: { type: String, default: "" },
    shippingAddress: { type: String, default: "" },
    website: { type: String, default: "" },
    taxId: { type: String, default: "" },
    registrationNumber: { type: String, default: "" },
  },
  { _id: false },
);

export const totalsSubSchema = new Schema(
  {
    subtotal: { type: Number, default: 0 },
    discountTotal: { type: Number, default: 0 },
    taxableTotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    taxSummary: [{ _id: false, name: String, rate: Number, taxable: Number, amount: Number }],
    grandTotal: { type: Number, default: 0 },
  },
  { _id: false },
);

/** Fields common to invoices and estimates. */
export const documentFields = {
  business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
  customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
  number: { type: String, required: true, trim: true },
  issueDate: { type: Date, required: true },
  reference: { type: String, default: "" },
  currency: { type: String, enum: CURRENCY_CODES, default: "INR" },
  from: { type: partySubSchema, default: () => ({}) },
  billTo: { type: partySubSchema, default: () => ({}) },
  taxRates: { type: [taxRateSubSchema], default: [] },
  shipping: { type: Number, default: 0 },
  otherCharges: { type: Number, default: 0 },
  otherChargesLabel: { type: String, default: "" },
  notes: { type: String, default: "" },
  terms: { type: String, default: "" },
  paymentInfo: { type: String, default: "" },
  design: { type: designSubSchema, default: () => ({}) },
  totals: { type: totalsSubSchema, default: () => ({}) },
  itemCount: { type: Number, default: 0 },
} as const;
