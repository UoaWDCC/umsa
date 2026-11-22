import { useSiteAppearance, useSiteSettings } from "../hooks/useSiteSettings";
import { NavLink } from "react-router-dom";
import { useState } from "react";
import UMSALogo from "./UMSALogo.png";

export default function NewNavbar() {
  const settings = useSiteAppearance();
  const savedSettings = useSiteSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"about" | "events" | null>(null);
  const linkClass =
    "text-[16px] whitespace-nowrap font-normal uppercase [font-family:'Sekuya'] text-accent1-primary transition-colors hover:text-blue-700";

  const dropdownItem =
    "px-4 py-2 text-[14px] uppercase [font-family:'Sekuya'] text-accent1-primary hover:bg-[#e6e6fa]";

  const loginClass =
    "rounded-full bg-accent2-primary px-5 py-[3px] text-[14px] uppercase text-white [font-family:'Sekuya'] " +
    "shadow-[0_3px_0_#B3202B] transition-transform hover:translate-y-[1px] hover:shadow-[0_2px_0_#B3202B]";

  return (
    <nav className="relative flex h-[55px] items-center bg-background-primary border-b border-gray-150 px-[24px]">
      <NavLink to="/" className="shrink-0 ml-[16px] md:ml-[96px]">
        <img
          src={settings.logo || UMSALogo}
          alt="UMSA Logo"
          className="h-[40px] w-[40px] object-contain"
        />
      </NavLink>

      <div className="hidden md:flex flex-1 items-center justify-evenly px-[40px]">
        <NavLink to="/" end className={linkClass}>
          Home
        </NavLink>

        <div
          className="relative"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOpenMenu(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpenMenu(null);
          }}
          onMouseEnter={() => setOpenMenu("about")}
          onMouseLeave={() => setOpenMenu(null)}
        >
          <button
            type="button"
            className={linkClass}
            aria-expanded={openMenu === "about"}
            aria-controls="about-menu"
            onClick={() => setOpenMenu("about")}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpenMenu(null);
            }}
          >
            About
          </button>
          {openMenu === "about" && (
            <div id="about-menu" className="absolute left-0 top-full z-50 pt-2">
              <div className="flex min-w-[180px] flex-col rounded-md border border-[#2727DC] bg-background-primary py-2 shadow-lg">
                <NavLink to="/about" className={dropdownItem}>
                  About Us
                </NavLink>
                <NavLink to="/team" className={dropdownItem}>
                  Our Team
                </NavLink>
                <NavLink
                  to="/faq"
                  className={dropdownItem}
                  onClick={() => setOpenMenu(null)}
                >
                  FAQs
                </NavLink>
                <NavLink to="/contact" className={dropdownItem}>
                  Contact
                </NavLink>
              </div>
            </div>
          )}
        </div>

        <div
          className="relative"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOpenMenu(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpenMenu(null);
          }}
          onMouseEnter={() => setOpenMenu("events")}
          onMouseLeave={() => setOpenMenu(null)}
        >
          <button
            type="button"
            className={linkClass}
            aria-expanded={openMenu === "events"}
            aria-controls="events-menu"
            onClick={() => setOpenMenu("events")}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpenMenu(null);
            }}
          >
            Events
          </button>
          {openMenu === "events" && (
            <div
              id="events-menu"
              className="absolute left-0 top-full z-50 pt-2"
            >
              <div className="flex min-w-[180px] flex-col rounded-md border border-[#2727DC] bg-background-primary py-2 shadow-lg">
                <NavLink to="/events" className={dropdownItem}>
                  Events
                </NavLink>
                <NavLink to="/gallery" className={dropdownItem}>
                  Photos
                </NavLink>
              </div>
            </div>
          )}
        </div>

        <NavLink to="/sponsors" className={linkClass}>
          Sponsors
        </NavLink>
      </div>

      <div className="hidden md:block shrink-0">
        <a
          href={savedSettings.data?.membershipUrl}
          aria-disabled={!savedSettings.data}
          tabIndex={savedSettings.data ? undefined : -1}
          target="_blank"
          rel="noopener noreferrer"
          className={loginClass}
        >
          Sign up
        </a>
      </div>

      <div className="ml-auto md:hidden">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="block p-2 text-accent1-primary"
          aria-label="Toggle menu"
        >
          <svg
            className="h-7 w-7"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      </div>

      {isOpen && (
        <div className="md:hidden absolute left-0 top-full z-50 w-full border-b border-gray-150 bg-background-primary">
          <div className="flex flex-col gap-3 px-8 py-8 text-left">
            <NavLink
              to="/"
              end
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              Home
            </NavLink>
            <NavLink
              to="/about"
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              About
            </NavLink>
            <NavLink
              to="/team"
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              Team
            </NavLink>
            <NavLink
              to="/faq"
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              FAQs
            </NavLink>
            <NavLink
              to="/contact"
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              Contact
            </NavLink>
            <NavLink
              to="/events"
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              Events
            </NavLink>
            <NavLink
              to="/gallery"
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              Gallery
            </NavLink>
            <NavLink
              to="/sponsors"
              className={linkClass}
              onClick={() => setIsOpen(false)}
            >
              Sponsors
            </NavLink>
            <a
              href={savedSettings.data?.membershipUrl}
              aria-disabled={!savedSettings.data}
              tabIndex={savedSettings.data ? undefined : -1}
              target="_blank"
              rel="noopener noreferrer"
              className={`${loginClass} self-start`}
              onClick={() => setIsOpen(false)}
            >
              Sign up
            </a>
          </div>
        </div>
      )}
    </nav>
  );
}
