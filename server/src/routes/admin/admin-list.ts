import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import AdminUser from "../../models/AdminUser.js";
import Token from "../../models/TokenModel.js";
import { requireOwner } from "../../middleware/adminPermissions.js";
import { PERMISSIONS, serializeAdmin } from "../../utils/adminAccess.js";
import {
  withAdminAccessLock,
  AdminAccessError,
} from "../../utils/adminAccessTransaction.js";
import { validate } from "../../middleware/validate.js";
import { sendError } from "../../utils/apiError.js";
const router = Router();
router.use(requireOwner);
const schema = z.object({
  role: z.enum(["owner", "editor"]),
  permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length),
});
router.get("/", async (_req, res) =>
  res.json(
    (await AdminUser.find().sort({ email: 1 })).map((user) => ({
      ...serializeAdmin(user),
      _id: user.id,
    })),
  ),
);
router.get("/invitations", async (_req, res) => {
  const invites = await Token.find({
    scope: "create-admin-account",
    is_revoked: false,
    expire_at: { $gt: new Date() },
  })
    .select("user_id permissions invitedBy expire_at")
    .sort({ createdAt: -1 });
  res.json(
    invites.map((t) => ({
      id: t.id,
      email: t.user_id,
      permissions: t.permissions ?? [],
      expiresAt: t.expire_at,
    })),
  );
});
router.delete("/invitations/:id", async (req, res) => {
  if (!isValidObjectId(req.params.id))
    return sendError(res, 400, "BAD_REQUEST", "Invalid invitation ID");
  const invite = await Token.findOneAndUpdate(
    { _id: req.params.id, scope: "create-admin-account", is_revoked: false },
    { $set: { is_revoked: true } },
  );
  if (!invite) return sendError(res, 404, "NOT_FOUND", "Invitation not found");
  res.json({ ok: true });
});
router.patch("/:id", validate(schema), async (req, res) => {
  if (!isValidObjectId(req.params.id))
    return sendError(res, 400, "BAD_REQUEST", "Invalid admin ID");
  try {
    const updated = await withAdminAccessLock(async (session) => {
      const actor = await AdminUser.findOne({
        _id: res.locals.admin.id,
        role: "owner",
      }).session(session);
      if (!actor)
        throw new AdminAccessError(403, "Only an owner can manage admins");
      const user = await AdminUser.findById(req.params.id).session(session);
      if (!user) throw new AdminAccessError(404, "Admin not found");
      if (user.role === "owner" && req.body.role !== "owner") {
        if (
          (await AdminUser.countDocuments({ role: "owner" }).session(
            session,
          )) <= 1
        )
          throw new AdminAccessError(
            409,
            "Promote another owner before removing the last owner's access",
          );
        await Token.updateMany(
          {
            invitedBy: user.id,
            scope: "create-admin-account",
            is_revoked: false,
          },
          { $set: { is_revoked: true } },
          { session },
        );
      }
      user.role = req.body.role;
      user.permissions =
        req.body.role === "owner"
          ? [...PERMISSIONS]
          : ([...new Set(req.body.permissions)] as typeof user.permissions);
      await user.save({ session });
      return { ...serializeAdmin(user), _id: user.id };
    });
    res.json(updated);
  } catch (err) {
    if (err instanceof AdminAccessError)
      return sendError(
        res,
        err.status,
        err.status === 403 ? "FORBIDDEN" : "CONFLICT",
        err.message,
      );
    throw err;
  }
});
router.delete("/:id", async (req, res) => {
  if (!isValidObjectId(req.params.id))
    return sendError(res, 400, "BAD_REQUEST", "Invalid admin ID");
  try {
    await withAdminAccessLock(async (session) => {
      if (
        !(await AdminUser.findOne({
          _id: res.locals.admin.id,
          role: "owner",
        }).session(session))
      )
        throw new AdminAccessError(403, "Only an owner can manage admins");
      const user = await AdminUser.findById(req.params.id).session(session);
      if (!user) throw new AdminAccessError(404, "Admin not found");
      if (
        user.role === "owner" &&
        (await AdminUser.countDocuments({ role: "owner" }).session(session)) <=
          1
      )
        throw new AdminAccessError(
          409,
          "Promote another owner before deleting the last owner",
        );
      await Token.updateMany(
        {
          $or: [
            { invitedBy: user.id, scope: "create-admin-account" },
            { user_id: user.email },
          ],
          is_revoked: false,
        },
        { $set: { is_revoked: true } },
        { session },
      );
      await user.deleteOne({ session });
    });
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAccessError)
      return sendError(
        res,
        err.status,
        err.status === 403 ? "FORBIDDEN" : "CONFLICT",
        err.message,
      );
    throw err;
  }
});
export default router;
