import { validate } from "../../middleware/validate.js";
import { changePasswordSchema } from "../../schemas/auth.js";
import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import AdminUser from "../../models/AdminUser.js";
import { sendError } from "../../utils/apiError.js";
import { requireAdmin } from "../../middleware/requireAdmin.js";

import { startSession } from "../../utils/adminSession.js";
import { changePasswordLimit } from "../../middleware/rateLimit.js";
import { updatePassword } from "../../utils/updatePassword.js";

const router = Router();

// mounted at /api/admin/auth, which is ABOVE the global guard (login has to work
// logged-out), so this route needs requireAdmin itself
router.put(
  "/password",
  requireAdmin,
  changePasswordLimit,
  validate(changePasswordSchema),
  async (req: Request, res: Response) => {
    const currentUser = res.locals.admin;
    const email = currentUser.email;
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    const admin = await AdminUser.findOne({ email: email }).select(
      "+passwordHash",
    );

    if (!admin) {
      return sendError(res, 401, "UNAUTHORIZED", "Account no longer exists.");
    }

    const passwordHash = admin.passwordHash;
    if (!(await bcrypt.compare(currentPassword, passwordHash))) {
      return sendError(
        res,
        401,
        "UNAUTHORIZED",
        "Incorrect current password. Please try again",
      );
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);
    const updated = await updatePassword(email, newPasswordHash, {
      passwordHash,
    });
    if (!updated)
      return sendError(res, 401, "UNAUTHORIZED", "Please log in again");
    startSession(res, updated);

    return res.status(200).json({ message: "Successfully changed Password!" });
  },
);

export default router;
