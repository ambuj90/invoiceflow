import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const activitySchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true }, // e.g. "invoice.created"
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId },
    summary: { type: String, default: "" },
    ip: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ business: 1, createdAt: -1 });
activitySchema.index({ business: 1, entityType: 1, entityId: 1, createdAt: -1 });

export type ActivityLogDoc = InferSchemaType<typeof activitySchema>;
export const ActivityLog: Model<ActivityLogDoc> =
  models.ActivityLog ?? model<ActivityLogDoc>("ActivityLog", activitySchema);
