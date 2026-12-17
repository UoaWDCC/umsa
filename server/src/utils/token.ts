import type { Permission } from "./adminAccess.js";
import Token from "../models/TokenModel.js";
import crpyto from "crypto";

export async function createSecureToken(
  userId: string,
  type: string,
  access?: { permissions: Permission[]; invitedBy: string },
) {
  const rawToken = crpyto.randomBytes(32).toString("hex");
  const tokenHash = crpyto.createHash("sha256").update(rawToken).digest("hex");

  const createdAt = new Date();
  const expireAt = new Date(
    createdAt.getTime() +
      60 * (type === "create-admin-account" ? 7 * 24 * 60 : 30) * 1000,
  );

  await Token.create({
    ...access,
    token_hash: tokenHash,
    user_id: userId,
    scope: type,
    is_revoked: false,
    expire_at: expireAt,
  });

  return rawToken;
}
