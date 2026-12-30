import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const productSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    name: { type: String, required: true, trim: true },
    sku: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    unit: { type: String, default: "" },
    hsn: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    taxRateId: { type: String, default: "" },
    category: { type: String, default: "" },
  },
  { timestamps: true },
);

productSchema.index({ business: 1, name: 1 });
productSchema.index(
  { business: 1, sku: 1 },
  { unique: true, partialFilterExpression: { sku: { $type: "string", $gt: "" } } },
);

export type ProductDoc = InferSchemaType<typeof productSchema>;
export const Product: Model<ProductDoc> = models.Product ?? model<ProductDoc>("Product", productSchema);
