import {
  PERMISSIONS,
  type Permission,
  type AdminRole,
} from "../utils/adminAccess.js";
import mongoose, { Document, Schema } from "mongoose";

export interface IAdminUserDocument extends Document {
  email: string;
  passwordHash: string;
  sessionVersion: number;
  role: AdminRole;
  permissions: Permission[];
}

const AdminUserSchema = new Schema<IAdminUserDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: { type: String, enum: ["owner", "editor"], default: "editor" },
    permissions: {
      type: [String],
      enum: PERMISSIONS,
      default: () => [...PERMISSIONS],
    },
    // only the bcrypt hash is ever stored
    sessionVersion: { type: Number, default: 0 },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

export default mongoose.model<IAdminUserDocument>("AdminUser", AdminUserSchema);
