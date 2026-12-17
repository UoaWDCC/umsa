import { validate } from "../../middleware/validate.js";
import { adminEmailSchema, resetPasswordSchema } from "../../schemas/auth.js";
import express, { Request, Response } from "express";
import { getResend } from "../../utils/resend.js";
import { createSecureToken } from "../../utils/token.js";
import { sendError } from "../../utils/apiError.js";
import AdminUser from "../../models/AdminUser.js";
import bcrypt from "bcryptjs";
import { tokenValidator } from "../../utils/tokenValidation.js";
import { changePasswordLimit } from "../../middleware/rateLimit.js";

import { createHash } from "node:crypto";
import Token from "../../models/TokenModel.js";
import { updatePassword } from "../../utils/updatePassword.js";

const router = express.Router();

// limited so nobody can spam someone's inbox with reset emails
router.post(
  "/forgot-password",
  changePasswordLimit,
  validate(adminEmailSchema),
  async (req: Request, res: Response) => {
    const resend = getResend();
    const from = process.env.CONTACT_FROM_EMAIL?.trim();
    if (!resend || !from) {
      return sendError(res, 503, "INTERNAL_ERROR", "Email is not configured");
    }
    const { to } = req.body;
    const url = new URL(
      "/admin/reset-password",
      process.env.CLIENT_ORIGIN || "http://localhost:5173",
    );

    // same reply whether or not the email is an admin,
    // so this route can't be used to find out which emails are admins
    const genericReply = {
      message:
        "If that email has an admin account, a reset link has been sent.",
    };

    const existingAdmin = await AdminUser.findOne({ email: to });
    if (!existingAdmin) {
      return res.status(200).json(genericReply);
    }

    const token = await createSecureToken(to, "forgot-password");
    url.searchParams.set("token", token);

    try {
      const { error } = await resend.emails.send({
        from,
        to,
        subject: "UMSA Admin Password Reset",
        text: "Reset your password: " + url.toString(),
      });
      if (error) throw new Error("Email rejected");
    } catch {
      await Token.updateOne(
        { token_hash: createHash("sha256").update(token).digest("hex") },
        { $set: { is_revoked: true } },
      );
      console.error("Unable to deliver password reset email");
    }

    res.status(200).json(genericReply);
  },
);

router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  async (req: Request, res: Response) => {
    const { newPassword, token } = req.body;
    try {
      const reset = await tokenValidator(token, "forgot-password");
      const passwordHash = await bcrypt.hash(newPassword, 12);
      const user = await updatePassword(reset.user_id, passwordHash, {
        resetId: reset.id,
      });
      if (!user) throw new Error("Invalid reset");
      return res
        .status(200)
        .json({ message: "Successful! Try logging in again" });
    } catch {
      return sendError(
        res,
        400,
        "UNAUTHORIZED",
        "This reset link is invalid or expired",
      );
    }
  },
);

export default router;
