import { Link, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import { useMe } from "../../hooks/useAuth";
import AdminPasswordForm from "../../components/AdminChangePassword";

export default function AdminDetails() {
  const email = useParams().adminEmail ?? "";
  const user = useMe().data;
  return (
    <>
      <Link
        className="mb-6 inline-flex items-center gap-2 text-xs text-foreground-secondary"
        to={user?.role === "owner" ? "/admin/admin-adder" : "/admin"}
      >
        <FiArrowLeft /> {user?.role === "owner" ? "All admins" : "Overview"}
      </Link>
      <div className="admin-page-heading">
        <h1>Admin account</h1>
      </div>
      <section className="admin-panel max-w-2xl">
        <p className="mb-7 break-all text-sm font-semibold">{email}</p>
        {user?.email === email ? (
          <>
            <h2 className="mb-6">Change password</h2>
            <AdminPasswordForm />
          </>
        ) : (
          <p className="text-sm text-foreground-secondary">
            Only this admin can change their password.
          </p>
        )}
      </section>
    </>
  );
}
