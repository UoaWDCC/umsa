import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  FiArrowUpRight,
  FiCalendar,
  FiHelpCircle,
  FiHome,
  FiImage,
  FiSettings,
  FiTag,
  FiUsers,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { useSiteAppearance } from "../../hooks/useSiteSettings";
import mascot from "../../assets/icons/umsa_cool.png";

const SECTIONS = [
  {
    name: "Homepage",
    to: "home-content",
    Icon: FiHome,
    note: "Text & introduction video",
    key: "",
  },
  {
    name: "Events",
    to: "events",
    Icon: FiCalendar,
    note: "Dates, details & event links",
    key: "events",
  },
  {
    name: "Team",
    to: "team",
    Icon: FiUsers,
    note: "Committee members & profiles",
    key: "members",
  },
  {
    name: "Sponsors",
    to: "sponsors",
    Icon: FiTag,
    note: "Partners & member offers",
    key: "sponsors",
  },
  {
    name: "Gallery",
    to: "gallery",
    Icon: FiImage,
    note: "Photos & albums",
    key: "gallery",
  },
  {
    name: "FAQs",
    to: "faqs",
    Icon: FiHelpCircle,
    note: "Questions & answers",
    key: "faqs",
  },
];
export default function Overview() {
  const settings = useSiteAppearance();
  const summary = useQuery({
    queryKey: ["admin", "summary"],
    queryFn: () =>
      api
        .get<Record<string, number>>("/admin/summary")
        .then((response) => response.data),
  });
  return (
    <>
      <section className="admin-overview-banner">
        <div>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.18em] text-white/70">
            UMSA · Website admin
          </p>
          <h1>Website overview</h1>
        </div>
        <img src={settings.mascotCap || mascot} alt="" />
      </section>
      <div className="admin-page-heading">
        <h2 className="text-sm font-semibold">Your website</h2>
        <Link
          className="inline-flex items-center gap-2 text-xs text-accent1-primary"
          to="/admin/settings"
        >
          <FiSettings size={14} /> Site settings <FiArrowUpRight />
        </Link>
      </div>
      {summary.isError && (
        <p role="status" className="mb-4 text-xs text-foreground-secondary">
          Counts are unavailable.{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void summary.refetch()}
          >
            Try again
          </button>
        </p>
      )}
      <div className="admin-overview-grid">
        {SECTIONS.map(({ name, to, Icon, note, key }) => (
          <Link key={to} to={`/admin/${to}`} className="admin-overview-card">
            <strong>
              {key && !summary.isError ? (
                summary.isPending ? (
                  "—"
                ) : (
                  (summary.data?.[key] ?? 0)
                )
              ) : (
                <FiArrowUpRight size={18} />
              )}
            </strong>
            <span className="admin-overview-icon">
              <Icon size={19} />
            </span>
            <h2>{name}</h2>
            <p>{note}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
