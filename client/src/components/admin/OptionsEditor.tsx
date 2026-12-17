import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { api, apiErrorMessage } from "../../lib/api";
import type { SiteSettings } from "../../schemas/siteSettings";

type Key =
  | "eventCategories"
  | "sponsorAreas"
  | "committeeGroups"
  | "memberFacts";
type Option = { key: string; label: string; originalLabel?: string };
export default function OptionsEditor({
  name,
  title,
}: {
  name: Key;
  title: string;
}) {
  const settings = useSiteSettings();
  const cache = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<Option[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [previousValues, setPreviousValues] = useState<SiteSettings[Key]>([]);
  const keyed = name === "committeeGroups" || name === "memberFacts";
  const open = () => {
    if (!settings.data) return;
    setPreviousValues(settings.data[name]);
    setItems(
      settings.data[name].map((v) =>
        typeof v === "string"
          ? { key: v, label: v, originalLabel: v }
          : { ...v },
      ),
    );
    setError("");
    dialog.current?.showModal();
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (items.some((i) => !i.label.trim())) {
      setError("Give each option a name.");
      return;
    }
    if (
      new Set(items.map((i) => i.label.trim().toLowerCase())).size !==
      items.length
    ) {
      setError("Each name must be different.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.put<SiteSettings>(
        `/admin/settings/options/${name}`,
        {
          values: keyed
            ? items.map(({ key, label }) => ({ key, label: label.trim() }))
            : items.map((i) => i.label.trim()),
          previousValues,
          renames: keyed
            ? []
            : items
                .filter(
                  (item) =>
                    item.originalLabel &&
                    item.originalLabel !== item.label.trim(),
                )
                .map((item) => ({
                  from: item.originalLabel,
                  to: item.label.trim(),
                })),
        },
      );
      cache.setQueryData(["settings", "site"], response.data);
      await Promise.all(
        ["events", "members", "sponsors", "albums"].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
      dialog.current?.close();
    } catch (err) {
      setError(apiErrorMessage(err));
      void cache.invalidateQueries({ queryKey: ["settings", "site"] });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button
        className="admin-button secondary"
        type="button"
        disabled={!settings.data}
        onClick={open}
      >
        {title}
      </button>
      <dialog
        ref={dialog}
        className="admin-options-dialog admin-console"
        aria-label={title}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <form onSubmit={save}>
          <header className="admin-editor-header">
            <h2>{title}</h2>
            <button
              type="button"
              aria-label="Close options"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              <FiX />
            </button>
          </header>
          <fieldset disabled={busy} className="p-6 space-y-4 min-w-0">
            {items.map((item, index) => (
              <div key={item.key} className="flex items-center gap-2">
                <input
                  className="admin-input min-w-0"
                  aria-label={`Option ${index + 1}`}
                  value={item.label}
                  maxLength={80}
                  required
                  onChange={(e) =>
                    setItems(
                      items.map((v, i) =>
                        i === index ? { ...v, label: e.target.value } : v,
                      ),
                    )
                  }
                />
                <button
                  type="button"
                  aria-label={`Move ${item.label} up`}
                  disabled={!index}
                  onClick={() =>
                    setItems(
                      items.toSpliced(
                        index - 1,
                        2,
                        items[index],
                        items[index - 1],
                      ),
                    )
                  }
                >
                  <FiArrowUp />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${item.label} down`}
                  disabled={index === items.length - 1}
                  onClick={() =>
                    setItems(
                      items.toSpliced(index, 2, items[index + 1], items[index]),
                    )
                  }
                >
                  <FiArrowDown />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${item.label}`}
                  disabled={items.length === 1 && name !== "memberFacts"}
                  onClick={() => setItems(items.filter((_, i) => i !== index))}
                >
                  <FiTrash2 />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="admin-button secondary"
              disabled={items.length >= (name === "memberFacts" ? 20 : 40)}
              onClick={() =>
                setItems([
                  ...items,
                  {
                    key: `custom_${crypto.randomUUID().replaceAll("-", "")}`,
                    label: "",
                  },
                ])
              }
            >
              <FiPlus />
              Add {name === "memberFacts" ? "field" : "option"}
            </button>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
          </fieldset>
          <footer className="admin-editor-actions">
            <button
              type="button"
              className="admin-button secondary"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button className="admin-button" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
