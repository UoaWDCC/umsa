import { z } from "zod";
import { Router } from "express";
import mongoose from "mongoose";
import SiteRecord from "../models/SiteRecord.js";
import { albumCatalog, albumSummary } from "../utils/albums.js";
import { collectionSchemas } from "../schemas/collections.js";
import { validate } from "../middleware/validate.js";
import { sendError } from "../utils/apiError.js";

export const publicAlbums = Router();
export const adminAlbums = Router();
publicAlbums.get("/albums", async (_req, res) =>
  res.json((await albumSummary()).albums),
);
publicAlbums.get("/gallery", async (_req, res) =>
  res.json((await albumCatalog()).photos),
);
publicAlbums.get("/albums/:id/photos", async (req, res) => {
  const requested = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 24);
  if (
    !Number.isSafeInteger(requested) ||
    requested < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 60
  )
    return sendError(res, 400, "BAD_REQUEST", "Invalid photo page");
  const summary = await albumSummary();
  const album = summary.albums.find((item) => item.id === req.params.id);
  if (!album) return sendError(res, 404, "NOT_FOUND", "Album not found");
  const pages = Math.max(1, Math.ceil(album.photoCount / limit));
  const page = Math.min(requested, pages);
  const groups = summary.groups.filter(
    (group) => group.resolvedAlbumId === album.id,
  );
  const records = groups.length
    ? await SiteRecord.find({
        resource: "gallery",
        $or: groups.map((group) => ({
          $expr: {
            $and: [
              {
                $eq: [
                  { $ifNull: ["$data.albumId", ""] },
                  { $literal: group.albumId },
                ],
              },
              {
                $eq: [
                  { $ifNull: ["$data.album", ""] },
                  { $literal: group.album },
                ],
              },
            ],
          },
        })),
      })
        .sort({ createdAt: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
    : [];
  res.json({
    page,
    pages,
    total: album.photoCount,
    items: records.map((record) => ({
      ...(record.data as object),
      id: record.id,
      albumId: album.id,
      album: album.title,
    })),
  });
});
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

const bulkPhotosSchema = z.object({
  ids: z
    .array(z.string().refine((id) => mongoose.isObjectIdOrHexString(id)))
    .min(1)
    .max(100),
  action: z.enum(["move", "delete"]),
  albumId: z.string().max(500).optional(),
});
adminAlbums.post(
  "/gallery/bulk",
  validate(bulkPhotosSchema),
  async (req, res) => {
    const ids = [...new Set<string>(req.body.ids)];
    const album =
      req.body.action === "move"
        ? (await albumSummary()).albums.find(
            (item) => item.id === req.body.albumId,
          )
        : undefined;
    if (req.body.action === "move" && !album)
      return sendError(res, 400, "BAD_REQUEST", "Choose an existing album");
    const outcome = await mongoose.connection.transaction(async (session) => {
      const query = { resource: "gallery" as const, _id: { $in: ids } };
      if (
        (await SiteRecord.countDocuments(query).session(session)) !== ids.length
      )
        return false;
      if (req.body.action === "delete")
        await SiteRecord.deleteMany(query, { session });
      else
        await SiteRecord.updateMany(
          query,
          { $set: { "data.albumId": album!.id, "data.album": album!.title } },
          { session },
        );
      return true;
    });
    if (!outcome)
      return sendError(
        res,
        409,
        "CONFLICT",
        "Some photos changed. Refresh the album and select them again.",
      );
    res.json({ ok: true, count: ids.length });
  },
);
