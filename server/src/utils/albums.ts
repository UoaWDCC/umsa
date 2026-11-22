import SiteRecord from "../models/SiteRecord.js";

type Album = {
  id: string;
  title: string;
  coverImage: string;
  description: string;
  externalLink: string;
  eventId?: string;
  photoCount: number;
};
export const legacyAlbumId = (name: string) =>
  `legacy:${Buffer.from(name).toString("base64url")}`;
export async function albumCatalog() {
  const records = await SiteRecord.find({
    resource: { $in: ["events", "albums", "gallery"] },
  }).sort({ createdAt: 1, _id: 1 });
  const albums: Album[] = records
    .filter((r) => r.resource !== "gallery")
    .map((r) => {
      const d = r.data as Record<string, string>;
      return r.resource === "events"
        ? {
            id: r.id,
            eventId: r.id,
            title: d.albumTitle || d.eventName,
            coverImage: d.albumCover || d.eventImage || "",
            description: d.albumDescription || "",
            externalLink: d.albumLink || "",
            photoCount: 0,
          }
        : {
            id: r.id,
            title: d.title,
            coverImage: d.coverImage || "",
            description: d.description || "",
            externalLink: d.externalLink || "",
            photoCount: 0,
          };
    });
  const byId = new Map(albums.map((a) => [a.id, a]));
  const byName = new Map<string, Album>();
  for (const a of albums) if (!byName.has(a.title)) byName.set(a.title, a);
  for (const r of records.filter((r) => r.resource === "events")) {
    const d = r.data as Record<string, string>;
    for (const name of [d.album, d.eventName])
      if (name && !byName.has(name)) byName.set(name, byId.get(r.id)!);
  }
  const photos = records
    .filter((r) => r.resource === "gallery")
    .map((r) => {
      const d = r.data as Record<string, string>;
      let album =
        byId.get(d.albumId) || (!d.albumId ? byName.get(d.album) : undefined);
      if (!album) {
        const name = d.album || "Other photos";
        const id = d.albumId || legacyAlbumId(name);
        album = byId.get(id);
        if (!album) {
          album = {
            id,
            title: name,
            coverImage: "",
            description: "",
            externalLink: "",
            photoCount: 0,
          };
          byId.set(id, album);
          albums.push(album);
        }
      }
      album.photoCount++;
      if (!album.coverImage) album.coverImage = d.src;
      return { ...d, id: r.id, albumId: album.id, album: album.title };
    });
  return { albums, photos };
}
