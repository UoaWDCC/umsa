import { useForm } from "react-hook-form";
import { useForgotPassword } from "../hooks/useAuth";
import { apiErrorMessage } from "../lib/api";

export default function AdminForgotPassword() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>();
  const reset = useForgotPassword();
  return (
    <form
      className="admin-form-section"
      onSubmit={handleSubmit((values) => reset.mutate({ to: values.email }))}
    >
      <div>
        <label className="admin-label" htmlFor="reset-email">
          Email address
        </label>
        <input
          id="reset-email"
          type="email"
          autoComplete="email"
          className="admin-input"
          {...register("email", {
            required: "Enter your email address",
            onChange: () => reset.reset(),
          })}
        />
        {errors.email && (
          <p className="mt-2 text-xs text-red-700">{errors.email.message}</p>
        )}
      </div>
      <button className="admin-button" disabled={reset.isPending}>
        {reset.isPending ? "Sending…" : "Send reset link"}
      </button>
      {reset.isSuccess && (
        <p role="status" className="text-sm">
          {reset.data.message}
        </p>
      )}
      {reset.isError && (
        <p role="alert" className="text-sm text-red-700">
          {apiErrorMessage(reset.error)}
        </p>
      )}
    </form>
  );
}
