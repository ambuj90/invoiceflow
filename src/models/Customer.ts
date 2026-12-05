import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const customerSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, default: "" },
    email: { type: String, default: "", lowercase: true, trim: true },
    phone: { type: String, default: "" },
    billingAddress: { type: String, default: "" },
    shippingAddress: { type: String, default: "" },
    taxId: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);

customerSchema.index({ business: 1, name: 1 });
customerSchema.index({ business: 1, email: 1 });

export type CustomerDoc = InferSchemaType<typeof customerSchema>;
export const Customer: Model<CustomerDoc> = models.Customer ?? model<CustomerDoc>("Customer", customerSchema);
