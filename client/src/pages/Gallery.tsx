import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiExternalLink,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { useEvents } from "../hooks/useEvents";
import { useAlbumPhotos } from "../hooks/useAlbumPhotos";
import Pagination from "../components/ui/Pagination";
import camera from "../assets/photos/camera.svg";
import stars from "../assets/decor/Group 17.svg";
import { useInView } from "motion/react";
import "./Gallery.css";
import { useCollection } from "../hooks/useCollection";
import type { Album } from "../types/content";

const ALBUMS_PER_PAGE = 2;

function AlbumStack({ album, index }: { album: Album; index: number }) {
  const [params] = useSearchParams();
  const target = new URLSearchParams(params);
  target.set("album", album.id);
  const link = useRef<HTMLAnchorElement>(null);
  const visible = useInView(link, { once: true, margin: "300px" });
  const previews = useAlbumPhotos(
    album.id,
    1,
    visible && album.photoCount > 1,
    false,
    5,
  );
  const cover = album.coverImage || previews.data?.items[0]?.src;
  const extras =
    previews.data?.items.filter((item) => item.src !== cover).slice(0, 4) ?? [];
  return (
    <Link
      ref={link}
      to={`?${target}`}
      className={`album-stack ${index % 2 ? "album-stack-reverse" : ""}`}
      aria-label={`${album.title}, ${album.photoCount} ${album.photoCount === 1 ? "photo" : "photos"}`}
    >
      {extras.map((item) => (
        <span className="album-print" key={item.id}>
          <img src={item.src} loading="lazy" alt="" />
        </span>
      ))}
      <span className="album-print album-cover">
        {cover && (
          <img src={cover} alt="" loading={index === 0 ? "eager" : "lazy"} />
        )}
        <span>{album.title}</span>
      </span>
    </Link>
  );
}

function AlbumList({ albums }: { albums: Album[] }) {
  const [params, setParams] = useSearchParams();
  const search = useRef<HTMLInputElement>(null);
  const { data: events } = useEvents();
  const names = new Map(events?.map((event) => [event.id, event.eventName]));
  const query = params.get("q") ?? "";
  const term = query.trim().toLowerCase();
  const matches = albums.filter((album) =>
    [album.title, names.get(album.eventId ?? album.id)].some((name) =>
      name?.toLowerCase().includes(term),
    ),
  );
  const pages = Math.ceil(matches.length / ALBUMS_PER_PAGE);
  const requested = Number(params.get("page"));
  const page =
    Number.isInteger(requested) && requested > 0
      ? Math.min(requested, pages || 1)
      : 1;
  const start = (page - 1) * ALBUMS_PER_PAGE;

  const updateSearch = (value: string) => {
    setParams(value ? { q: value } : {}, {
      replace: true,
      preventScrollReset: true,
    });
  };

  return (
    <>
      <div role="search" className="album-search">
        <FiSearch aria-hidden="true" size={22} />
        <input
          ref={search}
          type="search"
          aria-label="Search events and albums"
          placeholder="Search events and albums"
          value={query}
          onChange={(e) => updateSearch(e.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              updateSearch("");
              search.current?.focus();
            }}
          >
            <FiX size={22} />
          </button>
        )}
      </div>
      <p
        role="status"
        className={matches.length ? "sr-only" : "py-12 text-center"}
      >
        {matches.length
          ? `${matches.length} albums, page ${page} of ${pages}`
          : "No matching albums."}
      </p>
      {matches.slice(start, start + ALBUMS_PER_PAGE).map((album, i) => (
        <div key={album.id}>
          <AlbumStack album={album} index={i} />
          {i === 0 && <img className="album-camera" src={camera} alt="" />}
        </div>
      ))}
      <Pagination
        page={page}
        pages={pages}
        label="Album pages"
        onChange={(next) => {
          const updated = new URLSearchParams(params);
          if (next === 1) updated.delete("page");
          else updated.set("page", String(next));
          setParams(updated);
        }}
      />
    </>
  );
}

export default function Gallery() {
  const albums = useCollection<Album>("albums");
  const published = albums.data?.filter((album) => album.photoCount > 0) ?? [];
  const [params] = useSearchParams();
  const id = params.get("album");
  const listParams = new URLSearchParams(params);
  listParams.delete("album");
  const listUrl = listParams.size ? `/gallery?${listParams}` : "/gallery";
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
    <section className="gallery-page">
      <header className="gallery-heading">
        <h1 className="text-accent1-primary">
          {selected ? (
            selected.title
          ) : (
            <>
              Event <span className="text-accent2-primary">Photos</span>
            </>
          )}
        </h1>
        <img src={stars} alt="" />
      </header>
      <div className={id ? "mx-auto max-w-6xl px-6" : ""}>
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
                if (selected) void photos.refetch();
              }}
            >
              Try again
            </button>
          </div>
        )}
        {!failed && !loading && id && !selected && (
          <p className="text-center">
            This album was not found.{" "}
            <Link className="underline" to={listUrl}>
              See all albums
            </Link>
          </p>
        )}
        {!id && !failed && !loading && (
          <>
            {published.length > 0 && <AlbumList albums={published} />}
            {!published.length && (
              <>
                <p className="album-empty">
                  Photos will appear here after our events.
                </p>
                <img className="album-camera" src={camera} alt="" />
              </>
            )}
          </>
        )}
        {selected && !failed && !loading && (
          <>
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <Link
                className="inline-flex items-center gap-2 text-sm text-accent1-primary"
                to={listUrl}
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
