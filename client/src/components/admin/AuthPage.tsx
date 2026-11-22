import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { FiArrowUpRight } from "react-icons/fi";
import { useSiteAppearance } from "../../hooks/useSiteSettings";
import logo from "../../assets/brand/umsa-logo.png";
import mascot from "../../assets/icons/umsa_cool.png";
import "../../admin.css";

export default function AuthPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const settings = useSiteAppearance();
  return (
    <div className="admin-console admin-auth-layout">
      <aside className="admin-auth-brand">
        <Link to="/" aria-label="UMSA home">
          <img
            className="h-14 w-14 object-contain"
            src={settings.logo || logo}
            alt=""
          />
        </Link>
        <div>
          <p className="font-heading text-4xl">UMSA</p>
          <p className="mt-3 text-xs uppercase tracking-[.2em] text-white/70">
            Website admin
          </p>
        </div>
        <img
          className="w-44 self-center object-contain"
          src={settings.mascotCap || mascot}
          alt=""
        />
      </aside>
      <main className="admin-auth-main">
        <div className="w-full max-w-sm">
          <a
            href="/"
            className="mb-10 inline-flex items-center gap-2 text-xs text-foreground-secondary"
          >
            Back to website <FiArrowUpRight />
          </a>
          <h1 className="mb-8">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
