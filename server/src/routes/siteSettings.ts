import { Router } from "express";
import SiteSettings from "../models/SiteSettings.js";
import { SITE_DEFAULTS, siteSettingsSchema } from "../schemas/siteSettings.js";
import { validate } from "../middleware/validate.js";

export const siteSettingsRoutes = Router();
export const adminSiteSettingsRoutes = Router();
const serialize = (doc: unknown) =>
  siteSettingsSchema.parse({ ...SITE_DEFAULTS, ...(doc as object) });

siteSettingsRoutes.get("/", async (_req, res) => {
  const doc = await SiteSettings.findOne({ key: "site" }).lean();
  res.json(serialize(doc));
});

adminSiteSettingsRoutes.put(
  "/",
  validate(siteSettingsSchema),
  async (req, res) => {
    const doc = await SiteSettings.findOneAndUpdate(
      { key: "site" },
      { $set: req.body },
      { upsert: true, returnDocument: "after", runValidators: true },
    ).lean();
    res.json(serialize(doc));
  },
);
