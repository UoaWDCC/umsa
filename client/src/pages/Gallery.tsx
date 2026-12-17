import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCamera,
  FiExternalLink,
  FiX,
} from "react-icons/fi";
import { useAlbumPhotos } from "../hooks/useAlbumPhotos";
import Pagination from "../components/ui/Pagination";
import PageHeader from "../components/ui/PageHeader";
import { useCollection } from "../hooks/useCollection";
import type { Album } from "../types/content";

export default function Gallery() {
  const albums = useCollection<Album>("albums");
  const [params] = useSearchParams();
  const id = params.get("album");
  const selected = albums.data?.find((a) => a.id === id || a.title === id);
  const [active, setActive] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const photos = useAlbumPhotos(selected?.id, page);
  const viewerPage = active === null ? page : Math.floor(active / 24) + 1;
  const viewer = useAlbumPhotos(
    selected?.id,
    viewerPage,
    active !== null,
    false,
  );
  const shown = photos.data?.items ?? [];
  const photo = active === null ? undefined : viewer.data?.items[active % 24];
  const total =
    viewer.data?.total ?? photos.data?.total ?? selected?.photoCount ?? 0;
  const pages = photos.data?.pages ?? 1;
  const current = photos.data?.page ?? page;
  const step = (direction: number) =>
    setActive((index) =>
      index === null ? null : (index + direction + total) % Math.max(total, 1),
    );
  useEffect(() => {
    document.title = "Photos | UMSA";
  }, []);
  useEffect(() => {
    if (active !== null && !dialog.current?.open) dialog.current?.showModal();
    else if (active === null && dialog.current?.open) dialog.current.close();
  }, [active]);
  useEffect(() => {
    setPage(1);
    setActive(null);
  }, [id]);
  const loading = albums.isPending || (Boolean(selected) && photos.isPending);
  const failed = albums.isError || (Boolean(selected) && photos.isError);
  return (
    <section className="px-6 pb-20">
      <PageHeader
        title={selected ? selected.title : "Event"}
        accent={selected ? "" : "Photos"}
      />
      <div className="mx-auto max-w-6xl">
        {loading && (
          <p role="status" className="py-12 text-center">
            Loading photos…
          </p>
        )}
        {failed && (
          <div role="alert" className="py-12 text-center">
            Couldn’t load photos.{" "}
            <button
              className="underline"
              onClick={() => {
                void albums.refetch();
                void photos.refetch();
              }}
            >
              Try again
            </button>
          </div>
        )}
        {!failed && !loading && id && !selected && (
          <p className="text-center">
            This album was not found.{" "}
            <Link className="underline" to="/gallery">
              See all albums
            </Link>
          </p>
        )}
        {!id && !failed && !loading && (
          <>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {albums.data
                ?.filter((album) => album.photoCount > 0)
                .map((album, i) => (
                  <Link
                    key={album.id}
                    to={`/gallery?album=${encodeURIComponent(album.id)}`}
                    onClick={() => setPage(1)}
                    className="group rounded-xl border border-gray-150 bg-white p-4 shadow-[5px_7px_0_var(--color-accent1-primary)] transition-transform hover:-translate-y-1"
                    style={{ rotate: `${i % 2 ? 1 : -1}deg` }}
                  >
                    {album.coverImage ? (
                      <img
                        src={album.coverImage}
                        alt=""
                        loading="lazy"
                        className="aspect-[4/3] w-full rounded-lg bg-blue-50 object-cover"
                      />
                    ) : (
                      <div className="grid aspect-[4/3] place-items-center rounded-lg bg-blue-50 text-accent1-primary">
                        <FiCamera size={42} />
                      </div>
                    )}
                    <h2 className="mt-5 break-words font-heading text-lg text-accent1-primary">
                      {album.title}
                    </h2>
                    <p className="mt-2 mb-1 text-xs text-foreground-secondary">
                      {album.photoCount
                        ? `${album.photoCount} ${album.photoCount === 1 ? "photo" : "photos"}`
                        : album.externalLink
                          ? "View album"
                          : "Photos coming soon"}
                    </p>
                  </Link>
                ))}
            </div>
            {!albums.data?.some((album) => album.photoCount > 0) && (
              <p className="py-12 text-center">
                Photos will appear here after our events.
              </p>
            )}
          </>
        )}
        {selected && !failed && !loading && (
          <>
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <Link
                className="inline-flex items-center gap-2 text-sm text-accent1-primary"
                to="/gallery"
              >
                <FiArrowLeft />
                All albums
              </Link>
              {selected.externalLink && (
                <a
                  className="inline-flex items-center gap-2 rounded-full bg-accent1-primary px-5 py-3 text-sm text-white"
                  href={selected.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Full album <FiExternalLink />
                </a>
              )}
            </div>
            {selected.description && (
              <p className="mb-10 max-w-3xl whitespace-pre-line text-foreground-secondary">
                {selected.description}
              </p>
            )}
            <div
              ref={grid}
              className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
            >
              {shown.map((item, index) => (
                <button
                  key={item.id}
                  className="rounded-lg bg-white p-2 text-left shadow-md transition-transform hover:-translate-y-1"
                  onClick={() => setActive((current - 1) * 24 + index)}
                  aria-label={`View ${item.caption || "photo"}`}
                >
                  <img
                    src={item.src}
                    alt={item.caption || selected.title}
                    loading="lazy"
                    className="aspect-square w-full rounded object-cover"
                  />
                  {item.caption && (
                    <p className="p-2 text-sm text-accent1-primary">
                      {item.caption}
                    </p>
                  )}
                </button>
              ))}
            </div>
            {!shown.length && (
              <p className="py-16 text-center text-foreground-secondary">
                Photos will be added after the event.
              </p>
            )}
            <Pagination
              page={current}
              pages={pages}
              onChange={(next) => {
                setPage(next);
                grid.current?.scrollIntoView({ block: "start" });
              }}
              label="Photo pages"
            />
          </>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-label="Photo viewer"
        className="gallery-lightbox"
        onCancel={() => setActive(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setActive(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            step(1);
          }
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            step(-1);
          }
        }}
      >
        {active !== null && (
          <>
            <button
              autoFocus
              className="absolute right-5 top-5 rounded-full bg-black/40 p-3 text-white"
              aria-label="Close photo"
              onClick={() => setActive(null)}
            >
              <FiX size={26} />
            </button>
            {viewer.isPending && (
              <p role="status" className="text-center text-white">
                Loading photo…
              </p>
            )}
            {viewer.isError && (
              <div role="alert" className="text-center text-white">
                Couldn’t load this photo.{" "}
                <button
                  className="underline"
                  onClick={() => void viewer.refetch()}
                >
                  Try again
                </button>
              </div>
            )}
            {photo && (
              <figure
                className="flex h-full flex-col items-center justify-center px-14 py-20"
                onClick={(event) => {
                  if (event.target === event.currentTarget) setActive(null);
                }}
              >
                <img
                  src={photo.src}
                  alt={photo.caption || selected?.title || "Event photo"}
                  className="max-h-[70dvh] max-w-full object-contain"
                  onClick={(event) => event.stopPropagation()}
                />
                <figcaption className="mt-5 text-center text-sm text-white">
                  {photo.caption}
                  <span className="block mt-2 opacity-60">
                    {active + 1} / {total}
                  </span>
                </figcaption>
              </figure>
            )}
            {total > 1 && (
              <>
                <button
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 p-3 text-white"
                  onClick={() => step(-1)}
                >
                  <FiArrowLeft size={24} />
                </button>
                <button
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 p-3 text-white"
                  onClick={() => step(1)}
                >
                  <FiArrowRight size={24} />
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
