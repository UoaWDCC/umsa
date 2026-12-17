import mongoose from "mongoose";
import AdminUser from "../models/AdminUser.js";
import Token from "../models/TokenModel.js";

export function updatePassword(
  email: string,
  newHash: string,
  proof: { passwordHash: string } | { resetId: string },
) {
  return mongoose.connection.transaction(async (session) => {
    const resets = {
      user_id: email,
      scope: "forgot-password",
      is_revoked: false,
    };
    if ("resetId" in proof) {
      const claimed = await Token.findOneAndUpdate(
        { ...resets, _id: proof.resetId, expire_at: { $gt: new Date() } },
        { $set: { is_revoked: true } },
        { session },
      );
      if (!claimed) return null;
    }
    const filter =
      "passwordHash" in proof
        ? { email, passwordHash: proof.passwordHash }
        : { email };
    const user = await AdminUser.findOneAndUpdate(
      filter,
      { $set: { passwordHash: newHash }, $inc: { sessionVersion: 1 } },
      { session, returnDocument: "after" },
    );
    if (user)
      await Token.updateMany(
        resets,
        { $set: { is_revoked: true } },
        { session },
      );
    return user;
  });
}
