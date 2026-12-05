import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { ESTIMATE_STATUSES } from "@/lib/status";
import { documentFields } from "./shared";

const estimateSchema = new Schema(
  {
    ...documentFields,
    status: { type: String, enum: ESTIMATE_STATUSES, default: "draft" },
    expiryDate: { type: Date, required: true },
    convertedInvoice: { type: Schema.Types.ObjectId, ref: "Invoice" },
  },
  { timestamps: true },
);

estimateSchema.index({ business: 1, number: 1 }, { unique: true });
estimateSchema.index({ business: 1, status: 1, issueDate: -1 });
estimateSchema.index({ business: 1, customer: 1 });

export type EstimateDoc = InferSchemaType<typeof estimateSchema>;
export const Estimate: Model<EstimateDoc> = models.Estimate ?? model<EstimateDoc>("Estimate", estimateSchema);
