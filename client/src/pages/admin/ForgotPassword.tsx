import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useResetPassword } from "../../hooks/useAuth";
import { apiErrorMessage } from "../../lib/api";
import AuthPage from "../../components/admin/AuthPage";

type Values = { newPassword: string; confirmation: string };
export default function ForgotPassword() {
  const reset = useResetPassword();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<Values>();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  return (
    <AuthPage title="New password">
      <form
        className="admin-form-section"
        onSubmit={handleSubmit((values) =>
          reset.mutate(
            { token, newPassword: values.newPassword },
            { onSuccess: () => navigate("/admin/login", { replace: true }) },
          ),
        )}
      >
        <div>
          <label className="admin-label" htmlFor="reset-password">
            New password
          </label>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            className="admin-input"
            {...register("newPassword", {
              required: "Enter a new password",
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
          {errors.newPassword && (
            <p className="mt-2 text-xs text-red-700">
              {errors.newPassword.message}
            </p>
          )}
        </div>
        <div>
          <label className="admin-label" htmlFor="reset-confirmation">
            Confirm new password
          </label>
          <input
            id="reset-confirmation"
            type="password"
            autoComplete="new-password"
            className="admin-input"
            {...register("confirmation", {
              required: "Confirm your password",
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
        <button className="admin-button" disabled={reset.isPending}>
          {reset.isPending ? "Saving…" : "Save password"}
        </button>
        {reset.isError && (
          <p role="alert" className="text-sm text-red-700">
            {apiErrorMessage(reset.error)}
          </p>
        )}
      </form>
    </AuthPage>
  );
}
