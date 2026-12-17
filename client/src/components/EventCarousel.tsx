import { eventHasEnded } from "../lib/eventDates";
import { useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "motion/react";
import rightArrow from "../assets/right_arrow.svg";
import leftArrow from "../assets/left_arrow.svg";
import { useCollection } from "../hooks/useCollection";
import type { Album, EventRecord } from "../types/content";

const WIDE_QUERY = "(min-width: 640px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(WIDE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// 3 cards side by side from the sm breakpoint, one at a time on phones
function useVisibleCount() {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => true,
  );
  return wide ? 3 : 1;
}

export default function EventCarousel({ events }: { events: EventRecord[] }) {
  const albums = useCollection<Album>("albums");
  const [position, setPosition] = useState(0);
  const reduced = useReducedMotion();
  const visible = useVisibleCount();
  if (!events.length)
    return (
      <p className="text-center text-sm text-foreground-secondary">
        No events scheduled
      </p>
    );
  const canScroll = events.length > visible;
  const visibleEvents = canScroll
    ? Array.from(
        { length: visible },
        (_, offset) => events[(position + offset) % events.length],
      )
    : events;
  const move = (step: number) =>
    setPosition((current) => (current + step + events.length) % events.length);

  return (
    <div className="flex items-center justify-center gap-3 px-2 sm:gap-5">
      {canScroll && (
        <button
          type="button"
          aria-label="Previous events"
          onClick={() => move(-1)}
          className="grid min-h-11 min-w-11 shrink-0 place-items-center"
        >
          <img src={leftArrow} alt="" className="h-10 w-auto sm:h-16" />
        </button>
      )}
      <div
        className={`grid min-w-0 flex-1 justify-center gap-5 ${visibleEvents.length === 3 ? "grid-cols-3" : "grid-flow-col auto-cols-[minmax(0,14rem)]"}`}
      >
        {visibleEvents.map((event, counter) => {
          const featured = visibleEvents.length < 3 || counter === 1;
          return (
            <motion.a
              key={event.id}
              href={
                eventHasEnded(event)
                  ? albums.data?.some(
                      (a) => a.id === event.id && a.photoCount > 0,
                    )
                    ? `/gallery?album=${event.id}`
                    : "/events#past"
                  : event.eventLink || "/events"
              }
              target={
                !eventHasEnded(event) && event.eventLink ? "_blank" : undefined
              }
              rel={event.eventLink ? "noopener noreferrer" : undefined}
              className="mx-auto block w-full max-w-56"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{
                opacity: featured ? 1 : 0.7,
                y: 0,
              }}
              whileHover={reduced ? undefined : { opacity: 1, scale: 1.03 }}
            >
              {event.eventImage ? (
                <img
                  src={event.eventImage}
                  alt={event.eventName}
                  className="aspect-[3/4] w-full rounded-md object-cover"
                  loading="lazy"
                />
              ) : (
                <div
                  className="aspect-[3/4] w-full rounded-md bg-blue-50"
                  aria-hidden="true"
                />
              )}
              <p
                className={`mt-3 line-clamp-2 text-center font-heading text-sm break-words ${
                  featured ? "text-accent1-primary" : "text-accent1-secondary"
                }`}
              >
                {event.eventName}
              </p>
            </motion.a>
          );
        })}
      </div>
      {canScroll && (
        <button
          type="button"
          aria-label="Next events"
          onClick={() => move(1)}
          className="grid min-h-11 min-w-11 shrink-0 place-items-center"
        >
          <img src={rightArrow} alt="" className="h-10 w-auto sm:h-16" />
        </button>
      )}
    </div>
  );
}
