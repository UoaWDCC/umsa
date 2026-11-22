import { sendError } from "../utils/apiError.js";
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

adminSiteSettingsRoutes.put("/options/:name", async (req, res) => {
  const name = String(req.params.name);
  if (
    ![
      "eventCategories",
      "sponsorAreas",
      "committeeGroups",
      "memberFacts",
    ].includes(name)
  )
    return sendError(res, 400, "BAD_REQUEST", "Unknown setting");
  const key = name as
    | "eventCategories"
    | "sponsorAreas"
    | "committeeGroups"
    | "memberFacts";
  const result = siteSettingsSchema.shape[key].safeParse(req.body?.values);
  if (!result.success)
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      result.error.issues.map((i) => i.message).join(", "),
    );
  const labels = result.data.map((v) =>
    (typeof v === "string" ? v : v.label).toLowerCase(),
  );
  if (new Set(labels).size !== labels.length)
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Each name must be different",
    );
  const keys = result.data
    .filter((v): v is { key: string; label: string } => typeof v !== "string")
    .map((v) => v.key);
  if (new Set(keys).size !== keys.length)
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Each field must have a different key",
    );
  const doc = await SiteSettings.findOneAndUpdate(
    { key: "site" },
    { $set: { [key]: result.data } },
    { upsert: true, returnDocument: "after", runValidators: true },
  ).lean();
  res.json(serialize(doc));
});
