import { useState } from "react";
import { FiImage, FiUpload, FiX } from "react-icons/fi";
import { useImageUpload } from "../../hooks/useImageUpload";
import { apiErrorMessage } from "../../lib/api";

type Props = {
  value: string;
  folder: string;
  onChange: (url: string) => void;
  onBusy: (busy: boolean) => void;
};
export default function ImageUploadField({
  value,
  folder,
  onChange,
  onBusy,
}: Props) {
  const upload = useImageUpload(folder);
  const [error, setError] = useState("");
  const choose = async (file?: File) => {
    if (!file) return;
    setError("");
    if (
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setError("Choose a JPEG, PNG or WebP image under 5 MB.");
      return;
    }
    onBusy(true);
    try {
      onChange((await upload.mutateAsync(file)).url);
    } catch (error) {
      setError(apiErrorMessage(error));
    } finally {
      onBusy(false);
    }
  };
  return (
    <div className="admin-upload">
      {value ? (
        <img
          src={value}
          alt="Selected image"
          className="admin-upload-preview"
        />
      ) : (
        <div className="admin-upload-placeholder">
          <FiImage size={25} />
          <span>No image selected</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`admin-button secondary admin-file-button ${upload.isPending ? "opacity-50" : ""}`}
        >
          <FiUpload size={13} />
          {upload.isPending
            ? "Uploading…"
            : value
              ? "Replace image"
              : "Choose image"}
          <input
            type="file"
            aria-label="Upload image"
            accept="image/jpeg,image/png,image/webp"
            disabled={upload.isPending}
            onChange={(event) => {
              void choose(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {value && (
          <button
            type="button"
            disabled={upload.isPending}
            onClick={() => {
              onChange("");
              setError("");
            }}
            className="inline-flex items-center gap-1 text-xs text-foreground-secondary"
          >
            <FiX size={13} /> Remove
          </button>
        )}
      </div>
      <p className="mt-3 text-[11px] text-foreground-secondary">
        JPEG, PNG or WebP · Up to 5 MB
      </p>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-foreground-secondary">
          Use image URL
        </summary>
        <input
          type="url"
          aria-label="Image URL"
          disabled={upload.isPending}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="admin-input mt-3"
          placeholder="https://…"
        />
      </details>
      {upload.isPending && (
        <p role="status" className="mt-3 text-xs">
          Uploading image…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
