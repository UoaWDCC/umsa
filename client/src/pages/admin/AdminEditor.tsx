import AdminList from "../../components/AdminList";
import PermissionFields from "../../components/admin/PermissionFields";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FiSend } from "react-icons/fi";
import { api, apiErrorMessage } from "../../lib/api";
import type { Permission } from "../../lib/adminAccess";
export default function AdminAdder() {
  const [email, setEmail] = useState("");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const cache = useQueryClient();
  const invitation = useMutation({
    mutationFn: (delivery: "email" | "link") =>
      api.post<{ ok: boolean; invitationUrl?: string }>("/admin/send-invite", {
        to: email.trim(),
        permissions,
        delivery,
      }),
    onSuccess: () =>
      cache.invalidateQueries({ queryKey: ["admin", "invitations"] }),
  });
  return (
    <>
      <div className="admin-page-heading">
        <h1>Admin accounts</h1>
      </div>
      <section className="admin-panel mb-7">
        <h2 className="mb-5">Invite an admin</h2>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            invitation.mutate("email");
          }}
        >
          <label className="admin-label">
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              className="admin-input mt-2 max-w-md"
              value={email}
              disabled={invitation.isPending}
              onChange={(event) => {
                setEmail(event.target.value);
                invitation.reset();
              }}
            />
          </label>
          <PermissionFields
            value={permissions}
            onChange={(value) => {
              setPermissions(value);
              invitation.reset();
            }}
            disabled={invitation.isPending}
          />
          <div className="flex flex-wrap gap-3">
            <button
              className="admin-button"
              disabled={invitation.isPending || !permissions.length}
            >
              <FiSend />
              {invitation.isPending ? "Sending…" : "Send invitation"}
            </button>
            <button
              type="button"
              className="admin-button secondary"
              disabled={invitation.isPending || !permissions.length}
              onClick={(event) => {
                if (event.currentTarget.form?.reportValidity())
                  invitation.mutate("link");
              }}
            >
              Create invite link
            </button>
          </div>
          {invitation.data?.data.invitationUrl && (
            <label className="admin-label">
              Invitation link
              <input
                readOnly
                className="admin-input mt-2"
                value={invitation.data.data.invitationUrl}
                onFocus={(event) => event.target.select()}
              />
            </label>
          )}
          {invitation.isSuccess && (
            <p role="status" className="text-sm">
              {invitation.data?.data.invitationUrl
                ? "Invitation link created."
                : `Invitation sent to ${email}.`}
            </p>
          )}
          {invitation.isError && (
            <p role="alert" className="text-sm text-red-700">
              {apiErrorMessage(invitation.error)}
            </p>
          )}
        </form>
      </section>
      <AdminList />
    </>
  );
}
