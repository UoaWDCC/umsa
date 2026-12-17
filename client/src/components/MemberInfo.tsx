import { useEffect, useId, useRef, useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { FiX } from "react-icons/fi";
import { useSiteAppearance } from "../hooks/useSiteSettings";
import heart from "../assets/team/heart.svg";
import comment from "../assets/team/comment.svg";
import send from "../assets/team/send.svg";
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
        className={`committee-card ${bgColor}`}
      >
        {stats.img ? (
          <img
            className="committee-portrait"
            src={stats.img}
            alt=""
            loading="lazy"
          />
        ) : (
          <span className="committee-portrait" />
        )}
        <span className="committee-icons">
          <img src={heart} alt="" />
          <img src={comment} alt="" />
          <img src={send} alt="" />
        </span>
        <span className="committee-role">{stats.role}</span>
        <span>{stats.fullName}</span>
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
            <p className="mb-2 text-sm text-foreground-secondary">
              {
                settings.committeeGroups.find((g) => g.key === stats.committee)
                  ?.label
              }
            </p>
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
