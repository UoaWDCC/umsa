import { useBlocker } from "react-router-dom";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  siteSettingsSchema,
  type SiteSettings,
} from "../../schemas/siteSettings";
import {
  useSiteSettings,
  useSaveSiteSettings,
} from "../../hooks/useSiteSettings";
import { apiErrorMessage } from "../../lib/api";
import ImageUploadField from "../../components/admin/ImageUploadField";

const INPUT =
  "min-w-0 w-full rounded-lg border border-gray-150 bg-white px-3 py-2.5 text-sm focus:outline-accent1-primary";
const IMAGES = [
  ["logo", "Navigation logo"],
  ["footerLogo", "Footer logo"],
  ["heroImage", "Homepage photo"],
  ["mascotSit", "Homepage sitting mascot"],
  ["mascotCap", "Homepage cap mascot"],
  ["aboutMascot", "About page mascot"],
] as const;
const COLOURS = [
  ["primaryColour", "Main colour"],
  ["secondaryColour", "Accent colour"],
  ["backgroundColour", "Page background"],
] as const;
const LINKS = [
  ["membershipUrl", "Membership form"],
  ["contactEmail", "Public contact email"],
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
] as const;
const COPY = [
  ["heroFootnote", "Homepage footnote"],
  ["cultureHeading", "Culture heading"],
  ["cultureBody", "Culture description"],
  ["communityHeading", "Community heading"],
  ["communityBody", "Community description"],
  ["aboutTagline", "About page tagline"],
] as const;

export default function SiteSettingsEditor() {
  const query = useSiteSettings();
  const save = useSaveSiteSettings();
  const [uploads, setUploads] = useState<Set<string>>(new Set());
  const [section, setSection] = useState("Branding");
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<z.input<typeof siteSettingsSchema>, unknown, SiteSettings>({
    resolver: zodResolver(siteSettingsSchema),
    values: query.data,
    resetOptions: { keepDirtyValues: true },
  });
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  );
  const draft = watch();
  const busy = uploads.size > 0 || save.isPending;
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (isDirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [isDirty]);

  if (query.isPending) return <p role="status">Loading site settings…</p>;
  if (!query.data)
    return (
      <div role="alert">
        Could not load settings.{" "}
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="underline"
        >
          Try again
        </button>
      </div>
    );
  const errorFor = (name: keyof SiteSettings) =>
    errors[name] && (
      <p className="text-sm text-accent2-primary">{errors[name]?.message}</p>
    );
  const onSubmit = handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: (saved) => reset(saved, { keepDirtyValues: false }),
    }),
  );

  return (
    <div className="min-w-0 max-w-5xl">
      <h1 className="mb-6 font-heading text-2xl text-accent1-primary">
        Site settings
      </h1>
      
      {blocker.state === "blocked" && (
        <div
          role="alertdialog"
          aria-label="Unsaved changes"
          className="fixed inset-0 z-[100] grid place-items-center bg-black/40 p-6"
        >
          <div className="max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <p className="font-semibold">Discard your unsaved changes?</p>
            
            <div className="mt-5 flex gap-4">
              <button
                type="button"
                onClick={() => blocker.reset()}
                className="rounded-full bg-accent1-primary px-4 py-2 text-white"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => blocker.proceed()}
                className="underline"
              >
                Discard and leave
              </button>
            </div>
          </div>
        </div>
      )}
      <form onSubmit={onSubmit}>
        <div
          className="mb-5 flex flex-wrap gap-2"
          aria-label="Settings sections"
        >
          {["Branding", "Links", "About & copy"].map((name) => (
            <button
              type="button"
              key={name}
              onClick={() => setSection(name)}
              aria-pressed={section === name}
              className={`rounded-full border px-4 py-2 text-sm ${section === name ? "bg-accent1-primary text-white" : "bg-white"}`}
            >
              {name}
            </button>
          ))}
        </div>
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="mb-4 text-accent2-primary">
            Check the highlighted fields. Some may be in another section.
          </p>
        )}
        <fieldset
          disabled={busy}
          className="min-w-0 rounded-2xl border border-gray-150 bg-white p-5 sm:p-7 disabled:opacity-75"
        >
          <legend className="sr-only">Website settings</legend>
          {section === "Branding" && (
            <div className="space-y-8">
              <div>
                <h2 className="mb-4 text-lg font-semibold">Colours</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {COLOURS.map(([name, label]) => (
                    <label key={name} className="space-y-2">
                      <span className="block text-sm font-medium">{label}</span>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          aria-label={`${label} picker`}
                          value={
                            /^#[0-9a-f]{6}$/i.test(draft[name] ?? "")
                              ? draft[name]
                              : "#2727dc"
                          }
                          onChange={(e) =>
                            setValue(name, e.target.value, {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                          className="h-11 w-14 cursor-pointer"
                        />
                        <input
                          {...register(name)}
                          aria-label={`${label} hex`}
                          aria-invalid={Boolean(errors[name])}
                          className={INPUT}
                        />
                      </div>
                      {errorFor(name)}
                    </label>
                  ))}
                </div>
                <div
                  className="mt-5 rounded-xl border p-5"
                  style={{ backgroundColor: draft.backgroundColour }}
                >
                  <p
                    className="font-heading text-xl"
                    style={{ color: draft.primaryColour }}
                  >
                    A home away from home.
                  </p>
                  <span
                    className="mt-3 inline-block rounded-full px-4 py-2 text-sm text-white"
                    style={{ backgroundColor: draft.secondaryColour }}
                  >
                    Colour preview
                  </span>
                </div>
                
              </div>
              <div className="grid gap-7 sm:grid-cols-2">
                {IMAGES.map(([name, label]) => (
                  <div key={name} className="space-y-2">
                    <h2 className="text-sm font-semibold">{label}</h2>
                    <ImageUploadField
                      value={draft[name] ?? ""}
                      folder="umsa/branding"
                      onChange={(url) =>
                        setValue(name, url, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      onBusy={(active) =>
                        setUploads((current) => {
                          const next = new Set(current);
                          if (active) next.add(name);
                          else next.delete(name);
                          return next;
                        })
                      }
                    />
                    {errorFor(name)}
                    <button
                      type="button"
                      className="text-xs underline"
                      onClick={() =>
                        setValue(name, "", {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                    >
                      Use original image
                    </button>
                  </div>
                ))}
              </div>
              <label className="block space-y-2">
                <span className="text-sm font-medium">
                  Homepage photo description
                </span>
                <input {...register("heroImageAlt")} className={INPUT} />
                {errorFor("heroImageAlt")}
              </label>
            </div>
          )}
          {section === "Links" && (
            <div className="space-y-5">
              
              {LINKS.map(([name, label]) => (
                <label key={name} className="block space-y-2">
                  <span className="text-sm font-medium">{label}</span>
                  <input
                    {...register(name)}
                    type={name === "contactEmail" ? "email" : "url"}
                    className={INPUT}
                    aria-invalid={Boolean(errors[name])}
                  />
                  {errorFor(name)}
                </label>
              ))}
            </div>
          )}
          {section === "About & copy" && (
            <div className="space-y-5">
              {COPY.map(([name, label]) => (
                <label key={name} className="block space-y-2">
                  <span className="text-sm font-medium">{label}</span>
                  <textarea
                    {...register(name)}
                    rows={name.endsWith("Body") ? 4 : 2}
                    className={INPUT}
                    aria-invalid={Boolean(errors[name])}
                  />
                  {errorFor(name)}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-gray-150 bg-white p-4 shadow-sm">
          <button
            type="submit"
            disabled={busy || !isDirty}
            className="rounded-full bg-accent1-primary px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {uploads.size
              ? "Uploading…"
              : save.isPending
                ? "Saving…"
                : "Save settings"}
          </button>
          <button
            type="button"
            disabled={busy || !isDirty}
            onClick={() => {
              if (window.confirm("Discard your unsaved changes?")) {
                reset(query.data, { keepDirtyValues: false });
                save.reset();
              }
            }}
            className="text-sm underline disabled:opacity-50"
          >
            Discard changes
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-sm underline"
          >
            View website ↗
          </a>
          {isDirty && (
            <span className="text-xs text-foreground-secondary">
              Unsaved changes
            </span>
          )}
          {save.isSuccess && !isDirty && (
            <p role="status" className="text-sm">
              Saved.
            </p>
          )}
          {save.isError && (
            <p role="alert" className="text-sm text-accent2-primary">
              {apiErrorMessage(save.error)}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
