import { useState } from "react";
import { useForm } from "react-hook-form";
import { PERMISSION_LABELS, type Permission } from "../../lib/adminAccess";
import { Link, useLoaderData } from "react-router-dom";
import { api, apiErrorMessage } from "../../lib/api";
import AuthPage from "../../components/admin/AuthPage";

type Values = { password: string; confirmation: string };
export default function CreateAdminAccount() {
  const invitation = useLoaderData<{
    validToken: boolean;
    email?: string;
    permissions?: Permission[];
  }>();
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Values>();
  const submit = handleSubmit(async ({ password }) => {
    setError("");
    try {
      await api.post("/invite/accept", {
        rawToken: new URLSearchParams(window.location.search).get("token"),
        password,
      });
      setDone(true);
    } catch (error) {
      setError(apiErrorMessage(error));
    }
  });
  if (!invitation.validToken)
    return (
      <AuthPage title="Invitation unavailable">
        <p className="mb-6 text-sm">
          This link has expired, was revoked or has already been used. Ask an
          owner for a new invitation.
        </p>
        <Link className="admin-button" to="/admin/login">
          Back to log in
        </Link>
      </AuthPage>
    );
  return (
    <AuthPage title={done ? "Account ready" : "Create your account"}>
      {done ? (
        <Link className="admin-button" to="/admin/login">
          Go to log in
        </Link>
      ) : (
        <form onSubmit={submit} className="admin-form-section">
          <div>
            <span className="admin-label">Email</span>
            <p className="break-all text-sm">{invitation.email}</p>
          </div>
          <div>
            <span className="admin-label">Access</span>
            <p className="text-sm">
              {invitation.permissions
                ?.map((p) => PERMISSION_LABELS[p])
                .join(", ")}
            </p>
          </div>
          <div>
            <label className="admin-label" htmlFor="create-password">
              Password
            </label>
            <input
              id="create-password"
              type="password"
              autoComplete="new-password"
              className="admin-input"
              {...register("password", {
                required: "Enter a password",
                maxLength: {
                  value: 72,
                  message: "Use no more than 72 characters",
                },
                pattern: {
                  value: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{10,}$/,
                  message:
                    "Use at least 10 characters, including a letter, number and special character",
                },
              })}
            />
            {errors.password && (
              <p className="mt-2 text-xs text-red-700">
                {errors.password.message}
              </p>
            )}
          </div>
          <div>
            <label className="admin-label" htmlFor="create-confirmation">
              Confirm password
            </label>
            <input
              id="create-confirmation"
              type="password"
              autoComplete="new-password"
              className="admin-input"
              {...register("confirmation", {
                required: "Confirm your password",
                validate: (value) =>
                  value === getValues("password") || "Passwords do not match",
              })}
            />
            {errors.confirmation && (
              <p className="mt-2 text-xs text-red-700">
                {errors.confirmation.message}
              </p>
            )}
          </div>
          <button className="admin-button" disabled={isSubmitting}>
            {isSubmitting ? "Creating…" : "Create account"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </form>
      )}
    </AuthPage>
  );
}
