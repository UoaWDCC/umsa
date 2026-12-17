import { Router } from "express";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { validate } from "../../middleware/validate.js";
import { acceptInviteSchema } from "../../schemas/auth.js";
import { tokenValidator } from "../../utils/tokenValidation.js";
import {
  withAdminAccessLock,
  AdminAccessError,
} from "../../utils/adminAccessTransaction.js";
import { PERMISSIONS } from "../../utils/adminAccess.js";
import AdminUser from "../../models/AdminUser.js";
import Token from "../../models/TokenModel.js";
import { sendError } from "../../utils/apiError.js";
const router = Router();
router.post("/accept", validate(acceptInviteSchema), async (req, res) => {
  const { rawToken, password } = req.body;
  try {
    const initial = await tokenValidator(rawToken, "create-admin-account");
    if (!initial.invitedBy)
      throw new AdminAccessError(
        401,
        "This invitation needs to be resent by an owner",
      );
    const passwordHash = await bcrypt.hash(password, 12);
    await withAdminAccessLock(async (session) => {
      const invite = await Token.findOneAndUpdate(
        {
          token_hash: crypto
            .createHash("sha256")
            .update(rawToken)
            .digest("hex"),
          scope: "create-admin-account",
          is_revoked: false,
          expire_at: { $gt: new Date() },
        },
        { $set: { is_revoked: true } },
        { session, returnDocument: "after" },
      );
      if (!invite)
        throw new AdminAccessError(
          401,
          "This invitation has expired or has already been used",
        );
      if (
        !(await AdminUser.exists({
          _id: invite.invitedBy,
          role: "owner",
        }).session(session))
      )
        throw new AdminAccessError(
          401,
          "This invitation needs to be resent by a current owner",
        );
      if (await AdminUser.exists({ email: invite.user_id }).session(session))
        throw new AdminAccessError(
          409,
          "This email already has an admin account",
        );
      const permissions = (invite.permissions ?? []).filter((p) =>
        PERMISSIONS.includes(p),
      );
      await AdminUser.create(
        [{ email: invite.user_id, passwordHash, role: "editor", permissions }],
        { session },
      );
    });
    return res
      .status(201)
      .json({ message: "Account created. You can log in now." });
  } catch (err) {
    if (err instanceof AdminAccessError)
      return sendError(
        res,
        err.status,
        err.status === 409 ? "CONFLICT" : "UNAUTHORIZED",
        err.message,
      );
    if ((err as { code?: number }).code === 11000)
      return sendError(
        res,
        409,
        "CONFLICT",
        "This email already has an admin account",
      );
    return sendError(
      res,
      401,
      "UNAUTHORIZED",
      "This invitation has expired or has already been used",
    );
  }
});
export default router;
