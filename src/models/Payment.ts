import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { CURRENCY_CODES } from "@/lib/currency";
import { PAYMENT_METHODS } from "@/lib/status";

const paymentSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    invoice: { type: Schema.Types.ObjectId, ref: "Invoice", required: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    date: { type: Date, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: CURRENCY_CODES, default: "INR" },
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    reference: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);

paymentSchema.index({ business: 1, date: -1 });
paymentSchema.index({ invoice: 1, date: 1 });
paymentSchema.index({ business: 1, customer: 1, date: -1 });

export type PaymentDoc = InferSchemaType<typeof paymentSchema>;
export const Payment: Model<PaymentDoc> = models.Payment ?? model<PaymentDoc>("Payment", paymentSchema);
