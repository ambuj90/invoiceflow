import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Line items live in their own collection, linked to an invoice or an estimate. */
const itemSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    documentType: { type: String, enum: ["invoice", "estimate"], required: true },
    document: { type: Schema.Types.ObjectId, required: true },
    position: { type: Number, required: true },
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    quantity: { type: Number, required: true },
    unit: { type: String, default: "" },
    hsn: { type: String, default: "" },
    unitPrice: { type: Number, required: true },
    discountType: { type: String, enum: ["percent", "amount"], default: "percent" },
    discountValue: { type: Number, default: 0 },
    taxRateId: { type: String, default: "" },
    gross: Number,
    discount: Number,
    taxable: Number,
    tax: Number,
    total: Number,
  },
  { timestamps: false },
);

itemSchema.index({ document: 1, position: 1 });
itemSchema.index({ business: 1, product: 1 });

export type InvoiceItemDoc = InferSchemaType<typeof itemSchema>;
export const InvoiceItem: Model<InvoiceItemDoc> =
  models.InvoiceItem ?? model<InvoiceItemDoc>("InvoiceItem", itemSchema);
