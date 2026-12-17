import { useEventClock } from "../hooks/useEventClock";
import { eventHasEnded } from "../lib/eventDates";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Pagination from "../components/ui/Pagination";
import EventBanner from "../components/EventBanner";
import EventTrail from "../components/EventTrail";
import Reveal from "../components/ui/Reveal";
import stars from "../assets/decor/Group 17.svg";
import "./Events.css";
import { useEvents } from "../hooks/useEvents";
import { useSiteAppearance } from "../hooks/useSiteSettings";

const PER_PAGE = 4;

export default function Events() {
  const now = useEventClock();
  const settings = useSiteAppearance();
  const pastSection = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    document.title = "Events | UMSA";
  }, []);

  const { data: events, isPending, isError, refetch, isFetching } = useEvents();
  const FILTERS = [
    "All",
    ...new Set([
      ...settings.eventCategories,
      ...(events ?? []).map((e) => e.eventTag),
    ]),
  ];
  const [tag, setTag] = useState<string>("All");
  const [page, setPage] = useState(1);

  const { upcoming, past } = useMemo(() => {
    const decorated = (events ?? [])
      .map((e) => ({ ...e, isDone: eventHasEnded(e, +now) }))
      .filter((e) => tag === "All" || e.eventTag === tag);

    return {
      upcoming: decorated
        .filter((e) => !e.isDone)
        .sort((a, b) => +new Date(a.eventDate) - +new Date(b.eventDate)),
      past: decorated
        .filter((e) => e.isDone)
        .sort((a, b) => +new Date(b.eventDate) - +new Date(a.eventDate)),
    };
  }, [events, tag, now]);

  const pageCount = Math.max(1, Math.ceil(past.length / PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const pastOnPage = past.slice(
    (currentPage - 1) * PER_PAGE,
    currentPage * PER_PAGE,
  );

  return (
    <div className="event-page">
      <EventTrail className="absolute inset-x-0 top-[27cqw] bottom-0 -z-10 w-full" />
      <Reveal>
        <header className="event-heading">
          <h1 className="event-title">
            <span className="text-accent2-primary">Upcoming </span>
            <span className="text-accent1-primary">Events</span>
          </h1>
          <img src={stars} alt="" />
        </header>
      </Reveal>

      <div className="event-list">
        <div className="relative z-10 mt-4 mb-[clamp(26px,3cqw,46px)] flex flex-wrap justify-center gap-2">
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={tag === option}
              onClick={() => {
                setTag(option);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 font-heading text-xs uppercase tracking-wide
                transition-colors ${
                  tag === option
                    ? "bg-accent1-primary text-white"
                    : "bg-background-tertiary text-foreground-secondary hover:bg-blue-100"
                }`}
            >
              {option}
            </button>
          ))}
        </div>

        {isPending && (
          <p className="text-center text-sm text-foreground-secondary">
            Loading events…
          </p>
        )}
        {isError && (
          <div
            role="alert"
            className="relative z-10 text-center font-heading text-sm text-foreground-secondary"
          >
            <p>Couldn’t load events.</p>
            <button
              type="button"
              className="mt-3 rounded-full bg-accent1-primary px-5 py-3 text-xs uppercase text-white disabled:opacity-50"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              {isFetching ? "Loading…" : "Try again"}
            </button>
          </div>
        )}

        <div className="ticket-list">
          <AnimatePresence mode="popLayout">
            {upcoming.map((event, i) => (
              <motion.div
                key={event.id}
                layout
                exit={{ opacity: 0, scale: 0.96 }}
              >
                <EventBanner event={event} index={i} />
              </motion.div>
            ))}
          </AnimatePresence>

          {!isPending && !isError && upcoming.length === 0 && (
            <p className="text-center text-sm text-foreground-secondary">
              {tag === "All"
                ? "No upcoming events."
                : "No upcoming events in this category."}
            </p>
          )}
        </div>

        <div
          id="past"
          ref={pastSection}
          className="scroll-mt-28 pt-[clamp(50px,14cqw,200px)]"
        >
          <div className="event-heading mb-[5cqw]">
            <Reveal>
              <h2 className="event-title">
                <span className="text-accent1-primary">Past </span>
                <span className="text-accent2-primary">Events</span>
              </h2>
              <img src={stars} alt="" />
            </Reveal>
          </div>

          <div className="ticket-list">
            <AnimatePresence mode="popLayout">
              {pastOnPage.map((event, i) => (
                <motion.div
                  key={event.id}
                  layout
                  exit={{ opacity: 0, scale: 0.96 }}
                >
                  <EventBanner event={event} index={i} />
                </motion.div>
              ))}
            </AnimatePresence>

            {!isPending && !isError && past.length === 0 && (
              <p className="text-center text-sm text-foreground-secondary">
                {tag === "All"
                  ? "No past events."
                  : "No past events in this category."}
              </p>
            )}
          </div>

          <Pagination
            page={currentPage}
            pages={pageCount}
            onChange={(next) => {
              setPage(next);
              requestAnimationFrame(() =>
                pastSection.current?.scrollIntoView({
                  behavior: reduced ? "instant" : "smooth",
                  block: "start",
                }),
              );
            }}
            label="Past event pages"
            className="font-heading"
          />
        </div>
      </div>
    </div>
  );
}
