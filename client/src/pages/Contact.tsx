import { useContactStatus } from "../hooks/useContactStatus";
import { useSiteAppearance } from "../hooks/useSiteSettings";
import { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../lib/api";
import { motion } from "motion/react";
import type { IconType } from "react-icons";
import { FiMail } from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa";
import Reveal from "../components/ui/Reveal";
import Button from "../components/ui/Button";
import { OutlineStar, StarTrio } from "../components/ui/Decor";

type Status = "idle" | "sending" | "sent";

type Row = {
  label: string;
  value: string;
  href: string;
  Icon: IconType;
  red?: boolean;
};

const FIELD =
  "w-full rounded-xl border border-gray-150 bg-white px-4 py-3 text-sm outline-none " +
  "transition-colors focus:border-accent1-primary";

export default function Contact() {
  const settings = useSiteAppearance();
  const emailStatus = useContactStatus();
  const ROWS: Row[] = [
    {
      label: "Email",
      value: settings.contactEmail,
      href: `mailto:${settings.contactEmail}`,
      Icon: FiMail,
      red: true,
    },
    ...[
      { label: "Instagram", href: settings.instagram, Icon: FaInstagram },
      { label: "Facebook", href: settings.facebook, Icon: FaFacebookF },
      { label: "TikTok", href: settings.tiktok, Icon: FaTiktok },
    ]
      .filter((row) => row.href)
      .map((row) => ({
        ...row,
        value: new URL(row.href).pathname.replace(/^\/|\/$/g, "") || row.label,
      })),
  ];
  useEffect(() => {
    document.title = "Contact | UMSA";
  }, []);

  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState<Status>("idle");

  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      await api.post("/contact", form, { timeout: 15000 });
      setStatus("sent");
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      setError(apiErrorMessage(err));
      setStatus("idle");
    }
  };

  return (
    <section className="relative overflow-hidden px-6 pt-12 pb-16">
      <div className="mx-auto max-w-6xl">
        <Reveal from="left">
          <div className="flex items-center justify-between gap-6">
            <h1 className="text-4xl text-accent1-primary sm:text-5xl md:text-7xl">
              Get in Touch
            </h1>
            <StarTrio className="hidden sm:flex" />
          </div>
        </Reveal>

        <div className="relative mt-10">
          <div className="absolute top-10 -left-2 hidden flex-col gap-6 lg:flex">
            <OutlineStar />
            <OutlineStar />
            <OutlineStar />
          </div>

          <Reveal>
            <ul className="mx-auto max-w-3xl rounded-[40px] bg-white px-8 py-10 shadow-[0_20px_20px_rgba(0,0,0,0.05)] md:px-14">
              {ROWS.map(({ label, value, href, Icon, red }) => (
                <li key={label}>
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="flex items-center gap-5 rounded-xl py-3.5 transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-accent1-primary"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white ${red ? "bg-accent2-primary" : "bg-accent1-primary"}`}
                    >
                      <Icon size={20} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-heading text-[11px] tracking-[.18em] text-accent1-primary uppercase">
                        {label}
                      </span>
                      <span className="block font-heading text-lg break-words text-accent1-primary uppercase md:text-2xl">
                        {value}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-24 flex items-center justify-end gap-8">
            <StarTrio className="hidden sm:flex" size={34} />
            <h2 className="text-4xl text-accent1-primary md:text-6xl">
              Reach Out!
            </h2>
          </div>
        </Reveal>

        <Reveal from="right">
          {emailStatus.data?.available ? (
            <form onSubmit={submit} className="mt-8 ml-auto max-w-xl space-y-4">
              <label className="block text-sm font-medium">
                Your name
                <input
                  maxLength={200}
                  className={FIELD + " mt-2"}
                  aria-label="Your name"
                  autoComplete="name"
                  placeholder="Your name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label className="block text-sm font-medium">
                Your email
                <input
                  maxLength={254}
                  className={FIELD + " mt-2"}
                  type="email"
                  aria-label="Your email"
                  autoComplete="email"
                  placeholder="Your email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label className="block text-sm font-medium">
                Your message
                <textarea
                  maxLength={5000}
                  className={`${FIELD} mt-2 min-h-32 resize-y`}
                  aria-label="Your message"
                  placeholder="Your message"
                  required
                  value={form.message}
                  onChange={(e) =>
                    setForm({ ...form, message: e.target.value })
                  }
                />
              </label>
              <Button type="submit" disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Send message"}
              </Button>
              {error && (
                <p role="alert" className="text-sm text-accent2-primary">
                  {error}{" "}
                  <a
                    className="underline"
                    href={`mailto:${settings.contactEmail}`}
                  >
                    Email UMSA
                  </a>
                </p>
              )}

              {status === "sent" && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-sm text-accent1-primary"
                >
                  <FiMail /> Message sent. Thanks for getting in touch.
                </motion.p>
              )}
            </form>
          ) : (
            <div className="mt-8 ml-auto max-w-xl space-y-4">
              <p role="status">
                {emailStatus.isPending
                  ? "Checking contact form…"
                  : "The contact form is currently unavailable."}
              </p>
              {!emailStatus.isPending && (
                <a
                  className="inline-flex rounded-full bg-accent1-primary px-6 py-3 text-white"
                  href={`mailto:${settings.contactEmail}`}
                >
                  Email UMSA
                </a>
              )}
              {emailStatus.isError && (
                <button
                  className="ml-4 underline"
                  type="button"
                  onClick={() => void emailStatus.refetch()}
                >
                  Try again
                </button>
              )}
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
