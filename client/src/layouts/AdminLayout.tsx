import { hasPermission, routePermission } from "../lib/adminAccess";
import { Suspense, useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  FiCalendar,
  FiExternalLink,
  FiGrid,
  FiHelpCircle,
  FiHome,
  FiImage,
  FiLogOut,
  FiMenu,
  FiSettings,
  FiTag,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useLogout, useMe } from "../hooks/useAuth";
import { useSiteAppearance } from "../hooks/useSiteSettings";
import logo from "../assets/brand/umsa-logo.png";
import "../admin.css";

const GROUPS = [
  {
    label: "Website",
    items: [
      { to: "/admin", label: "Overview", Icon: FiGrid },
      { to: "/admin/home-content", label: "Homepage", Icon: FiHome },
      {
        to: "/admin/settings?section=Links",
        label: "Signup & contact",
        Icon: FiExternalLink,
      },
      { to: "/admin/events", label: "Events", Icon: FiCalendar },
      { to: "/admin/team", label: "Team", Icon: FiUsers },
      { to: "/admin/sponsors", label: "Sponsors", Icon: FiTag },
      { to: "/admin/gallery", label: "Gallery", Icon: FiImage },
      { to: "/admin/faqs", label: "FAQs", Icon: FiHelpCircle },
    ],
  },
  {
    label: "Manage",
    items: [
      { to: "/admin/settings", label: "Site settings", Icon: FiSettings },
      { to: "/admin/admin-adder", label: "Admin accounts", Icon: FiUsers },
    ],
  },
];

export default function AdminLayout() {
  const me = useMe();
  const logout = useLogout();
  const settings = useSiteAppearance();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const current =
    (
      GROUPS.flatMap((group) => group.items).find(
        (item) => item.to === location.pathname + location.search,
      ) ??
      GROUPS.flatMap((group) => group.items).find(
        (item) => item.to === location.pathname,
      )
    )?.label ?? "Admin account";
  useEffect(() => {
    document.title = `${current} | UMSA Admin`;
    document.getElementById("admin-main")?.focus({ preventScroll: true });
  }, [location.pathname, current]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && navOpen) {
        setNavOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [navOpen]);
  if (me.isPending)
    return (
      <div className="admin-console admin-auth-status" role="status">
        Checking login…
      </div>
    );
  if (me.isError)
    return (
      <div className="admin-console admin-auth-status">
        <p role="alert">Could not check your session.</p>
        <button className="admin-button" onClick={() => void me.refetch()}>
          Try again
        </button>
      </div>
    );
  if (!me.data) return <Navigate to="/admin/login" replace />;

  const allowed = (to: string) => {
    const permission = routePermission(to.split("?")[0]);
    return permission === "owner"
      ? me.data?.role === "owner"
      : !permission || hasPermission(me.data, permission);
  };
  const required = routePermission(location.pathname);
  const ownAccount =
    location.pathname.startsWith("/admin/admins/") &&
    decodeURIComponent(location.pathname.slice("/admin/admins/".length)) ===
      me.data.email;
  const denied =
    required === "owner"
      ? me.data.role !== "owner"
      : required
        ? !hasPermission(me.data, required)
        : location.pathname.startsWith("/admin/admins/") &&
          !ownAccount &&
          me.data.role !== "owner";
  const navigation = (
    <>
      {GROUPS.filter((group) =>
        group.items.some((item) => allowed(item.to)),
      ).map((group) => (
        <div key={group.label} className="admin-nav-group">
          <p className="admin-eyebrow">{group.label}</p>
          <nav aria-label={group.label}>
            {group.items
              .filter((item) => allowed(item.to))
              .map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  onClick={() => setNavOpen(false)}
                  className={({ isActive }) =>
                    `admin-nav-link ${isActive && (to.includes("?") ? location.search === `?${to.split("?")[1]}` : to !== "/admin/settings" || new URLSearchParams(location.search).get("section") !== "Links") ? "is-active" : ""}`
                  }
                >
                  <Icon size={17} />
                  {label}
                </NavLink>
              ))}
          </nav>
        </div>
      ))}
      <div className="admin-sidebar-bottom">
        <Link
          to={`/admin/admins/${encodeURIComponent(me.data.email)}`}
          onClick={() => setNavOpen(false)}
          className="admin-account-link"
        >
          <span className="admin-avatar">{me.data.email[0].toUpperCase()}</span>
          <span>
            <strong>My account</strong>
            <small>{me.data.email}</small>
          </span>
        </Link>
        <button
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="admin-signout"
        >
          <FiLogOut size={16} />
          {logout.isPending ? "Logging out…" : "Log out"}
        </button>
        {logout.isError && (
          <p role="alert" className="admin-error">
            Could not log out. Try again.
          </p>
        )}
      </div>
    </>
  );
  return (
    <div className="admin-console">
      <a href="#admin-main" className="admin-skip">
        Skip to content
      </a>
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          <img src={settings.logo || logo} alt="" />
          <span>
            UMSA<span>Admin console</span>
          </span>
        </Link>
        {navigation}
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="flex items-center gap-3">
            <button
              ref={toggle}
              type="button"
              className="admin-menu-toggle"
              aria-label={navOpen ? "Close menu" : "Open menu"}
              aria-expanded={navOpen}
              aria-controls="admin-mobile-nav"
              onClick={() => setNavOpen(!navOpen)}
            >
              {navOpen ? <FiX size={22} /> : <FiMenu size={22} />}
            </button>
            <span className="admin-breadcrumb">
              UMSA <span>/</span> <strong>{current}</strong>
            </span>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-site-link"
          >
            View website <FiExternalLink size={14} />
          </a>
        </header>
        {navOpen && (
          <div id="admin-mobile-nav" className="admin-mobile-nav">
            {navigation}
          </div>
        )}
        <main id="admin-main" tabIndex={-1} className="admin-main">
          <Suspense fallback={<p role="status">Loading…</p>}>
            {denied ? (
              <section className="admin-panel">
                <h1>Access restricted</h1>
                <p className="mt-4 text-sm">
                  Your account does not have access to this section.
                </p>
                <Link to="/admin" className="admin-button mt-5">
                  Overview
                </Link>
              </section>
            ) : (
              <Outlet />
            )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
