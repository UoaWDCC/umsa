import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import RootLayout from "./layouts/RootLayout";
import App from "./App";
import "./index.css";
import SiteAppearance from "./components/SiteAppearance";
import PageLoading from "./components/ui/PageLoading";

import {
  Events,
  Team,
  SignUp,
  Gallery,
  FAQ,
  Contact,
  Sponsors,
  About,
  NotFound,
  AdminAdder,
  CreateAdminAccount,
  ForgotPassword,
  AdminDetails,
  AdminLayout,
  AdminOverview,
  AdminLogin,
  EventsEditor,
  FaqEditor,
  GalleryEditor,
  HomeContentEditor,
  SiteSettingsEditor,
  SponsorsEditor,
  TeamEditor,
} from "./lazyRoutes";

import createAdminAccountLoader from "./pages/admin/CreateAdminAccountLoader";
import forgotPasswordLoader from "./pages/admin/ForgotPasswordLoader";

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <App /> },
      { path: "events", element: <Events /> },
      { path: "team", element: <Team /> },
      { path: "sign-up", element: <SignUp /> },
      { path: "gallery", element: <Gallery /> },
      { path: "faq", element: <FAQ /> },
      { path: "contact", element: <Contact /> },
      { path: "sponsors", element: <Sponsors /> },
      { path: "about", element: <About /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  /* admin routes live OUTSIDE RootLayout so they don't get the public navbar/footer */
  {
    path: "/create-admin-account",
    element: <CreateAdminAccount />,
    loader: createAdminAccountLoader,
  },
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin/reset-password",
    element: <ForgotPassword />,
    loader: forgotPasswordLoader,
  },
  {
    path: "/admin",
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminOverview /> },
      { path: "home-content", element: <HomeContentEditor /> },
      { path: "settings", element: <SiteSettingsEditor /> },
      { path: "events", element: <EventsEditor /> },
      { path: "team", element: <TeamEditor /> },
      { path: "sponsors", element: <SponsorsEditor /> },
      { path: "gallery", element: <GalleryEditor /> },
      { path: "faqs", element: <FaqEditor /> },
      { path: "admin-adder", element: <AdminAdder /> },
      { path: "admins/:adminEmail", element: <AdminDetails /> },
    ],
  },
]);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <SiteAppearance />
      <React.Suspense fallback={<PageLoading />}>
        <RouterProvider router={router} />
      </React.Suspense>
    </QueryClientProvider>
  </React.StrictMode>,
);

function dismissBoot() {
  const boot = document.getElementById("boot");
  if (!boot) return;
  boot.classList.add("is-done");
  boot.addEventListener("transitionend", () => boot.remove(), { once: true });

  setTimeout(() => boot.remove(), 800);
}

requestAnimationFrame(() => requestAnimationFrame(dismissBoot));
