import { useState } from "react";
import ImageUploadField from "../../components/admin/ImageUploadField";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import { useSiteAppearance } from "../../hooks/useSiteSettings";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FiExternalLink, FiSave, FiX } from "react-icons/fi";
import {
  homeContentSchema,
  toYouTubeEmbed,
  type HomeContentValues,
} from "../../schemas/content";
import { useHomeContent, useSaveHomeContent } from "../../hooks/useHomeContent";
import { apiErrorMessage } from "../../lib/api";
import UnsavedChanges from "../../components/admin/UnsavedChanges";

const SECTIONS = [
  {
    name: "Welcome",
    fields: [
      { name: "heading", label: "Heading", rows: 0, max: 200 },
      { name: "subtitle", label: "Subtitle", rows: 3, max: 500 },
    ],
  },
  {
    name: "Introduction",
    fields: [
      { name: "aboutHeading", label: "Heading", rows: 0, max: 200 },
      { name: "aboutBody", label: "Description", rows: 5, max: 1000 },
    ],
  },
] as const;
export default function HomeContentEditor() {
  const query = useHomeContent();
  const settings = useSiteAppearance();
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState<number | null>(null);
  const save = useSaveHomeContent();
  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<HomeContentValues>({
    resolver: zodResolver(homeContentSchema),
    values: query.data,
    resetOptions: { keepDirtyValues: true },
  });
  const sections = useFieldArray({
    control,
    name: "sections",
    keyName: "formKey",
  });
  const draft = watch();
  const embed = draft.introVideoUrl
    ? toYouTubeEmbed(draft.introVideoUrl.trim())
    : null;
  if (query.isPending)
    return (
      <p role="status" className="admin-panel">
        Loading homepage…
      </p>
    );
  if (!query.data)
    return (
      <div role="alert" className="admin-panel">
        Could not load the homepage.{" "}
        <button className="underline" onClick={() => void query.refetch()}>
          Try again
        </button>
      </div>
    );
  const submit = handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: (saved) => reset(saved, { keepDirtyValues: false }),
    }),
  );
  return (
    <>
      <UnsavedChanges dirty={isDirty && !save.isPending} />
      <div className="admin-page-heading">
        <h1>Homepage</h1>
        <a
          className="admin-button secondary"
          href="/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FiExternalLink size={14} /> View page
        </a>
      </div>
      <form onSubmit={submit}>
        <div className="admin-form-grid">
          <fieldset
            disabled={save.isPending || uploading}
            className="min-w-0 space-y-5"
          >
            <legend className="sr-only">Homepage content</legend>
            <section className="admin-panel space-y-5">
              <h2>Homepage photo</h2>
              <ImageUploadField
                value={draft.heroImage || settings.heroImage}
                folder="umsa/branding"
                onBusy={setUploading}
                onChange={(url) =>
                  setValue("heroImage", url, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
              <label className="admin-label">
                Photo description
                <input
                  className="admin-input mt-2"
                  {...register("heroImageAlt")}
                />
              </label>
              {errors.heroImage && (
                <p role="alert" className="text-sm text-red-700">
                  {errors.heroImage.message}
                </p>
              )}
            </section>
            {SECTIONS.map((section, index) => (
              <section
                key={section.name}
                className="admin-panel admin-form-section"
              >
                <h2>
                  <span className="admin-section-number">0{index + 1}</span>
                  {section.name}
                </h2>
                {section.fields.map((field) => (
                  <div key={field.name}>
                    <div className="mb-2 flex items-center justify-between gap-4">
                      <label
                        className="admin-label mb-0"
                        htmlFor={`home-${field.name}`}
                      >
                        {field.label}
                      </label>
                      <span className="text-[10px] tabular-nums text-foreground-secondary">
                        {draft[field.name]?.trim().length ?? 0}/{field.max}
                      </span>
                    </div>
                    {field.rows ? (
                      <textarea
                        id={`home-${field.name}`}
                        {...register(field.name)}
                        rows={field.rows}
                        className="admin-input"
                        aria-invalid={Boolean(errors[field.name])}
                      />
                    ) : (
                      <input
                        id={`home-${field.name}`}
                        {...register(field.name)}
                        className="admin-input"
                        aria-invalid={Boolean(errors[field.name])}
                      />
                    )}
                    {errors[field.name] && (
                      <p className="mt-2 text-xs text-red-700">
                        {errors[field.name]?.message}
                      </p>
                    )}
                  </div>
                ))}
              </section>
            ))}
            <section className="admin-panel">
              <h2 className="mb-5">
                <span className="admin-section-number">03</span>Video
              </h2>
              <label className="admin-label" htmlFor="home-video">
                YouTube link{" "}
                <span className="font-normal text-foreground-secondary">
                  (optional)
                </span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="home-video"
                  {...register("introVideoUrl")}
                  className="admin-input"
                  placeholder="https://youtu.be/…"
                  aria-invalid={Boolean(errors.introVideoUrl)}
                />
                {draft.introVideoUrl && (
                  <button
                    type="button"
                    className="admin-button secondary shrink-0"
                    aria-label="Remove video"
                    onClick={() =>
                      setValue("introVideoUrl", "", {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    <FiX />
                  </button>
                )}
              </div>
              {errors.introVideoUrl && (
                <p className="mt-2 text-xs text-red-700">
                  {errors.introVideoUrl.message}
                </p>
              )}
              {embed && (
                <iframe
                  title="Video preview"
                  src={embed}
                  className="mt-5 aspect-video w-full rounded-xl border-0"
                  allowFullScreen
                />
              )}
            </section>
            <section className="admin-panel space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2>Extra sections</h2>
                <button
                  type="button"
                  className="admin-button secondary"
                  disabled={sections.fields.length >= 30}
                  onClick={() =>
                    sections.append({
                      id: crypto.randomUUID(),
                      heading: "",
                      description: "",
                    })
                  }
                >
                  + Add section
                </button>
              </div>
              {sections.fields.map((section, index) => (
                <div
                  key={section.formKey}
                  className="rounded-xl border border-gray-150 p-4 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-semibold">
                      Section {index + 1}
                    </span>
                    <div className="flex gap-3 text-xs">
                      <button
                        type="button"
                        disabled={!index}
                        onClick={() => sections.move(index, index - 1)}
                      >
                        Move up
                      </button>
                      <button
                        type="button"
                        disabled={index === sections.fields.length - 1}
                        onClick={() => sections.move(index, index + 1)}
                      >
                        Move down
                      </button>
                      <button
                        type="button"
                        className="text-red-700"
                        onClick={() => setRemoving(index)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <label className="admin-label">
                    Heading
                    <input
                      className="admin-input mt-2"
                      {...register(`sections.${index}.heading`)}
                      maxLength={200}
                    />
                  </label>
                  {errors.sections?.[index]?.heading && (
                    <p className="text-xs text-red-700">
                      {errors.sections[index]?.heading?.message}
                    </p>
                  )}
                  <label className="admin-label">
                    Description
                    <textarea
                      className="admin-input mt-2"
                      {...register(`sections.${index}.description`)}
                      rows={4}
                      maxLength={5000}
                    />
                  </label>
                  {errors.sections?.[index]?.description && (
                    <p className="text-xs text-red-700">
                      {errors.sections[index]?.description?.message}
                    </p>
                  )}
                </div>
              ))}
            </section>
          </fieldset>
          <aside className="admin-preview" aria-label="Homepage text preview">
            <span className="admin-eyebrow">Preview</span>
            {(draft.heroImage || settings.heroImage) && (
              <img
                src={draft.heroImage || settings.heroImage}
                alt={draft.heroImageAlt || settings.heroImageAlt}
                className="my-4 aspect-video w-full rounded-xl object-cover"
              />
            )}
            <h2>{draft.heading}</h2>
            <p className="mb-7 text-sm text-foreground-secondary">
              {draft.subtitle}
            </p>
            <div className="rounded-xl bg-white p-5">
              <h3 className="mb-3 font-heading text-base text-accent1-primary">
                {draft.aboutHeading}
              </h3>
              <p className="whitespace-pre-line">{draft.aboutBody}</p>
            </div>
            {draft.sections?.map((section) => (
              <div key={section.id} className="mt-5 rounded-xl bg-white p-5">
                <h3 className="mb-3 font-heading text-base text-accent1-primary">
                  {section.heading}
                </h3>
                <p className="whitespace-pre-line">{section.description}</p>
              </div>
            ))}
          </aside>
        </div>
        <div className="admin-save-bar">
          <button
            type="submit"
            className="admin-button"
            disabled={save.isPending || uploading || !isDirty}
          >
            <FiSave size={14} />
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
          <button
            type="button"
            className="admin-button secondary"
            disabled={save.isPending || uploading || !isDirty}
            onClick={() => {
              if (window.confirm("Discard your unsaved changes?")) {
                reset(query.data, { keepDirtyValues: false });
                save.reset();
              }
            }}
          >
            Discard
          </button>
          <span className="admin-save-state" role="status">
            {isDirty
              ? "Unsaved changes"
              : save.isSuccess
                ? "Saved"
                : "All changes saved"}
          </span>
          {Object.keys(errors).length > 0 && (
            <p role="alert" className="text-xs text-red-700">
              Check the highlighted fields.
            </p>
          )}
          {save.isError && (
            <p role="alert" className="text-xs text-red-700">
              {apiErrorMessage(save.error)}
            </p>
          )}
        </div>
      </form>
      <ConfirmDialog
        open={removing !== null}
        title="Remove section?"
        confirmLabel="Remove section"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing !== null) sections.remove(removing);
          setRemoving(null);
        }}
      >
        The section will be removed when you save the homepage.
      </ConfirmDialog>
    </>
  );
}
