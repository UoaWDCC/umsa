import { useMutation } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useAlbumPhotos } from "../../hooks/useAlbumPhotos";
import Pagination from "../../components/ui/Pagination";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiEdit2,
  FiFolder,
  FiPlus,
  FiTrash2,
  FiUpload,
  FiX,
} from "react-icons/fi";
import {
  useCollection,
  useCreate,
  useUpdate,
  useRemove,
} from "../../hooks/useCollection";
import { useImageUpload } from "../../hooks/useImageUpload";
import { apiErrorMessage } from "../../lib/api";
import ImageUploadField from "../../components/admin/ImageUploadField";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import UnsavedChanges from "../../components/admin/UnsavedChanges";
import type { Album, GalleryItem } from "../../types/content";

type Upload = {
  key: string;
  file: File;
  url?: string;
  status: "waiting" | "uploading" | "saved" | "failed";
  error?: string;
};
type AlbumDraft = {
  id?: string;
  title: string;
  coverImage: string;
  description: string;
  externalLink: string;
};
export default function GalleryEditor() {
  const albums = useCollection<Album>("albums");
  const createAlbum = useCreate<Album>("albums");
  const updateAlbum = useUpdate<Album>("albums");
  const removeAlbum = useRemove("albums");
  const createPhoto = useCreate<GalleryItem>("gallery", false);
  const cache = useQueryClient();
  const updatePhoto = useUpdate<GalleryItem>("gallery");
  const removePhoto = useRemove("gallery");
  const upload = useImageUpload("umsa/gallery");
  const [params, setParams] = useSearchParams();
  const id = params.get("album");
  const selected = albums.data?.find((a) => a.id === id);
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [moveTo, setMoveTo] = useState("");
  const [deleteSelected, setDeleteSelected] = useState(false);
  const [page, setPage] = useState(1);
  const [albumPage, setAlbumPage] = useState(1);
  const [albumFilter, setAlbumFilter] = useState("all");
  const [albumSort, setAlbumSort] = useState("newest");
  const photos = useAlbumPhotos(selected?.id, page);
  const [queue, setQueue] = useState<Upload[]>([]);
  const [uploading, setUploading] = useState(false);
  const [draft, setDraft] = useState<AlbumDraft | null>(null);
  const [photoDraft, setPhotoDraft] = useState<GalleryItem | null>(null);
  const [initial, setInitial] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [coverBusy, setCoverBusy] = useState(false);
  const [deleting, setDeleting] = useState<{
    kind: "album" | "photo";
    id: string;
    title: string;
  } | null>(null);
  const [pendingAlbum, setPendingAlbum] = useState<string | null | undefined>(
    undefined,
  );
  const [discardUploads, setDiscardUploads] = useState(false);
  const [discard, setDiscard] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const uploadLock = useRef(false);
  const busy =
    coverBusy ||
    createAlbum.isPending ||
    updateAlbum.isPending ||
    updatePhoto.isPending;
  const editor = draft || photoDraft;
  const dirty = !!editor && JSON.stringify(editor) !== initial;
  useEffect(() => {
    if (editor && !dialog.current?.open) dialog.current?.showModal();
    if (!editor && dialog.current?.open) dialog.current.close();
  }, [editor]);
  const albumPhotos = photos.data?.items ?? [];
  const pages = photos.data?.pages ?? 1;
  const current = photos.data?.page ?? 1;
  const shown = albumPhotos;
  const filteredAlbums = (albums.data ?? [])
    .filter(
      (album) =>
        album.title.toLowerCase().includes(search.toLowerCase()) &&
        (albumFilter === "all" ||
          (albumFilter === "photos"
            ? album.photoCount > 0
            : albumFilter === "empty"
              ? !album.photoCount
              : !!album.eventId)),
    )
    .sort((a, b) =>
      albumSort === "name"
        ? a.title.localeCompare(b.title)
        : albumSort === "photos"
          ? b.photoCount - a.photoCount
          : (b.eventDate || b.createdAt || "").localeCompare(
              a.eventDate || a.createdAt || "",
            ),
    );
  const albumPages = Math.max(1, Math.ceil(filteredAlbums.length / 12));
  const currentAlbumPage = Math.min(albumPage, albumPages);
  const bulk = useMutation({
    mutationFn: (action: "move" | "delete") =>
      api.post("/admin/gallery/bulk", {
        ids: [...selection],
        action,
        albumId: moveTo,
      }),
    onSuccess: async (_response, action) => {
      setSelection(new Set());
      setMoveTo("");
      setDeleteSelected(false);
      setNotice(action === "move" ? "Photos moved." : "Photos deleted.");
      await Promise.all(
        ["gallery", "albums"].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
      await cache.invalidateQueries({ queryKey: ["admin", "summary"] });
    },
  });
  const chooseAlbum = (albumId?: string) => {
    if (uploadLock.current) return;
    if (queue.some((item) => item.status === "failed")) {
      setPendingAlbum(albumId ?? null);
      setDiscardUploads(true);
      return;
    }
    setParams(albumId ? { album: albumId } : {});
    setQueue([]);
    setSelection(new Set());
    setMoveTo("");
    setPage(1);
    setNotice("");
    setError("");
  };
  const editAlbum = (album?: Album) => {
    const next = album
      ? {
          id: album.id,
          title: album.title,
          coverImage: album.coverImage,
          description: album.description,
          externalLink: album.externalLink,
        }
      : { title: "", coverImage: "", description: "", externalLink: "" };
    setDraft(next);
    setInitial(JSON.stringify(next));
    setError("");
  };
  const closeEditor = () => {
    if (busy) return;
    if (dirty) {
      setDiscard(true);
      return;
    }
    setDraft(null);
    setPhotoDraft(null);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    try {
      if (draft) {
        const saved = draft.id
          ? await updateAlbum.mutateAsync(draft as Album)
          : await createAlbum.mutateAsync(draft as Album);
        setDraft(null);
        setParams({ album: saved.id });
      } else if (photoDraft) {
        await updatePhoto.mutateAsync(photoDraft);
        setPhotoDraft(null);
      }
      setNotice("Changes saved.");
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };
  const runUploads = async (batch: Upload[]) => {
    if (!selected || uploadLock.current) return;
    uploadLock.current = true;
    setUploading(true);
    setNotice("");
    const album = selected;
    const patch = (key: string, values: Partial<Upload>) =>
      setQueue((current) =>
        current.map((v) => (v.key === key ? { ...v, ...values } : v)),
      );
    try {
      for (const item of batch) {
        if (item.status === "saved") continue;
        patch(item.key, { status: "uploading", error: undefined });
        let url = item.url;
        try {
          if (!url) {
            url = (await upload.mutateAsync(item.file)).url;
            patch(item.key, { url });
          }
          await createPhoto.mutateAsync({
            src: url!,
            caption: item.file.name.replace(/\.[^.]+$/, ""),
            album: album.title,
            albumId: album.id,
          } as GalleryItem);
          patch(item.key, { status: "saved" });
        } catch (err) {
          patch(item.key, {
            status: "failed",
            url,
            error: apiErrorMessage(err),
          });
        }
      }
    } finally {
      uploadLock.current = false;
      setUploading(false);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["gallery"] }),
        cache.invalidateQueries({ queryKey: ["albums"] }),
        cache.invalidateQueries({ queryKey: ["admin", "summary"] }),
      ]);
    }
  };
  const addFiles = (files: FileList | null) => {
    if (!files || !selected || uploadLock.current) return;
    const list = Array.from(files);
    if (list.length > 20) {
      setError("Choose up to 20 photos at a time.");
      return;
    }
    if (
      list.some(
        (f) =>
          f.size > 5 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp"].includes(f.type),
      )
    ) {
      setError("Choose JPEG, PNG or WebP photos under 5 MB each.");
      return;
    }
    const next = list.map((file) => ({
      key: crypto.randomUUID(),
      file,
      status: "waiting" as const,
    }));
    setError("");
    setQueue(next);
    void runUploads(next);
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    setError("");
    try {
      if (deleting.kind === "album") {
        await removeAlbum.mutateAsync(deleting.id);
        chooseAlbum();
      } else await removePhoto.mutateAsync(deleting.id);
      setDeleting(null);
      setNotice("Deleted.");
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };
  return (
    <>
      <UnsavedChanges
        dirty={dirty || uploading || queue.some((q) => q.status === "failed")}
      />
      <div className="admin-page-heading">
        <div>
          {id && (
            <button
              className="mb-3 inline-flex items-center gap-2 text-xs text-foreground-secondary"
              disabled={uploading}
              onClick={() => chooseAlbum()}
            >
              <FiArrowLeft /> All albums
            </button>
          )}
          <h1>{selected?.title ?? "Gallery"}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {selected ? (
            <>
              <button
                className="admin-button secondary"
                disabled={uploading}
                onClick={() => editAlbum(selected)}
              >
                <FiEdit2 />
                Album details
              </button>
              <a
                className="admin-button secondary"
                href={`/gallery?album=${selected.id}`}
                target="_blank"
                rel="noreferrer"
              >
                View album ↗
              </a>
            </>
          ) : (
            <button className="admin-button" onClick={() => editAlbum()}>
              <FiPlus />
              Add album
            </button>
          )}
        </div>
      </div>
      {(albums.isPending || (Boolean(selected) && photos.isPending)) && (
        <p role="status" className="admin-panel">
          Loading gallery…
        </p>
      )}
      {(albums.isError || (Boolean(selected) && photos.isError)) && (
        <p role="alert" className="admin-panel">
          Could not load the gallery.{" "}
          <button
            className="underline"
            onClick={() => {
              void albums.refetch();
              void photos.refetch();
            }}
          >
            Try again
          </button>
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 text-sm">
          {notice}
        </p>
      )}
      {error && !editor && !deleting && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {id && !selected && !albums.isPending && !albums.isError && (
        <p className="admin-panel">
          This album was not found.{" "}
          <button className="underline" onClick={() => chooseAlbum()}>
            Back to albums
          </button>
        </p>
      )}
      {!id && (
        <>
          <div className="admin-toolbar">
            <input
              className="admin-input max-w-sm"
              type="search"
              aria-label="Search albums"
              placeholder="Search albums…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setAlbumPage(1);
              }}
            />
            <select
              className="admin-input max-w-48"
              aria-label="Filter albums"
              value={albumFilter}
              onChange={(e) => {
                setAlbumFilter(e.target.value);
                setAlbumPage(1);
              }}
            >
              <option value="all">All albums</option>
              <option value="photos">With photos</option>
              <option value="empty">Empty albums</option>
              <option value="event">Event albums</option>
            </select>
            <select
              className="admin-input max-w-48"
              aria-label="Sort albums"
              value={albumSort}
              onChange={(e) => {
                setAlbumSort(e.target.value);
                setAlbumPage(1);
              }}
            >
              <option value="newest">Newest first</option>
              <option value="name">Name</option>
              <option value="photos">Most photos</option>
            </select>
          </div>
          <div className="admin-album-grid">
            {filteredAlbums
              .slice((currentAlbumPage - 1) * 12, currentAlbumPage * 12)
              .map((album) => (
                <article key={album.id} className="admin-panel !p-4">
                  <button
                    className="w-full text-left"
                    onClick={() => chooseAlbum(album.id)}
                  >
                    {album.coverImage ? (
                      <img
                        className="admin-album-cover"
                        src={album.coverImage}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <span className="admin-album-cover grid place-items-center">
                        <FiFolder size={38} />
                      </span>
                    )}
                    <h2 className="mt-4 mb-2 break-words">{album.title}</h2>
                    <p className="text-xs text-foreground-secondary">
                      {album.photoCount}{" "}
                      {album.photoCount === 1 ? "photo" : "photos"}
                      {album.eventId ? " · Event album" : ""}
                    </p>
                  </button>
                </article>
              ))}
          </div>
          <Pagination
            page={currentAlbumPage}
            pages={albumPages}
            onChange={setAlbumPage}
            label="Album pages"
          />
          {filteredAlbums.length === 0 && (
            <div className="admin-empty">
              <FiFolder size={30} />
              <h2>
                {albums.data?.length ? "No matching albums" : "No albums yet"}
              </h2>
            </div>
          )}
        </>
      )}
      {selected && (
        <>
          <section className="admin-panel mb-6">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <h2>Add photos</h2>
              </div>
              <label className="admin-button admin-file-button">
                <FiUpload />
                {uploading ? "Uploading…" : "Choose photos"}
                <input
                  type="file"
                  aria-label="Upload album photos"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  disabled={
                    uploading || queue.some((q) => q.status === "failed")
                  }
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            {queue.some((q) => q.status === "failed") && !uploading && (
              <button
                type="button"
                className="mt-4 text-xs underline"
                onClick={() => setDiscardUploads(true)}
              >
                Clear failed uploads
              </button>
            )}
            {queue.length > 0 && (
              <div className="mt-5 space-y-2" aria-live="polite">
                {queue.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-wrap justify-between gap-2 border-t border-gray-100 py-2 text-xs"
                  >
                    <span className="max-w-full truncate">
                      {item.file.name}
                    </span>
                    <span
                      className={item.status === "failed" ? "text-red-700" : ""}
                    >
                      {item.status === "saved"
                        ? "Saved"
                        : item.status === "uploading"
                          ? "Uploading…"
                          : item.status === "waiting"
                            ? "Waiting"
                            : item.error}
                    </span>
                  </div>
                ))}
                {queue.some((q) => q.status === "failed") && !uploading && (
                  <button
                    className="admin-button secondary"
                    onClick={() =>
                      void runUploads(
                        queue.filter((q) => q.status === "failed"),
                      )
                    }
                  >
                    Retry failed uploads
                  </button>
                )}
              </div>
            )}
          </section>
          {selected.eventId && (
            <p className="mb-5 text-sm">
              Linked to an event ·{" "}
              <Link className="underline" to="/admin/events">
                Manage events
              </Link>
            </p>
          )}
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button
              className="admin-button secondary"
              disabled={uploading || bulk.isPending || !shown.length}
              onClick={() =>
                setSelection(new Set(shown.map((photo) => photo.id)))
              }
            >
              Select page
            </button>
            {selection.size > 0 && (
              <>
                <span className="text-sm">{selection.size} selected</span>
                <button
                  className="text-sm underline"
                  disabled={bulk.isPending}
                  onClick={() => setSelection(new Set())}
                >
                  Clear selection
                </button>
                <select
                  className="admin-input max-w-60"
                  aria-label="Move selected photos to"
                  value={moveTo}
                  onChange={(e) => setMoveTo(e.target.value)}
                  disabled={uploading || bulk.isPending}
                >
                  <option value="">Choose destination album</option>
                  {albums.data
                    ?.filter((album) => album.id !== selected.id)
                    .map((album) => (
                      <option key={album.id} value={album.id}>
                        {album.title}
                      </option>
                    ))}
                </select>
                <button
                  className="admin-button secondary"
                  disabled={!moveTo || uploading || bulk.isPending}
                  onClick={() => bulk.mutate("move")}
                >
                  Move photos
                </button>
                <button
                  className="admin-button danger"
                  disabled={uploading || bulk.isPending}
                  onClick={() => setDeleteSelected(true)}
                >
                  Delete selected
                </button>
              </>
            )}
            {bulk.isError && (
              <p role="alert" className="text-sm text-red-700">
                {apiErrorMessage(bulk.error)}
              </p>
            )}
          </div>
          <div className="admin-photo-grid">
            {shown.map((photo) => (
              <article className="admin-panel !p-3" key={photo.id}>
                <label className="mb-3 flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    aria-label={`Select ${photo.caption || "photo"}`}
                    checked={selection.has(photo.id)}
                    disabled={uploading || bulk.isPending}
                    onChange={(e) =>
                      setSelection((current) => {
                        const next = new Set(current);
                        if (e.target.checked) next.add(photo.id);
                        else next.delete(photo.id);
                        return next;
                      })
                    }
                  />
                  Select
                </label>
                <button
                  className="w-full text-left"
                  disabled={uploading}
                  onClick={() => {
                    setPhotoDraft({ ...photo });
                    setInitial(JSON.stringify(photo));
                    setError("");
                  }}
                >
                  <img src={photo.src} alt={photo.caption} loading="lazy" />
                  <p className="mt-3 truncate text-xs">
                    {photo.caption || "Untitled photo"}
                  </p>
                </button>
                <div className="mt-3 flex justify-between gap-2">
                  <button
                    className="text-xs underline"
                    disabled={uploading || updateAlbum.isPending}
                    onClick={async () => {
                      try {
                        await updateAlbum.mutateAsync({
                          ...selected,
                          coverImage: photo.src,
                        });
                        setNotice("Album cover updated.");
                      } catch (err) {
                        setError(apiErrorMessage(err));
                      }
                    }}
                  >
                    Use as cover
                  </button>
                  <button
                    aria-label={`Delete ${photo.caption || "photo"}`}
                    disabled={uploading}
                    className="p-1 text-gray-500"
                    onClick={() => {
                      setError("");
                      setDeleting({
                        kind: "photo",
                        id: photo.id,
                        title: photo.caption || "photo",
                      });
                    }}
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!albumPhotos.length && !photos.isPending && !photos.isError && (
            <div className="admin-empty">
              <FiFolder size={30} />
              <h2>No photos yet</h2>
            </div>
          )}
          {pages > 1 && (
            <div className="admin-pagination-row mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                className="admin-button secondary"
                aria-label="First page"
                disabled={current === 1}
                onClick={() => setPage(1)}
              >
                <FiChevronsLeft />
              </button>
              <button
                className="admin-button secondary"
                disabled={current === 1}
                onClick={() => setPage(current - 1)}
              >
                <FiArrowLeft />
                Previous
              </button>
              <span>
                {current} / {pages}
              </span>
              <button
                className="admin-button secondary"
                disabled={current === pages}
                onClick={() => setPage(current + 1)}
              >
                Next
                <FiArrowRight />
              </button>
              <button
                className="admin-button secondary"
                aria-label="Last page"
                disabled={current === pages}
                onClick={() => setPage(pages)}
              >
                <FiChevronsRight />
              </button>
            </div>
          )}
          <div className="mt-8 text-right">
            <button
              className="text-xs text-red-700 disabled:opacity-40"
              disabled={
                uploading || !!selected.eventId || selected.photoCount > 0
              }
              title={
                selected.eventId
                  ? "Remove the event first to keep this album separately"
                  : selected.photoCount
                    ? "Remove the photos first"
                    : "Delete album"
              }
              onClick={() => {
                setError("");
                setDeleting({
                  kind: "album",
                  id: selected.id,
                  title: selected.title,
                });
              }}
            >
              Delete empty album
            </button>
          </div>
        </>
      )}
      <ConfirmDialog
        open={deleteSelected}
        title={`Delete ${selection.size} photos?`}
        confirmLabel="Delete photos"
        busy={bulk.isPending}
        error={bulk.isError ? apiErrorMessage(bulk.error) : undefined}
        onCancel={() => {
          setDeleteSelected(false);
          bulk.reset();
        }}
        onConfirm={() => bulk.mutate("delete")}
      >
        The selected photos will be removed from this gallery.
      </ConfirmDialog>
      <dialog
        ref={dialog}
        className="admin-editor-dialog admin-console"
        aria-label={draft ? "Album details" : "Edit photo"}
        onCancel={(e) => {
          e.preventDefault();
          closeEditor();
        }}
      >
        {editor && (
          <form onSubmit={save}>
            <header className="admin-editor-header">
              <h2>
                {draft
                  ? draft.id
                    ? "Album details"
                    : "Add album"
                  : "Edit photo"}
              </h2>
              <button
                type="button"
                aria-label="Close editor"
                disabled={busy}
                onClick={closeEditor}
              >
                <FiX />
              </button>
            </header>
            <fieldset disabled={busy} className="admin-editor-body">
              {draft ? (
                <>
                  <label className="admin-label">
                    Album name
                    <input
                      className="admin-input mt-2"
                      required
                      maxLength={200}
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                    />
                  </label>
                  <div>
                    <span className="admin-label">Cover photo</span>
                    <ImageUploadField
                      value={draft.coverImage}
                      folder="umsa/gallery"
                      onBusy={setCoverBusy}
                      onChange={(url) =>
                        setDraft({ ...draft, coverImage: url })
                      }
                    />
                  </div>
                  <label className="admin-label">
                    Description
                    <textarea
                      className="admin-input mt-2"
                      rows={4}
                      maxLength={2000}
                      value={draft.description}
                      onChange={(e) =>
                        setDraft({ ...draft, description: e.target.value })
                      }
                    />
                  </label>
                  <label className="admin-label">
                    External album link
                    <input
                      className="admin-input mt-2"
                      type="url"
                      placeholder="https://facebook.com/…"
                      value={draft.externalLink}
                      onChange={(e) =>
                        setDraft({ ...draft, externalLink: e.target.value })
                      }
                    />
                  </label>
                </>
              ) : (
                photoDraft && (
                  <>
                    <img
                      className="max-h-72 w-full rounded-xl object-contain bg-gray-100"
                      src={photoDraft.src}
                      alt=""
                    />
                    <label className="admin-label">
                      Caption
                      <input
                        className="admin-input mt-2"
                        maxLength={200}
                        value={photoDraft.caption}
                        onChange={(e) =>
                          setPhotoDraft({
                            ...photoDraft,
                            caption: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="admin-label">
                      Album
                      <select
                        className="admin-input mt-2"
                        value={photoDraft.albumId}
                        onChange={(e) =>
                          setPhotoDraft({
                            ...photoDraft,
                            albumId: e.target.value,
                            album:
                              albums.data?.find((a) => a.id === e.target.value)
                                ?.title ?? "",
                          })
                        }
                      >
                        {albums.data?.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )
              )}
              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
            </fieldset>
            <footer className="admin-editor-actions">
              <span className="admin-save-state">
                {dirty ? "Unsaved changes" : ""}
              </span>
              <div className="flex gap-2">
                <button
                  className="admin-button secondary"
                  type="button"
                  disabled={busy}
                  onClick={closeEditor}
                >
                  Cancel
                </button>
                <button
                  className="admin-button"
                  disabled={busy || (!dirty && !!draft?.id)}
                >
                  {busy ? "Saving…" : "Save"}
                </button>
              </div>
            </footer>
          </form>
        )}
      </dialog>
      <ConfirmDialog
        open={!!deleting}
        title={`Delete ${deleting?.title ?? ""}?`}
        busy={removePhoto.isPending || removeAlbum.isPending}
        error={error}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      >
        This removes it from the website. It cannot be undone.
      </ConfirmDialog>
      <ConfirmDialog
        open={discardUploads}
        title="Clear failed uploads?"
        confirmLabel="Clear"
        onCancel={() => {
          setDiscardUploads(false);
          setPendingAlbum(undefined);
        }}
        onConfirm={() => {
          setQueue(queue.filter((q) => q.status === "saved"));
          if (pendingAlbum !== undefined) {
            setParams(pendingAlbum ? { album: pendingAlbum } : {});
            setQueue([]);
            setPage(1);
            setPendingAlbum(undefined);
          }
          setDiscardUploads(false);
        }}
      >
        Failed photos will be removed from the upload queue. Saved photos will
        stay in the album.
      </ConfirmDialog>
      <ConfirmDialog
        open={discard}
        title="Discard changes?"
        confirmLabel="Discard"
        onCancel={() => setDiscard(false)}
        onConfirm={() => {
          setDiscard(false);
          setDraft(null);
          setPhotoDraft(null);
        }}
      >
        Your changes have not been saved.
      </ConfirmDialog>
    </>
  );
}
