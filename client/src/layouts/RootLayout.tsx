import { Suspense, useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PageLoading from "../components/ui/PageLoading";

export default function RootLayout() {
  const location = useLocation();
  const reduced = useReducedMotion();

  useEffect(() => {
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <div className="paper flex min-h-screen flex-col">
      <Navbar />

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<PageLoading />}>
          <motion.div
            key={location.pathname}
            initial={reduced || location.pathname === "/" ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </Suspense>
      </main>

      <Footer />
      <ScrollRestoration />
    </div>
  );
}
