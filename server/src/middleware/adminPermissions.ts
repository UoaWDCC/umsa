import type { RequestHandler } from "express";
import {
  hasPermission,
  type AdminAccess,
  type Permission,
} from "../utils/adminAccess.js";
import { sendError } from "../utils/apiError.js";

export const requireOwner: RequestHandler = (_req, res, next) => {
  if (res.locals.admin?.role !== "owner")
    return sendError(
      res,
      403,
      "FORBIDDEN",
      "Only an owner can manage admin accounts",
    );
  next();
};
export const adminPermissions: RequestHandler = (req, res, next) => {
  const admin = res.locals.admin as AdminAccess;
  if (admin.role === "owner") return next();
  const path = req.path;
  if (path === "/summary" && req.method === "GET") return next();
  let permission: Permission | undefined;
  if (path.startsWith("/settings/admins") || path.startsWith("/send-invite"))
    return sendError(
      res,
      403,
      "FORBIDDEN",
      "Only an owner can manage admin accounts",
    );
  if (path.startsWith("/settings/options/")) {
    const name = path.split("/")[3];
    permission = (
      {
        eventCategories: "events",
        committeeGroups: "team",
        memberFacts: "team",
        sponsorAreas: "sponsors",
      } as Record<string, Permission>
    )[name];
  } else if (path === "/uploads/signature" && req.method === "POST") {
    const folder = req.body?.folder;
    const allowed =
      folder === "umsa/branding"
        ? ["home", "sponsors", "settings"]
        : folder === "umsa/team"
          ? ["team"]
          : folder === "umsa/events"
            ? ["events"]
            : folder === "umsa/gallery"
              ? ["gallery"]
              : [];
    if (allowed.some((p) => hasPermission(admin, p as Permission)))
      return next();
  } else {
    const section = path.split("/")[1];
    permission = (
      {
        content: "home",
        events: "events",
        gallery: "gallery",
        albums: "gallery",
        members: "team",
        sponsors: "sponsors",
        faqs: "faqs",
        settings: "settings",
      } as Record<string, Permission>
    )[section];
  }
  if (permission && hasPermission(admin, permission)) return next();
  return sendError(
    res,
    403,
    "FORBIDDEN",
    "You do not have permission to edit this section",
  );
};
