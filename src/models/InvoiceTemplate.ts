import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { TEMPLATE_IDS } from "@/lib/templates";

/** Catalogue of templates available to every business (seeded from lib/templates). */
const templateSchema = new Schema(
  {
    key: { type: String, enum: TEMPLATE_IDS, required: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    defaultColor: String,
    defaultFont: String,
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

templateSchema.index({ key: 1 }, { unique: true });

export type InvoiceTemplateDoc = InferSchemaType<typeof templateSchema>;
export const InvoiceTemplate: Model<InvoiceTemplateDoc> =
  models.InvoiceTemplate ?? model<InvoiceTemplateDoc>("InvoiceTemplate", templateSchema);
