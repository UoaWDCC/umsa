import { EVENT_TIME_ZONE } from "../lib/eventDates";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { FiChevronDown, FiX } from "react-icons/fi";
import { Sparkle, Starburst } from "./ui/Decor";
import Photo from "./ui/Photo";
import { useCollection } from "../hooks/useCollection";
import { UMSA_LINKTREE, type Album, type EventRecord } from "../types/content";

type Props = { event: EventRecord & { isDone: boolean }; index: number };
const PINK = {
  fill: "bg-red-50",
  ink: "text-[var(--color-accent2-ink)]",
  rule: "border-accent2-primary",
  shadow: "drop-shadow(10px 15px 0 var(--color-accent2-primary))",
};
const LILAC = {
  fill: "bg-blue-50",
  ink: "text-accent1-primary",
  rule: "border-accent1-primary",
  shadow: "drop-shadow(10px 15px 0 var(--color-accent1-primary))",
};
const PILL =
  "ml-[12%] flex h-[7cqw] min-h-11 w-[80%] items-center justify-center gap-[1.4cqw] rounded-full font-heading text-[clamp(9px,1.9cqw,16px)] tracking-[.14em] uppercase transition-transform hover:scale-105 ";
const LABEL =
  "font-heading text-[clamp(12px,1.7cqw,15px)] tracking-[.1em] uppercase underline";
const VALUE =
  "font-heading text-[clamp(12px,1.6cqw,14px)] tracking-[.06em] uppercase";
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
  const body = warm ? PINK : LILAC;
  const plate = warm ? LILAC : PINK;
  const pill = warm
    ? "bg-red-250 text-[var(--color-accent2-ink)]"
    : "bg-blue-250 text-[var(--color-accent1-ink)]";
  const open = mode === "open" || (mode === "auto" && hovered);
  const closeDetails = (returnFocus = false) => {
    clearHover();
    setHovered(false);
    setMode("closed");
    if (returnFocus) trigger.current?.focus({ preventScroll: true });
  };
  const hasDetails = !event.isDone || !!event.eventDescription;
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
      className={`event-ticket relative isolate w-full pb-[5cqw] md:w-[86%] ${warm ? "md:mr-auto" : "md:ml-auto"}`}
      style={{ containerType: "inline-size" }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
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
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-y-[12.3%] -translate-x-[1.8%]"
          style={{ filter: plate.shadow }}
        >
          <div className={`event-clip h-full w-full ${plate.fill}`} />
        </div>
        <div className="relative z-10" style={{ filter: body.shadow }}>
          <div
            className={`event-clip relative aspect-[825/470] w-full sm:aspect-825/301 ${body.fill}`}
          >
            <Sparkle
              className="absolute top-[21%] left-[7.8%] w-[8.4cqw]"
              tone={warm ? "red" : "blue"}
            />
            <div className="absolute top-1/2 left-[24.7%] flex w-[40%] -translate-y-1/2 flex-col items-start gap-[1.2cqw]">
              {!event.isDone && (
                <time
                  dateTime={event.eventDate}
                  className={`font-heading text-[clamp(11px,1.5cqw,13px)] leading-relaxed ${body.ink}`}
                >
                  {new Date(event.eventDate).toLocaleDateString("en-NZ", {
                    timeZone: EVENT_TIME_ZONE,
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
              )}
              <h3
                title={event.eventName}
                className={`line-clamp-2 break-words font-heading text-[clamp(16px,4.6cqw,46px)] sm:line-clamp-2 leading-[1.05] ${body.ink}`}
              >
                {event.eventName}
              </h3>
              {event.isDone ? (
                hasPhotos && (
                  <Link
                    to={`/gallery?album=${encodeURIComponent(event.id)}`}
                    className={PILL + pill}
                  >
                    <Starburst
                      className="w-[2.4cqw] shrink-0"
                      tone={warm ? "red" : "blue"}
                    />
                    See photos
                  </Link>
                )
              ) : (
                <a
                  href={event.eventLink || UMSA_LINKTREE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={PILL + pill}
                >
                  <Starburst
                    className="w-[2.4cqw] shrink-0"
                    tone={warm ? "red" : "blue"}
                  />
                  Sign up
                </a>
              )}
              {hasDetails && (
                <button
                  ref={trigger}
                  type="button"
                  aria-label={`${open ? "Close" : "Show"} details for ${event.eventName}`}
                  aria-expanded={open}
                  aria-controls={detailsId}
                  className={`ml-[12%] flex min-h-11 w-[80%] items-center justify-center gap-2 font-heading text-[clamp(11px,1.5cqw,13px)] tracking-[.1em] uppercase ${body.ink}`}
                  onClick={() => {
                    clearHover();
                    if (open) closeDetails();
                    else setMode("open");
                  }}
                >
                  {open ? "Close details" : "Details"}
                  <FiChevronDown
                    className={`transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </button>
              )}
            </div>
            {event.eventImage ? (
              <Photo
                src={event.eventImage}
                alt={event.eventName}
                className="absolute top-[12.3%] left-[67.4%] h-[76.4%] w-[23.4%] border-[.7cqw] border-background-primary bg-gray-100 object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute top-[12.3%] left-[67.4%] h-[76.4%] w-[23.4%] border-[.7cqw] border-background-primary bg-gray-100"
              />
            )}
          </div>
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
          marginTop: hasDetails && open ? "2cqw" : 0,
        }}
        transition={{ duration: reduced ? 0 : 0.22 }}
        className="relative overflow-hidden"
        inert={!open}
        aria-hidden={!open}
      >
        <div
          className={`event-clip relative py-[5cqw] pr-[9%] pl-[24.7%] ${plate.fill} ${plate.ink}`}
        >
          <Sparkle
            className="absolute top-[5cqw] left-[7.8%] w-[6cqw]"
            tone={warm ? "blue" : "red"}
          />
          <div className="mb-5 flex items-start justify-between gap-4">
            <h4 className="min-w-0 break-words font-heading text-[clamp(12px,1.9cqw,17px)] leading-relaxed uppercase">
              {event.eventName}
            </h4>
            <button
              type="button"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-current transition-colors hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2"
              aria-label={`Close ${event.eventName} details`}
              onClick={() => closeDetails(true)}
            >
              <FiX size={20} />
            </button>
          </div>
          {event.eventDescription && (
            <p className="whitespace-pre-line break-words font-heading text-[clamp(12px,1.8cqw,15px)] leading-[1.9] tracking-[.04em] uppercase">
              {event.eventDescription}
            </p>
          )}
          {!event.isDone && (
            <dl
              className={`mt-[3cqw] flex flex-wrap gap-x-[6cqw] gap-y-[2cqw] border-t border-dashed pt-[3cqw] ${plate.rule}`}
            >
              {event.location && (
                <div>
                  <dt className={LABEL}>Location:</dt>
                  <dd className={`${VALUE} mt-2`}>{event.location}</dd>
                </div>
              )}
              <div>
                <dt className={LABEL}>Date:</dt>
                <dd className={`${VALUE} mt-2`}>{when}</dd>
              </div>
              <div>
                <dt className={LABEL}>Time:</dt>
                <dd className={`${VALUE} mt-2`}>{time}</dd>
              </div>
            </dl>
          )}
        </div>
      </motion.div>
    </article>
  );
}
