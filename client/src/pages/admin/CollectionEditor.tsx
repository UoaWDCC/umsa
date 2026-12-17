import { useEventClock } from "../../hooks/useEventClock";
import { Link } from "react-router-dom";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import UnsavedChanges from "../../components/admin/UnsavedChanges";
import {
  eventLocalInput,
  eventInputToIso,
  EVENT_TIME_ZONE,
} from "../../lib/eventDates";
import { useEffect, useRef, useState } from "react";
import ImageUploadField from "../../components/admin/ImageUploadField";
import {
  FiArrowLeft,
  FiChevronsLeft,
  FiChevronsRight,
  FiArrowRight,
  FiEdit2,
  FiFileText,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import {
  useCollection,
  useCreate,
  useRemove,
  useUpdate,
  type Collection,
} from "../../hooks/useCollection";
import { apiErrorMessage } from "../../lib/api";

export type Field = {
  name: string;
  label: string;
  type?:
    | "date-time"
    | "text"
    | "textarea"
    | "datetime-local"
    | "select"
    | "image"
    | "url";
  options?: readonly string[];
  optionLabels?: Record<string, string>;
  required?: boolean;
};
type Row = { id: string } & Record<string, unknown>;
type Props = {
  collection: Collection;
  title: string;
  fields: Field[];
  primary: string;
  secondary?: string;
  thumb?: string;
  actions?: React.ReactNode;
  filters?: { label: string; test: (row: Row) => boolean }[];
};
const SINGULAR = {
  members: "member",
  events: "event",
  sponsors: "sponsor",
  gallery: "photo",
  faqs: "question",
  albums: "album",
};
function emptyDraft(fields: Field[]) {
  return Object.fromEntries(
    fields.map((field) => [
      field.name,
      field.type === "select" ? (field.options?.[0] ?? "") : "",
    ]),
  );
}
function localDate(value: unknown) {
  if (typeof value !== "string" || !value) return "";
  return eventLocalInput(value);
}
function formatValue(value: unknown, field?: Field) {
  if (
    (field?.type === "datetime-local" || field?.type === "date-time") &&
    typeof value === "string" &&
    !Number.isNaN(Date.parse(value))
  ) {
    return new Date(value).toLocaleString("en-NZ", {
      timeZone: EVENT_TIME_ZONE,
      timeZoneName: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return String(value ?? "");
}
export default function CollectionEditor({
  collection,
  title,
  fields,
  primary,
  secondary,
  thumb,
  actions,
  filters,
}: Props) {
  useEventClock(collection === "events");
  const query = useCollection<Row>(collection);
  const create = useCreate<Row>(collection);
  const update = useUpdate<Row>(collection);
  const remove = useRemove(collection);
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [original, setOriginal] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [filter, setFilter] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = create.isPending || update.isPending || uploading;
  const dirty = Boolean(draft && JSON.stringify(draft) !== original);
  const noun = SINGULAR[collection];
  useEffect(() => {
    if (draft && !dialog.current?.open) dialog.current?.showModal();
    if (!draft && dialog.current?.open) dialog.current.close();
  }, [draft]);
  const openEditor = (row?: Row) => {
    const next: Record<string, unknown> = { ...emptyDraft(fields), ...row };
    if (collection === "members")
      for (const field of fields.filter((f) => f.name.startsWith("facts.")))
        next[field.name] =
          (row?.facts as Record<string, string> | undefined)?.[
            field.name.slice(6)
          ] ?? "";
    for (const field of fields)
      if (field.type === "datetime-local" || field.type === "date-time")
        next[field.name] = localDate(next[field.name]);
    if (collection === "members" && !next.committee) next.committee = "other";
    setEditingId(row?.id ?? null);
    setDraft(next);
    setOriginal(JSON.stringify(next));
    setError("");
    setNotice("");
  };
  const closeEditor = () => {
    if (busy || (dirty && !window.confirm("Discard your unsaved changes?")))
      return;
    setDraft(null);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft || busy) return;
    setError("");
    try {
      const payload = { ...draft };
      for (const field of fields) {
        if (
          (field.type === "datetime-local" || field.type === "date-time") &&
          payload[field.name]
        )
          payload[field.name] = eventInputToIso(String(payload[field.name]));
      }
      if (collection === "members") {
        const facts = { ...((payload.facts as Record<string, string>) ?? {}) };
        for (const key of Object.keys(payload).filter((k) =>
          k.startsWith("facts."),
        )) {
          facts[key.slice(6)] = String(payload[key]);
          delete payload[key];
        }
        payload.facts = facts;
      }
      if (editingId)
        await update.mutateAsync({ ...payload, id: editingId } as Row);
      else await create.mutateAsync(payload as Row);
      setDraft(null);
      setNotice(
        `${editingId ? "Updated" : "Added"} ${String(draft[primary])}.`,
      );
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };
  const deleteRow = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      setNotice(`Deleted ${String(deleting[primary])}.`);
      setDeleting(null);
    } catch {
      return;
    }
  };
  const matches = (query.data ?? []).filter(
    (row) =>
      (!filters || filters[filter].test(row)) &&
      fields.some(
        (field) =>
          field.type !== "image" &&
          String(row[field.name] ?? "")
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
      ),
  );
  if (collection === "events")
    matches.sort(
      (a, b) =>
        (filter === 1 ? -1 : 1) *
        (Date.parse(String(a.eventDate)) - Date.parse(String(b.eventDate))),
    );
  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = matches.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  return (
    <>
      <UnsavedChanges dirty={dirty || uploading} />
      <div className="admin-page-heading">
        <h1>
          {title}
          {query.data && (
            <span className="admin-count">{query.data.length}</span>
          )}
        </h1>
        <div className="flex flex-wrap gap-2">
          {actions}
          <button className="admin-button" onClick={() => openEditor()}>
            <FiPlus size={15} /> Add {noun}
          </button>
        </div>
      </div>
      {filters && (
        <div className="admin-tabs mb-5">
          {filters.map((option, index) => (
            <button
              key={option.label}
              aria-pressed={filter === index}
              className={filter === index ? "is-active" : ""}
              onClick={() => {
                setFilter(index);
                setPage(1);
              }}
            >
              {option.label}{" "}
              <span className="ml-1 opacity-60">
                {query.data?.filter(option.test).length ?? 0}
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="admin-toolbar">
        <div className="admin-search">
          <FiSearch size={16} />
          <input
            className="admin-input"
            type="search"
            aria-label={`Search ${title.toLowerCase()}`}
            placeholder={`Search ${title.toLowerCase()}…`}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              aria-label="Clear search"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
            >
              <FiX size={16} />
            </button>
          )}
        </div>
      </div>
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm"
        >
          {notice}
        </p>
      )}
      {remove.isError && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {apiErrorMessage(remove.error)}
        </p>
      )}
      {query.isPending && (
        <p role="status" className="admin-panel">
          Loading {title.toLowerCase()}…
        </p>
      )}
      {query.isError && (
        <div role="alert" className="admin-panel">
          Could not load {title.toLowerCase()}.{" "}
          <button className="underline" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      )}
      {!query.isPending && !query.isError && !matches.length && (
        <div className="admin-empty">
          <FiFileText size={28} />
          <h2>{search ? "No matches" : `No ${title.toLowerCase()} yet`}</h2>
          {search ? (
            <button
              className="admin-button secondary mt-5"
              onClick={() => setSearch("")}
            >
              Clear search
            </button>
          ) : (
            <>
              <button className="admin-button" onClick={() => openEditor()}>
                <FiPlus /> Add {noun}
              </button>
            </>
          )}
        </div>
      )}
      <ul
        className={`admin-record-list ${["events", "members", "sponsors"].includes(collection) ? "admin-card-grid" : ""}`}
      >
        {visible.map((row) => (
          <li key={row.id} className="admin-record">
            {thumb && row[thumb] ? (
              <img
                className="admin-record-image"
                src={String(row[thumb])}
                alt=""
                style={
                  collection === "sponsors"
                    ? { objectFit: "contain" }
                    : undefined
                }
              />
            ) : (
              <span className="admin-record-image grid place-items-center text-accent1-primary">
                <FiFileText size={19} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <button
                className="admin-record-title max-w-full truncate text-sm font-semibold"
                onClick={() => openEditor(row)}
              >
                {String(row[primary])}
              </button>
              {secondary && (
                <p className="mt-1 truncate text-xs text-foreground-secondary">
                  {formatValue(
                    row[secondary],
                    fields.find((field) => field.name === secondary),
                  )}
                </p>
              )}
            </div>
            <button
              className="admin-edit inline-flex items-center gap-2 rounded-lg border border-gray-150 px-3 py-2 text-xs"
              aria-label={`Edit ${String(row[primary])}`}
              onClick={() => openEditor(row)}
            >
              <FiEdit2 size={13} />
              <span>Edit</span>
            </button>
            <button
              aria-label={`Delete ${String(row[primary])}`}
              disabled={remove.isPending}
              className="rounded-lg p-2.5 text-gray-500 hover:bg-red-50 hover:text-red-700"
              onClick={() => {
                remove.reset();
                setDeleting(row);
              }}
            >
              <FiTrash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      {matches.length > 0 && (
        <div className="admin-pagination admin-pagination-row">
          <span>
            {(currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, matches.length)} of{" "}
            {matches.length}
          </span>
          {pages > 1 && (
            <div className="flex items-center gap-4">
              <button
                aria-label="First page"
                disabled={currentPage === 1}
                className="disabled:opacity-30"
                onClick={() => setPage(1)}
              >
                <FiChevronsLeft />
              </button>
              <button
                aria-label="Previous page"
                disabled={currentPage === 1}
                className="disabled:opacity-30"
                onClick={() => setPage(currentPage - 1)}
              >
                <FiArrowLeft />
              </button>
              <span>
                Page {currentPage} of {pages}
              </span>
              <button
                aria-label="Next page"
                disabled={currentPage === pages}
                className="disabled:opacity-30"
                onClick={() => setPage(currentPage + 1)}
              >
                <FiArrowRight />
              </button>
              <button
                aria-label="Last page"
                disabled={currentPage === pages}
                className="disabled:opacity-30"
                onClick={() => setPage(pages)}
              >
                <FiChevronsRight />
              </button>
            </div>
          )}
        </div>
      )}
      <ConfirmDialog
        open={!!deleting}
        title={`Delete ${deleting?.[primary] ?? noun}?`}
        busy={remove.isPending}
        error={remove.isError ? apiErrorMessage(remove.error) : undefined}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void deleteRow()}
      >
        {collection === "events"
          ? "The event will be removed. Its photo album and photos will be kept in Gallery."
          : "This cannot be undone."}
      </ConfirmDialog>
      <dialog
        ref={dialog}
        className="admin-editor-dialog admin-console"
        aria-labelledby={`${collection}-editor-title`}
        onCancel={(event) => {
          event.preventDefault();
          closeEditor();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeEditor();
        }}
      >
        {draft && (
          <form onSubmit={save}>
            <header className="admin-editor-header">
              <h2 id={`${collection}-editor-title`}>
                {editingId ? "Edit" : "Add"} {noun}
              </h2>
              <button
                type="button"
                aria-label="Close editor"
                disabled={busy}
                onClick={closeEditor}
              >
                <FiX size={21} />
              </button>
            </header>
            <div className="admin-editor-body">
              {fields.map((field) => (
                <div key={field.name}>
                  <label
                    className="admin-label"
                    htmlFor={
                      field.type === "image" || field.type === "date-time"
                        ? undefined
                        : `${collection}-${field.name}`
                    }
                  >
                    {field.label}
                    {field.required && (
                      <span aria-hidden="true" className="ml-1 text-red-700">
                        *
                      </span>
                    )}
                  </label>
                  {field.type === "date-time" ? (
                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-xs">
                        Date
                        <input
                          id={`${collection}-${field.name}`}
                          type="date"
                          required={field.required}
                          className="admin-input mt-2"
                          value={String(draft[field.name] ?? "").split("T")[0]}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              [field.name]: `${e.target.value}T${String(draft[field.name] ?? "").split("T")[1] || "18:00"}`,
                            })
                          }
                        />
                      </label>
                      <label className="text-xs">
                        Time
                        <input
                          type="time"
                          required={field.required}
                          className="admin-input mt-2"
                          value={
                            String(draft[field.name] ?? "").split("T")[1] || ""
                          }
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              [field.name]: `${String(draft[field.name] ?? "").split("T")[0] || localDate(new Date().toISOString()).split("T")[0]}T${e.target.value}`,
                            })
                          }
                        />
                      </label>
                      {!field.required && draft[field.name] ? (
                        <button
                          type="button"
                          className="col-span-2 justify-self-start text-sm underline"
                          onClick={() =>
                            setDraft({ ...draft, [field.name]: "" })
                          }
                        >
                          Clear end time
                        </button>
                      ) : null}
                      <span className="col-span-2 text-xs text-foreground-secondary">
                        {EVENT_TIME_ZONE}
                      </span>
                    </div>
                  ) : field.type === "image" ? (
                    <ImageUploadField
                      value={String(draft[field.name] ?? "")}
                      folder={
                        collection === "members"
                          ? "umsa/team"
                          : collection === "sponsors"
                            ? "umsa/branding"
                            : `umsa/${collection}`
                      }
                      onBusy={setUploading}
                      onChange={(url) =>
                        setDraft((current) =>
                          current ? { ...current, [field.name]: url } : current,
                        )
                      }
                    />
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={`${collection}-${field.name}`}
                      className="admin-input"
                      rows={4}
                      required={field.required}
                      value={String(draft[field.name] ?? "")}
                      onChange={(event) =>
                        setDraft({ ...draft, [field.name]: event.target.value })
                      }
                    />
                  ) : field.type === "select" ? (
                    <select
                      id={`${collection}-${field.name}`}
                      className="admin-input"
                      required={field.required}
                      value={String(draft[field.name] ?? "")}
                      onChange={(event) =>
                        setDraft({ ...draft, [field.name]: event.target.value })
                      }
                    >
                      {field.options?.map((option) => (
                        <option key={option} value={option}>
                          {field.optionLabels?.[option] ?? option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`${collection}-${field.name}`}
                      className="admin-input"
                      type={
                        field.type === "datetime-local"
                          ? "datetime-local"
                          : field.type === "url"
                            ? "url"
                            : "text"
                      }
                      required={field.required}
                      value={String(draft[field.name] ?? "")}
                      onChange={(event) =>
                        setDraft({ ...draft, [field.name]: event.target.value })
                      }
                    />
                  )}
                </div>
              ))}
              {collection === "events" && editingId && (
                <Link
                  className="text-sm underline"
                  to={`/admin/gallery?album=${editingId}`}
                >
                  Open photo album →
                </Link>
              )}
              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}
            </div>
            <footer className="admin-editor-actions">
              <span className="admin-save-state">
                {uploading
                  ? "Uploading image…"
                  : dirty
                    ? "Unsaved changes"
                    : ""}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="admin-button secondary"
                  disabled={busy}
                  onClick={closeEditor}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-button"
                  disabled={busy || (editingId !== null && !dirty)}
                >
                  {uploading
                    ? "Uploading…"
                    : create.isPending || update.isPending
                      ? "Saving…"
                      : editingId
                        ? "Save changes"
                        : `Add ${noun}`}
                </button>
              </div>
            </footer>
          </form>
        )}
      </dialog>
    </>
  );
}
