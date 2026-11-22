import {
  PERMISSIONS,
  PERMISSION_LABELS,
  type Permission,
} from "../../lib/adminAccess";
export default function PermissionFields({
  value,
  onChange,
  disabled = false,
}: {
  value: Permission[];
  onChange: (value: Permission[]) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="admin-label">Section permissions</legend>
      <div className="mb-3 flex gap-4 text-xs">
        <button
          type="button"
          className="underline"
          onClick={() => onChange([...PERMISSIONS])}
        >
          Select all
        </button>
        <button
          type="button"
          className="underline"
          onClick={() => onChange([])}
        >
          Clear
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {PERMISSIONS.map((permission) => (
          <label
            key={permission}
            className="flex items-center gap-3 rounded-xl border border-gray-150 bg-white px-3 py-3 text-sm"
          >
            <input
              className="h-4 w-4 accent-accent1-primary"
              type="checkbox"
              checked={value.includes(permission)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...value, permission]
                    : value.filter((p) => p !== permission),
                )
              }
            />
            {PERMISSION_LABELS[permission]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
