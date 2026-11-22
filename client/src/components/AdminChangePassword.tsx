import { useState } from "react";
import { useForm } from "react-hook-form";
import { api, apiErrorMessage } from "../lib/api";

type PasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmation: string;
};
export default function AdminPasswordForm() {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>();
  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setError("");
    setSaved(false);
    try {
      await api.put("/admin/auth/password", { currentPassword, newPassword });
      reset();
      setSaved(true);
    } catch (error) {
      setError(apiErrorMessage(error));
    }
  });
  return (
    <form
      className="admin-form-section max-w-md"
      onSubmit={submit}
      onChange={() => {
        setSaved(false);
        setError("");
      }}
    >
      <div>
        <label className="admin-label" htmlFor="current-password">
          Current password
        </label>
        <input
          id="current-password"
          className="admin-input"
          type="password"
          autoComplete="current-password"
          {...register("currentPassword", {
            required: "Enter your current password",
          })}
        />
        {errors.currentPassword && (
          <p className="mt-2 text-xs text-red-700">
            {errors.currentPassword.message}
          </p>
        )}
      </div>
      <div>
        <label className="admin-label" htmlFor="new-password">
          New password
        </label>
        <input
          id="new-password"
          className="admin-input"
          type="password"
          autoComplete="new-password"
          {...register("newPassword", {
            required: "Enter a new password",
            pattern: {
              value: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{10,}$/,
              message:
                "Use at least 10 characters, including a letter, number and special character",
            },
            maxLength: { value: 72, message: "Use no more than 72 characters" },
          })}
        />
        {errors.newPassword && (
          <p className="mt-2 text-xs text-red-700">
            {errors.newPassword.message}
          </p>
        )}
      </div>
      <div>
        <label className="admin-label" htmlFor="confirm-password">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          className="admin-input"
          type="password"
          autoComplete="new-password"
          {...register("confirmation", {
            required: "Confirm your new password",
            validate: (value) =>
              value === getValues("newPassword") || "Passwords do not match",
          })}
        />
        {errors.confirmation && (
          <p className="mt-2 text-xs text-red-700">
            {errors.confirmation.message}
          </p>
        )}
      </div>
      <div>
        <button className="admin-button" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Change password"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="text-sm">
          Password changed.
        </p>
      )}
    </form>
  );
}
