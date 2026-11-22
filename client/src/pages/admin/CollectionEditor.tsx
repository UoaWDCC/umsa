import { useEffect, useRef, useState } from "react";
import ImageUploadField from "../../components/admin/ImageUploadField";
import {
  FiArrowLeft,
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
  type?: "text" | "textarea" | "datetime-local" | "select" | "image" | "url";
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
};
const SINGULAR = {
  members: "member",
  events: "event",
  sponsors: "sponsor",
  gallery: "photo",
  faqs: "question",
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
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function formatValue(value: unknown, field?: Field) {
  if (
    field?.type === "datetime-local" &&
    typeof value === "string" &&
    !Number.isNaN(Date.parse(value))
  ) {
    return new Date(value).toLocaleString("en-NZ", {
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
}: Props) {
  const query = useCollection<Row>(collection);
  const create = useCreate<Row>(collection);
  const update = useUpdate<Row>(collection);
  const remove = useRemove(collection);
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [original, setOriginal] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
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
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);
  const openEditor = (row?: Row) => {
    const next = { ...emptyDraft(fields), ...row };
    for (const field of fields)
      if (field.type === "datetime-local")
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
        if (field.type === "datetime-local" && payload[field.name])
          payload[field.name] = new Date(
            String(payload[field.name]),
          ).toISOString();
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
  const deleteRow = async (row: Row) => {
    if (
      !window.confirm(`Delete ${String(row[primary])}? This cannot be undone.`)
    )
      return;
    try {
      await remove.mutateAsync(row.id);
      setNotice(`Deleted ${String(row[primary])}.`);
    } catch {
      /* mutation error is shown below */
    }
  };
  const matches = (query.data ?? []).filter((row) =>
    fields.some(
      (field) =>
        field.type !== "image" &&
        String(row[field.name] ?? "")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    ),
  );
  const pageSize = collection === "gallery" ? Math.max(matches.length, 1) : 15;
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = matches.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  return (
    <>
      <div className="admin-page-heading">
        <h1>
          {title}
          {query.data && (
            <span className="admin-count">{query.data.length}</span>
          )}
        </h1>
        <button className="admin-button" onClick={() => openEditor()}>
          <FiPlus size={15} /> Add {noun}
        </button>
      </div>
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
              <p>Your first {noun} will appear here.</p>
              <button className="admin-button" onClick={() => openEditor()}>
                <FiPlus /> Add {noun}
              </button>
            </>
          )}
        </div>
      )}
      <ul className="admin-record-list">
        {visible.map((row) => (
          <li key={row.id} className="admin-record">
            {thumb && row[thumb] ? (
              <img
                className="admin-record-image"
                src={String(row[thumb])}
                alt=""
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
              onClick={() => void deleteRow(row)}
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
            </div>
          )}
        </div>
      )}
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
                      field.type === "image"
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
                  {field.type === "image" ? (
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
