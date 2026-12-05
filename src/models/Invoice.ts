import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { INVOICE_STATUSES } from "@/lib/status";
import { documentFields } from "./shared";

const invoiceSchema = new Schema(
  {
    ...documentFields,
    status: { type: String, enum: INVOICE_STATUSES, default: "draft" },
    dueDate: { type: Date, required: true },
    paymentTerms: { type: String, default: "" },
    amountPaid: { type: Number, default: 0 },
    amountDue: { type: Number, default: 0 },
    shareToken: { type: String },
    sentAt: Date,
    viewedAt: Date,
    paidAt: Date,
    fromEstimate: { type: Schema.Types.ObjectId, ref: "Estimate" },
  },
  { timestamps: true },
);

invoiceSchema.index({ business: 1, number: 1 }, { unique: true });
invoiceSchema.index({ business: 1, status: 1, dueDate: 1 });
invoiceSchema.index({ business: 1, customer: 1, issueDate: -1 });
invoiceSchema.index({ business: 1, issueDate: -1 });
invoiceSchema.index({ shareToken: 1 }, { unique: true, sparse: true });

export type InvoiceDoc = InferSchemaType<typeof invoiceSchema>;
export const Invoice: Model<InvoiceDoc> = models.Invoice ?? model<InvoiceDoc>("Invoice", invoiceSchema);
