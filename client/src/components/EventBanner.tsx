import { EVENT_TIME_ZONE } from "../lib/eventDates";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { FiX } from "react-icons/fi";
import { Sparkle, Starburst } from "./ui/Decor";
import { useSiteAppearance } from "../hooks/useSiteSettings";
import Photo from "./ui/Photo";
import { useCollection } from "../hooks/useCollection";
import type { Album, EventRecord } from "../types/content";

type Props = { event: EventRecord & { isDone: boolean }; index: number };
export default function EventBanner({ event, index }: Props) {
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [mode, setMode] = useState<"auto" | "open" | "closed">("auto");
  const trigger = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<number | null>(null);
  const clearHover = () => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };
  useEffect(
    () => () => {
      if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    },
    [],
  );
  const detailsId = useId();
  const albums = useCollection<Album>("albums");
  const hasPhotos = albums.data?.some(
    (a) => a.id === event.id && a.photoCount > 0,
  );
  const warm = index % 2 === 0;
  const settings = useSiteAppearance();
  const originalPalette =
    settings.primaryColour.toLowerCase() === "#2727dc" &&
    settings.secondaryColour.toLowerCase() === "#ff5252";
  const open = mode === "open" || (mode === "auto" && hovered);
  const closeDetails = (returnFocus = false) => {
    clearHover();
    setHovered(false);
    setMode("closed");
    if (returnFocus) trigger.current?.focus({ preventScroll: true });
  };
  const hasDetails = !event.isDone || !!event.eventDescription || hasPhotos;
  const when = new Date(event.eventDate).toLocaleDateString("en-NZ", {
    timeZone: EVENT_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const time = new Date(event.eventDate).toLocaleTimeString("en-NZ", {
    timeZone: EVENT_TIME_ZONE,
    timeZoneName: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <article
      className={`event-ticket ${warm ? "ticket-warm" : "ticket-cool"} ${originalPalette ? "ticket-original" : ""}`}
      data-open={hasDetails && open}
      onPointerEnter={(event) => {
        if (!hasDetails || event.pointerType !== "mouse") return;
        clearHover();
        hoverTimer.current = window.setTimeout(() => setHovered(true), 180);
      }}
      onPointerLeave={() => {
        clearHover();
        setHovered(false);
        if (mode === "closed") setMode("auto");
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          closeDetails(true);
        }
      }}
    >
      <div className="ticket-face">
        <div className="ticket-backing" aria-hidden="true" />
        <div className="ticket-front">
          <Sparkle className="ticket-star" tone={warm ? "red" : "blue"} />
          <div className="ticket-copy">
            <h3 title={event.eventName}>{event.eventName}</h3>
            {hasDetails && (
              <button
                ref={trigger}
                type="button"
                aria-label={`${open ? "Close" : "Show"} details for ${event.eventName}`}
                aria-expanded={open}
                aria-controls={detailsId}
                className="ticket-action"
                onClick={() => {
                  clearHover();
                  if (open) closeDetails();
                  else setMode("open");
                }}
              >
                <Starburst tone="cream" />
                {open ? "Close" : "Read more"}
              </button>
            )}
          </div>
          {event.eventImage ? (
            <Photo
              src={event.eventImage}
              alt={event.eventName}
              className="ticket-cover"
            />
          ) : (
            <div className="ticket-cover" aria-hidden="true" />
          )}
        </div>
      </div>
      <motion.div
        id={detailsId}
        role="region"
        aria-label={`${event.eventName} details`}
        onFocusCapture={() => setMode("open")}
        initial={false}
        animate={{
          height: hasDetails && open ? "auto" : 0,
          opacity: open ? 1 : 0,
        }}
        transition={{ duration: reduced ? 0 : 0.22 }}
        className="ticket-reveal"
        inert={!open}
        aria-hidden={!open}
      >
        <div className="ticket-details">
          <div className="event-clip">
            <Sparkle className="ticket-star" tone="cream" />
            <button
              type="button"
              className="absolute top-[14%] right-[6%] grid size-11 place-items-center"
              aria-label={`Close ${event.eventName} details`}
              onClick={() => closeDetails(true)}
            >
              <FiX size={20} />
            </button>
            {!event.isDone && (
              <dl>
                {event.location && (
                  <div className="col-span-full border-b-2 border-dashed pb-[2cqw]">
                    <dt>Location:</dt>
                    <dd>{event.location}</dd>
                  </div>
                )}
                <div>
                  <dt>Date:</dt>
                  <dd>{when}</dd>
                </div>
                <div>
                  <dt>Time:</dt>
                  <dd>{time}</dd>
                </div>
              </dl>
            )}
            {event.eventDescription && (
              <p className="whitespace-pre-line">{event.eventDescription}</p>
            )}
            {!event.isDone && event.eventLink && (
              <a
                href={event.eventLink}
                target="_blank"
                rel="noopener noreferrer"
                className="ticket-action"
              >
                Sign up
              </a>
            )}
            {hasPhotos && (
              <Link
                to={`/gallery?album=${encodeURIComponent(event.id)}`}
                className="ticket-action"
              >
                See photos
              </Link>
            )}
          </div>
        </div>
      </motion.div>
    </article>
  );
}
