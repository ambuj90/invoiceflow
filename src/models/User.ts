import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
    passwordHash: { type: String, required: true, select: false },
    business: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    role: { type: String, enum: ["owner", "member"], default: "owner" },
    /** Bumped on password reset / "sign out everywhere" to invalidate old sessions. */
    sessionVersion: { type: Number, default: 0 },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    failedLogins: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
    lastLoginAt: { type: Date },
    /** Kept only when the person agreed to be contacted by the people who run InvoiceFlow. */
    phone: { type: String, default: "", trim: true, maxlength: 20 },
    contactOk: { type: Boolean, default: false },
    contactOkAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ resetTokenHash: 1 }, { sparse: true });

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User: Model<UserDoc> = models.User ?? model<UserDoc>("User", userSchema);
