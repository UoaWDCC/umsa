import { Router } from "express";
import mongoose from "mongoose";
import SiteRecord from "../models/SiteRecord.js";
import { albumCatalog } from "../utils/albums.js";
import { collectionSchemas } from "../schemas/collections.js";
import { validate } from "../middleware/validate.js";
import { sendError } from "../utils/apiError.js";

export const publicAlbums = Router();
export const adminAlbums = Router();
publicAlbums.get("/albums", async (_req, res) =>
  res.json((await albumCatalog()).albums),
);
publicAlbums.get("/gallery", async (_req, res) =>
  res.json((await albumCatalog()).photos),
);
adminAlbums.post(
  "/albums",
  validate(collectionSchemas.albums),
  async (req, res) => {
    const record = await SiteRecord.create({
      resource: "albums",
      data: req.body,
    });
    res.status(201).json({ ...req.body, id: record.id, photoCount: 0 });
  },
);
adminAlbums.put(
  "/albums/:id",
  validate(collectionSchemas.albums),
  async (req, res) => {
    const id = String(req.params.id);
    const catalog = await albumCatalog();
    const album = catalog.albums.find((a) => a.id === id);
    if (!album) return sendError(res, 404, "NOT_FOUND", "Album not found");
    const d = req.body;
    const existingPhotoIds = catalog.photos
      .filter((photo) => photo.albumId === id)
      .map((photo) => photo.id);
    if (!id.startsWith("legacy:"))
      await SiteRecord.updateMany(
        { _id: { $in: existingPhotoIds }, resource: "gallery" },
        { $set: { "data.albumId": id } },
      );
    if (album.eventId) {
      await SiteRecord.updateOne(
        { _id: id, resource: "events" },
        {
          $set: {
            "data.albumTitle": d.title,
            "data.albumCover": d.coverImage,
            "data.albumDescription": d.description,
            "data.albumLink": d.externalLink,
          },
        },
      );
    } else if (id.startsWith("legacy:")) {
      const record = await SiteRecord.create({ resource: "albums", data: d });
      const photoIds = catalog.photos
        .filter((photo) => photo.albumId === id)
        .map((photo) => photo.id);
      await SiteRecord.updateMany(
        { _id: { $in: photoIds }, resource: "gallery" },
        { $set: { "data.albumId": record.id } },
      );
      return res.json({ ...d, id: record.id, photoCount: album.photoCount });
    } else {
      await SiteRecord.updateOne(
        { _id: id, resource: "albums" },
        { $set: { data: d } },
      );
    }
    res.json({ ...album, ...d });
  },
);
adminAlbums.delete("/albums/:id", async (req, res) => {
  const id = String(req.params.id);
  const album = (await albumCatalog()).albums.find((a) => a.id === id);
  if (!album) return sendError(res, 404, "NOT_FOUND", "Album not found");
  if (album.eventId)
    return sendError(
      res,
      409,
      "CONFLICT",
      "This album belongs to an event. Remove the event first to keep the album separately.",
    );
  if (album.photoCount)
    return sendError(
      res,
      409,
      "CONFLICT",
      "Remove the photos before deleting this album.",
    );
  if (!mongoose.isObjectIdOrHexString(id))
    return sendError(res, 400, "BAD_REQUEST", "Invalid album ID");
  await SiteRecord.deleteOne({ _id: id, resource: "albums" });
  res.json(album);
});
