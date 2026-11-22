import { lazy } from "react";

export const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
export const AdminLogin = lazy(() => import("./pages/admin/Login"));
export const HomeContentEditor = lazy(
  () => import("./pages/admin/HomeContentEditor"),
);

const editors = () => import("./pages/admin/editors");
export const EventsEditor = lazy(() =>
  editors().then((m) => ({ default: m.EventsEditor })),
);
export const FaqEditor = lazy(() =>
  editors().then((m) => ({ default: m.FaqEditor })),
);
export const GalleryEditor = lazy(() => import("./pages/admin/GalleryEditor"));
export const SponsorsEditor = lazy(() =>
  editors().then((m) => ({ default: m.SponsorsEditor })),
);
export const TeamEditor = lazy(() =>
  editors().then((m) => ({ default: m.TeamEditor })),
);

export const SiteSettingsEditor = lazy(
  () => import("./pages/admin/SiteSettingsEditor"),
);

export const AdminOverview = lazy(() => import("./pages/admin/Overview"));
