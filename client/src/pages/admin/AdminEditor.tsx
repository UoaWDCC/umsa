import AdminList from "../../components/AdminList";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { FiSend } from "react-icons/fi";
import { api, apiErrorMessage } from "../../lib/api";

export default function AdminAdder() {
  const [email, setEmail] = useState("");
  const invitation = useMutation({
    mutationFn: (to: string) => api.post("/admin/send-invite", { to }),
  });
  return (
    <>
      <div className="admin-page-heading">
        <h1>Admin accounts</h1>
      </div>
      <section className="admin-panel mb-7">
        <h2 className="mb-5">Invite an admin</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            invitation.mutate(email.trim());
          }}
        >
          <label htmlFor="admin-invite-email" className="admin-label">
            Email address
          </label>
          <div className="flex flex-wrap items-start gap-3">
            <input
              id="admin-invite-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              disabled={invitation.isPending}
              onChange={(event) => {
                setEmail(event.target.value);
                invitation.reset();
              }}
              className="admin-input max-w-md"
              placeholder="name@example.com"
            />
            <button
              type="submit"
              className="admin-button"
              disabled={invitation.isPending}
            >
              <FiSend size={14} />
              {invitation.isPending ? "Sending…" : "Send invitation"}
            </button>
          </div>
          {invitation.isSuccess && (
            <p role="status" className="mt-4 text-sm">
              Invitation sent to {email}.
            </p>
          )}
          {invitation.isError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {apiErrorMessage(invitation.error)}
            </p>
          )}
        </form>
      </section>
      <AdminList />
    </>
  );
}
