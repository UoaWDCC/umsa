import { serializeAdmin } from "../utils/adminAccess.js";
import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import AdminUser from "../models/AdminUser.js";
import { sendError } from "../utils/apiError.js";
import { ADMIN_COOKIE, jwtSecret } from "../utils/adminSession.js";

export const requireAdmin: RequestHandler = async (req, res, next) => {
  const token = req.cookies?.[ADMIN_COOKIE];
  if (!token) {
    return sendError(res, 401, "UNAUTHORIZED", "Not logged in");
  }

  let payload: jwt.JwtPayload;
  try {
    const claims = jwt.verify(token, jwtSecret(), { algorithms: ["HS256"] });
    if (
      typeof claims === "string" ||
      !claims.sub ||
      !Number.isSafeInteger(claims.version)
    ) {
      throw new Error("Invalid session");
    }
    payload = claims;
  } catch {
    return sendError(
      res,
      401,
      "UNAUTHORIZED",
      "Session expired - please log in again",
    );
  }

  const user = await AdminUser.findById(payload.sub);
  if (!user) {
    return sendError(res, 401, "UNAUTHORIZED", "Account no longer exists");
  }

  if (payload.version !== user.sessionVersion) {
    return sendError(res, 401, "UNAUTHORIZED", "Please log in again");
  }
  res.locals.admin = serializeAdmin(user);
  next();
};
