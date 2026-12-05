import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { CURRENCY_CODES } from "@/lib/currency";
import { designSubSchema, taxRateSubSchema } from "./shared";

const settingsSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    defaultCurrency: { type: String, enum: CURRENCY_CODES, default: "INR" },
    defaultTaxRateId: { type: String, default: "" },
    defaultPaymentTermsDays: { type: Number, default: 15 },
    invoicePrefix: { type: String, default: "INV-" },
    nextInvoiceNumber: { type: Number, default: 1 },
    numberPadding: { type: Number, default: 4 },
    estimatePrefix: { type: String, default: "EST-" },
    nextEstimateNumber: { type: Number, default: 1 },
    defaultNotes: { type: String, default: "" },
    defaultTerms: { type: String, default: "" },
    paymentInfo: { type: String, default: "" },
    taxRates: { type: [taxRateSubSchema], default: [] },
    design: { type: designSubSchema, default: () => ({}) },
  },
  { timestamps: true },
);

settingsSchema.index({ business: 1 }, { unique: true });

export type BusinessSettingsDoc = InferSchemaType<typeof settingsSchema>;
export const BusinessSettings: Model<BusinessSettingsDoc> =
  models.BusinessSettings ?? model<BusinessSettingsDoc>("BusinessSettings", settingsSchema);
