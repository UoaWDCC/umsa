import { useEffect, useId, useRef, useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { FiHeart, FiMessageCircle, FiSend, FiX } from "react-icons/fi";
import { useSiteAppearance } from "../hooks/useSiteSettings";
import type { Member } from "../types/content";

type Props = { stats: Member; bgColor?: string };
export default function MemberInfo({
  stats,
  bgColor = "bg-accent1-primary",
}: Props) {
  const settings = useSiteAppearance();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    else if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  const instagram = stats.instagram
    ?.replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
  const facts = settings.memberFacts
    .map((field) => ({
      label: field.label,
      value: ["degree", "ethnicity", "mbti", "favArtist"].includes(field.key)
        ? stats[field.key as "degree" | "ethnicity" | "mbti" | "favArtist"]
        : stats.facts?.[field.key],
    }))
    .filter((f) => f.value);
  return (
    <>
      <button
        type="button"
        aria-label={`View profile for ${stats.fullName}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`relative flex w-52 aspect-3/4 flex-col rounded-[10px] ${bgColor} p-3 text-left shadow-[10px_10px_0px_0px_rgba(0,0,0,0.2)] transition-transform duration-300 hover:rotate-3 hover:-translate-y-1 focus-visible:rotate-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent1-primary motion-reduce:transform-none`}
      >
        {stats.img ? (
          <img
            className="h-40 w-full rounded-[10px] object-cover"
            src={stats.img}
            alt={stats.fullName}
            loading="lazy"
          />
        ) : (
          <div className="h-40 w-full rounded-[10px] bg-white/20" />
        )}
        <span className="my-3 flex gap-1 text-white">
          <FiHeart />
          <FiMessageCircle />
          <FiSend />
        </span>
        <span className="font-heading text-sm leading-tight text-white">
          {stats.role}
        </span>
        <span className="mt-2 font-heading text-xs leading-snug text-white/90 break-words">
          {stats.fullName}
        </span>
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        className="member-profile-dialog"
        onCancel={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        <div className="member-profile-body">
          <button
            autoFocus
            type="button"
            aria-label="Close profile"
            className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white text-accent1-primary shadow-sm"
            onClick={() => setOpen(false)}
          >
            <FiX size={22} />
          </button>
          {stats.img && (
            <img
              src={stats.img}
              alt={stats.fullName}
              className="aspect-square w-full rounded-xl bg-blue-50 object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="mb-3 text-sm text-accent2-primary">{stats.role}</p>
            <h2
              id={titleId}
              className="break-words font-heading text-2xl leading-tight text-accent1-primary"
            >
              {stats.fullName}
            </h2>
            {facts.length > 0 && (
              <dl className="mt-7 grid gap-4">
                {facts.map((f) => (
                  <div key={f.label}>
                    <dt className="text-xs font-semibold text-accent1-primary">
                      {f.label}
                    </dt>
                    <dd className="mt-1 whitespace-pre-line break-words text-sm text-foreground-secondary">
                      {f.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {stats.bio && (
              <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-foreground-secondary">
                {stats.bio}
              </p>
            )}
            {instagram && (
              <a
                href={`https://www.instagram.com/${instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 text-sm text-accent1-primary"
              >
                <FaInstagram />@{instagram}
              </a>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
