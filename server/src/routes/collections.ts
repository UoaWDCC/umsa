import { albumCatalog } from "../utils/albums.js";
import { Router } from "express";
import mongoose from "mongoose";
import SiteRecord from "../models/SiteRecord.js";
import { collectionSchemas } from "../schemas/collections.js";
import { validate } from "../middleware/validate.js";
import { sendError } from "../utils/apiError.js";

export const publicCollections = Router();
export const adminCollections = Router();
const serialize = (doc: { id: string; data: unknown }) => ({
  ...(doc.data as object),
  id: doc.id,
});

for (const collection of Object.keys(
  collectionSchemas,
) as (keyof typeof collectionSchemas)[]) {
  const schema = collectionSchemas[collection];
  if (collection === "albums") continue;
  publicCollections.get(`/${collection}`, async (_req, res) => {
    const records = await SiteRecord.find({ resource: collection }).sort({
      createdAt: -1,
      _id: -1,
    });
    res.json(records.map(serialize));
  });
  adminCollections.post(
    `/${collection}`,
    validate(schema),
    async (req, res) => {
      if (
        collection === "gallery" &&
        req.body.albumId &&
        !(await albumCatalog()).albums.some((a) => a.id === req.body.albumId)
      )
        return sendError(res, 400, "BAD_REQUEST", "Choose an existing album");
      const record = await SiteRecord.create({
        resource: collection,
        data: req.body,
      });
      res.status(201).json(serialize(record));
    },
  );
  adminCollections.put(
    `/${collection}/:id`,
    validate(schema),
    async (req, res) => {
      if (!mongoose.isObjectIdOrHexString(req.params.id))
        return sendError(res, 400, "BAD_REQUEST", "Invalid record ID");
      if (
        collection === "gallery" &&
        req.body.albumId &&
        !(await albumCatalog()).albums.some((a) => a.id === req.body.albumId)
      )
        return sendError(res, 400, "BAD_REQUEST", "Choose an existing album");
      if (collection === "events") {
        const catalog = await albumCatalog();
        const photoIds = catalog.photos
          .filter((photo) => photo.albumId === req.params.id)
          .map((photo) => photo.id);
        await SiteRecord.updateMany(
          { _id: { $in: photoIds }, resource: "gallery" },
          { $set: { "data.albumId": req.params.id } },
        );
      }
      const record = await SiteRecord.findOneAndUpdate(
        { _id: req.params.id, resource: collection },
        { $set: { data: req.body } },
        { returnDocument: "after", runValidators: true },
      );
      if (!record) return sendError(res, 404, "NOT_FOUND", "Record not found");
      res.json(serialize(record));
    },
  );
  adminCollections.delete(`/${collection}/:id`, async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id))
      return sendError(res, 400, "BAD_REQUEST", "Invalid record ID");
    if (collection === "events") {
      const catalog = await albumCatalog();
      const album = catalog.albums.find((a) => a.id === req.params.id);
      if (!album) return sendError(res, 404, "NOT_FOUND", "Event not found");
      const record = await SiteRecord.findOneAndUpdate(
        { _id: req.params.id, resource: "events" },
        {
          $set: {
            resource: "albums",
            data: {
              title: album.title,
              coverImage: album.coverImage,
              description: album.description,
              externalLink: album.externalLink,
            },
          },
        },
        { returnDocument: "after" },
      );
      if (!record) return sendError(res, 404, "NOT_FOUND", "Event not found");
      const photoIds = catalog.photos
        .filter((p) => p.albumId === album.id)
        .map((p) => p.id);
      await SiteRecord.updateMany(
        { _id: { $in: photoIds }, resource: "gallery" },
        { $set: { "data.albumId": album.id } },
      );
      return res.json(serialize(record));
    }
    const record = await SiteRecord.findOneAndDelete({
      _id: req.params.id,
      resource: collection,
    });
    if (!record) return sendError(res, 404, "NOT_FOUND", "Record not found");
    res.json(serialize(record));
  });
}
