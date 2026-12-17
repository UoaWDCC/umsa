import { Router } from "express";
import { z } from "zod";
import crypto from "node:crypto";
import { validate } from "../middleware/validate.js";
import { adminEmailSchema } from "../schemas/auth.js";
import { PERMISSIONS } from "../utils/adminAccess.js";
import { requireOwner } from "../middleware/adminPermissions.js";
import { getResend } from "../utils/resend.js";
import { createSecureToken } from "../utils/token.js";
import { sendError } from "../utils/apiError.js";
import AdminUser from "../models/AdminUser.js";
import Token from "../models/TokenModel.js";
const router = Router();
const schema = adminEmailSchema.extend({
  delivery: z.enum(["email", "link"]).default("email"),
  permissions: z
    .array(z.enum(PERMISSIONS))
    .min(1, "Choose at least one section")
    .max(PERMISSIONS.length),
});
router.post("/", requireOwner, validate(schema), async (req, res) => {
  const delivery = req.body.delivery;
  const resend = delivery === "email" ? getResend() : null;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (delivery === "email" && (!resend || !from))
    return sendError(
      res,
      503,
      "INTERNAL_ERROR",
      "Invitation email is not configured. Set the Resend key and sender address on the server.",
    );
  const { to } = req.body;
  if (await AdminUser.exists({ email: to }))
    return sendError(
      res,
      409,
      "CONFLICT",
      "This email already has an admin account. Change its access below.",
    );
  const permissions = [
    ...new Set(req.body.permissions),
  ] as (typeof PERMISSIONS)[number][];
  const rawToken = await createSecureToken(to, "create-admin-account", {
    permissions,
    invitedBy: res.locals.admin.id,
  });
  const hash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const url = new URL(
    "/create-admin-account",
    process.env.CLIENT_ORIGIN || "http://localhost:5173",
  );
  url.searchParams.set("token", rawToken);
  if (delivery === "link") {
    await Token.updateMany(
      {
        user_id: to,
        scope: "create-admin-account",
        is_revoked: false,
        token_hash: { $ne: hash },
      },
      { $set: { is_revoked: true } },
    );
    return res.status(201).json({ ok: true, invitationUrl: url.toString() });
  }
  try {
    const { error } = await resend!.emails.send({
      from: from!,
      to,
      subject: "UMSA Admin Invitation",
      text: `You have been invited to edit the UMSA website.

Choose your own password here:
${url.toString()}

This invitation expires in 7 days.`,
      html: `<p>You have been invited to edit the UMSA website.</p><p><a href="${url.toString().replace(/&/g, "&amp;")}">Create your account and choose a password</a></p><p>This invitation expires in 7 days.</p>`,
    });
    if (error) throw new Error("Email rejected");
    await Token.updateMany(
      {
        user_id: to,
        scope: "create-admin-account",
        is_revoked: false,
        token_hash: { $ne: hash },
      },
      { $set: { is_revoked: true } },
    );
    return res.json({ ok: true });
  } catch {
    await Token.updateOne({ token_hash: hash }, { $set: { is_revoked: true } });
    return sendError(
      res,
      502,
      "INTERNAL_ERROR",
      "Unable to send the invitation. Check the Resend sender and try again.",
    );
  }
});
export default router;
