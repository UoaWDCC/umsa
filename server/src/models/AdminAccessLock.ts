import mongoose, { Schema } from "mongoose";
export default mongoose.model(
  "AdminAccessLock",
  new Schema({ _id: String, version: { type: Number, default: 0 } }),
);
