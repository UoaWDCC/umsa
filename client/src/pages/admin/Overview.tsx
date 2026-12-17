import { useMe } from "../../hooks/useAuth";
import { hasPermission, routePermission } from "../../lib/adminAccess";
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
    key: "",
  },
  {
    name: "Events",
    to: "events",
    Icon: FiCalendar,
    key: "events",
  },
  {
    name: "Team",
    to: "team",
    Icon: FiUsers,
    key: "members",
  },
  {
    name: "Sponsors",
    to: "sponsors",
    Icon: FiTag,
    key: "sponsors",
  },
  {
    name: "Gallery",
    to: "gallery",
    Icon: FiImage,
    key: "gallery",
  },
  {
    name: "FAQs",
    to: "faqs",
    Icon: FiHelpCircle,
    key: "faqs",
  },
];
export default function Overview() {
  const settings = useSiteAppearance();
  const me = useMe().data;
  const sections = SECTIONS.filter((section) => {
    const permission = routePermission(`/admin/${section.to}`);
    return (
      permission && permission !== "owner" && hasPermission(me, permission)
    );
  });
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
          <h1>Website overview</h1>
        </div>
        <img src={settings.mascotCap || mascot} alt="" />
      </section>
      <div className="admin-page-heading">
        <h2 className="text-sm font-semibold">Your website</h2>
        {hasPermission(me, "settings") && (
          <Link
            className="inline-flex items-center gap-2 text-xs text-accent1-primary"
            to="/admin/settings"
          >
            <FiSettings size={14} /> Site settings <FiArrowUpRight />
          </Link>
        )}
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
      {!sections.length && (
        <p className="admin-panel">
          No editing sections have been assigned to your account. Ask an owner
          to update your access.
        </p>
      )}
      <div className="admin-overview-grid">
        {sections.map(({ name, to, Icon, key }) => (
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
          </Link>
        ))}
      </div>
    </>
  );
}
