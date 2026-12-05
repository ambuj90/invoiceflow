import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const businessSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, default: "", trim: true },
    phone: { type: String, default: "" },
    website: { type: String, default: "" },
    address: { type: String, default: "" },
    taxId: { type: String, default: "" },
    registrationNumber: { type: String, default: "" },
    /** Logo stored as a small data URL (PNG/JPEG/WebP, max 300 KB) so no file storage is needed. */
    logo: { type: String, default: "", select: false },
  },
  { timestamps: true },
);

export type BusinessDoc = InferSchemaType<typeof businessSchema>;
export const Business: Model<BusinessDoc> = models.Business ?? model<BusinessDoc>("Business", businessSchema);
