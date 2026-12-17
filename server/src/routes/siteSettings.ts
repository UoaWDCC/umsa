import mongoose from "mongoose";
import { z } from "zod";
import SiteRecord from "../models/SiteRecord.js";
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
    const values = { ...req.body };
    for (const key of [
      "eventCategories",
      "sponsorAreas",
      "committeeGroups",
      "memberFacts",
    ])
      delete values[key];
    const doc = await SiteSettings.findOneAndUpdate(
      { key: "site" },
      { $set: values },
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
  const parsedRenames = z
    .array(
      z.object({
        from: z.string().min(1).max(80),
        to: z.string().trim().min(1).max(80),
      }),
    )
    .max(40)
    .safeParse(req.body?.renames ?? []);
  if (!parsedRenames.success)
    return sendError(res, 400, "BAD_REQUEST", "Invalid option names");
  const renames = parsedRenames.data;
  const field =
    key === "eventCategories"
      ? "eventTag"
      : key === "sponsorAreas"
        ? "region"
        : key === "committeeGroups"
          ? "committee"
          : null;
  const resource =
    key === "eventCategories"
      ? "events"
      : key === "sponsorAreas"
        ? "sponsors"
        : "members";
  if ((key === "committeeGroups" || key === "memberFacts") && renames.length)
    return sendError(
      res,
      400,
      "BAD_REQUEST",
      "Keep existing field keys when renaming labels",
    );
  const outcome = await mongoose.connection.transaction(async (session) => {
    const current = serialize(
      await SiteSettings.findOne({ key: "site" }).session(session).lean(),
    );
    if (
      req.body.previousValues !== undefined &&
      JSON.stringify(current[key]) !== JSON.stringify(req.body.previousValues)
    )
      return {
        error:
          "These options changed in another session. Close and reopen this editor.",
      };
    const oldNames = current[key].map((value) =>
      typeof value === "string" ? value : value.key,
    );
    const newNames = result.data.map((value) =>
      typeof value === "string" ? value : value.key,
    );
    if (
      new Set(renames.map((item) => item.from)).size !== renames.length ||
      renames.some(
        (item) => !oldNames.includes(item.from) || !newNames.includes(item.to),
      )
    )
      return { error: "These options changed. Close and reopen this editor." };
    const removed = oldNames.filter(
      (value) =>
        !newNames.includes(value) &&
        !renames.some((item) => item.from === value),
    );
    if (
      field &&
      removed.length &&
      (await SiteRecord.exists({
        resource,
        [`data.${field}`]: { $in: removed },
      }).session(session))
    )
      return {
        error:
          "An option is still used by existing records. Rename it or move those records before removing it.",
      };
    if (field && renames.length) {
      const path = `data.${field}`;
      await SiteRecord.updateMany(
        { resource, [path]: { $in: renames.map((item) => item.from) } },
        [
          {
            $set: {
              [path]: {
                $switch: {
                  branches: renames.map((item) => ({
                    case: { $eq: [`$${path}`, { $literal: item.from }] },
                    then: { $literal: item.to },
                  })),
                  default: `$${path}`,
                },
              },
            },
          },
        ],
        { session, updatePipeline: true },
      );
    }
    const doc = await SiteSettings.findOneAndUpdate(
      { key: "site" },
      { $set: { [key]: result.data } },
      { upsert: true, returnDocument: "after", runValidators: true, session },
    ).lean();
    return { doc: serialize(doc) };
  });
  if (outcome.error) return sendError(res, 409, "CONFLICT", outcome.error);
  res.json(outcome.doc);
});
