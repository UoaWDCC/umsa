import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Navigate, useNavigate } from "react-router-dom";
import { loginSchema, type LoginValues } from "../../schemas/auth";
import { useLogin, useMe } from "../../hooks/useAuth";
import { apiErrorMessage } from "../../lib/api";
import AdminForgotPassword from "../../components/AdminForgotPassword";
import AuthPage from "../../components/admin/AuthPage";

export default function AdminLogin() {
  const [forgot, setForgot] = useState(false);
  const navigate = useNavigate();
  const me = useMe();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });
  if (me.data) return <Navigate to="/admin" replace />;
  const submit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: () => navigate("/admin", { replace: true }),
    }),
  );
  return (
    <AuthPage title={forgot ? "Reset password" : "Log in"}>
      {forgot ? (
        <AdminForgotPassword />
      ) : (
        <form onSubmit={submit} className="admin-form-section">
          <div>
            <label className="admin-label" htmlFor="login-email">
              Email
            </label>
            <input
              id="login-email"
              {...register("email")}
              autoComplete="email"
              type="email"
              className="admin-input"
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && (
              <p className="mt-2 text-xs text-red-700">
                {errors.email.message}
              </p>
            )}
          </div>
          <div>
            <label className="admin-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              {...register("password")}
              autoComplete="current-password"
              type="password"
              className="admin-input"
              aria-invalid={Boolean(errors.password)}
            />
            {errors.password && (
              <p className="mt-2 text-xs text-red-700">
                {errors.password.message}
              </p>
            )}
          </div>
          <button className="admin-button w-full" disabled={login.isPending}>
            {login.isPending ? "Logging in…" : "Log in"}
          </button>
          {login.isError && (
            <p role="alert" className="text-sm text-red-700">
              {apiErrorMessage(login.error)}
            </p>
          )}
        </form>
      )}
      <button
        type="button"
        onClick={() => setForgot(!forgot)}
        className="mt-6 text-xs font-semibold text-accent1-primary underline underline-offset-4"
      >
        {forgot ? "Back to log in" : "Forgot password?"}
      </button>
    </AuthPage>
  );
}
