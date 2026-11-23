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

export const Events = lazy(() => import("./pages/Events"));
export const Team = lazy(() => import("./pages/Team"));
export const SignUp = lazy(() => import("./pages/SignUp"));
export const Gallery = lazy(() => import("./pages/Gallery"));
export const FAQ = lazy(() => import("./pages/Frequent-Asked-Question"));
export const Contact = lazy(() => import("./pages/Contact"));
export const Sponsors = lazy(() => import("./pages/Sponsors"));
export const About = lazy(() => import("./pages/About"));
export const NotFound = lazy(() => import("./pages/NotFound"));
export const AdminAdder = lazy(() => import("./pages/admin/AdminEditor"));
export const CreateAdminAccount = lazy(
  () => import("./pages/admin/CreateAdminAccount"),
);
export const ForgotPassword = lazy(
  () => import("./pages/admin/ForgotPassword"),
);
export const AdminDetails = lazy(() => import("./pages/admin/AdminDetails"));
