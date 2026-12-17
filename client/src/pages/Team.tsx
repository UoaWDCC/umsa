import { useSiteAppearance } from "../hooks/useSiteSettings";
import MemberInfo from "../components/MemberInfo";
import { useEffect } from "react";
import glassesSvg from "../assets/team/spectacles.svg";
import arms from "../assets/team/glasses-arms.svg";
import rPenSvg from "../assets/team/redpen.svg";
import bPenSvg from "../assets/team/bluepen.svg";
import noteSvg from "../assets/team/note.svg";
import rEraserSvg from "../assets/team/rederaser.svg";
import bEraserSvg from "../assets/team/blueeraser.svg";

import { useMembers } from "../hooks/useMembers";
import { COMMITTEE_ORDER } from "../types/content";
import "./Team.css";

const COMMITTEE_BG_COLORS: Record<(typeof COMMITTEE_ORDER)[number], string> = {
  presidents: "bg-[var(--color-accent1-secondary)]",
  executives: "bg-blue-400",
  marketing: "bg-accent2-primary",
  publicRelations: "bg-red-600",
  social: "bg-gray-500",
  cultural: "bg-gray-700",
  sports: "bg-[var(--color-accent1-primary)]",
  other: "bg-[var(--color-accent1-primary)]",
};

export default function Team() {
  const settings = useSiteAppearance();
  useEffect(() => {
    document.title = "Meet the Team | UMSA";
  }, []);

  const { data, isPending, isError, refetch, isFetching } = useMembers();
  const teamData = (data ?? []).map((member) => ({
    ...member,
    committee: member.committee ?? "other",
  }));
  const groups = [
    ...new Set([
      ...settings.committeeGroups.map((g) => g.key),
      ...teamData.map((m) => m.committee),
    ]),
  ];
  const ordered = groups.flatMap((group) =>
    teamData.filter((member) => member.committee === group),
  );
  const rows: (typeof ordered)[] = [];
  for (let i = 0; i < ordered.length;) {
    const count = rows.length % 7 === 2 ? 3 : 2;
    rows.push(ordered.slice(i, i + count));
    i += count;
  }

  return (
    <section className="committee-page">
      <h1 className="text-accent1-primary">
        Meet the <span className="text-accent2-primary">Team</span>
      </h1>
      {isPending && <p role="status">Loading the team…</p>}
      {isError && (
        <div role="alert">
          <p>Unable to load the team.</p>
          <button
            className="mt-3 underline"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Try again
          </button>
        </div>
      )}
      {!isPending && !isError && teamData.length === 0 && (
        <p className="text-center text-foreground-secondary">
          Team members will appear here once published.
        </p>
      )}
      {rows.map((members, i) => (
        <div className="committee-row" key={members[0].id}>
          {i === 0 && (
            <div className="committee-glasses" aria-hidden="true">
              <img src={arms} alt="" />
              <img src={glassesSvg} alt="" />
            </div>
          )}
          {i === 1 && (
            <>
              <img src={rPenSvg} alt="" className="committee-red-pen" />
              <img src={bPenSvg} alt="" className="committee-blue-pen" />
            </>
          )}
          {i === 3 && (
            <img
              src={noteSvg}
              alt=""
              loading="lazy"
              className="committee-note"
            />
          )}
          {i === 5 && (
            <>
              <img
                src={rEraserSvg}
                alt=""
                loading="lazy"
                className="committee-red-eraser"
              />
              <img
                src={bEraserSvg}
                alt=""
                loading="lazy"
                className="committee-blue-eraser"
              />
            </>
          )}
          {members.map((member) => (
            <MemberInfo
              key={member.id}
              stats={member}
              bgColor={
                COMMITTEE_BG_COLORS[
                  member.committee as keyof typeof COMMITTEE_BG_COLORS
                ]
              }
            />
          ))}
        </div>
      ))}
      {rows.length > 0 && (
        <p className="committee-year font-heading text-accent1-primary">
          <span className="text-accent2-primary">UMSA</span> {settings.clubYear}
          <br />
          Committee
        </p>
      )}
    </section>
  );
}
