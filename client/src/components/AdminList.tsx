import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FiTrash2, FiX } from "react-icons/fi";
import { useMe, ME_KEY } from "../hooks/useAuth";
import { api, apiErrorMessage } from "../lib/api";
import {
  PERMISSION_LABELS,
  type AdminAccess,
  type AdminRole,
  type Permission,
} from "../lib/adminAccess";
import ConfirmDialog from "./admin/ConfirmDialog";
import PermissionFields from "./admin/PermissionFields";

type Account = AdminAccess & { _id: string };
type Invite = {
  id: string;
  email: string;
  permissions: Permission[];
  expiresAt: string;
};
export default function AdminList() {
  const me = useMe().data;
  const cache = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Account | null>(null);
  const [notice, setNotice] = useState("");
  const [grant, setGrant] = useState(false);
  const [deleting, setDeleting] = useState<{
    id: string;
    email: string;
    invite?: boolean;
  } | null>(null);
  const query = useQuery({
    queryKey: ["admin", "accounts"],
    queryFn: () =>
      api.get<Account[]>("/admin/settings/admins").then((r) => r.data),
  });
  const invites = useQuery({
    queryKey: ["admin", "invitations"],
    queryFn: () =>
      api
        .get<Invite[]>("/admin/settings/admins/invitations")
        .then((r) => r.data),
  });
  useEffect(() => {
    if (draft && !dialog.current?.open) dialog.current?.showModal();
    else if (!draft && dialog.current?.open) dialog.current.close();
  }, [draft]);
  const refresh = () =>
    Promise.all([
      cache.invalidateQueries({ queryKey: ["admin", "accounts"] }),
      cache.invalidateQueries({ queryKey: ["admin", "invitations"] }),
      cache.invalidateQueries({ queryKey: ME_KEY }),
    ]);
  const update = useMutation({
    mutationFn: (account: Account) =>
      api.patch(`/admin/settings/admins/${account._id}`, {
        role: account.role,
        permissions: account.permissions,
      }),
    onSuccess: async () => {
      setGrant(false);
      setDraft(null);
      setNotice("Access updated.");
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: () =>
      api.delete(
        `/admin/settings/admins/${deleting?.invite ? "invitations/" : ""}${deleting?.id}`,
      ),
    onSuccess: async () => {
      setDeleting(null);
      setNotice("Access removed.");
      await refresh();
    },
  });
  const owners = query.data?.filter((a) => a.role === "owner").length ?? 0;
  const save = () => {
    if (!draft) return;
    if (
      draft.role === "owner" &&
      query.data?.find((a) => a._id === draft._id)?.role !== "owner"
    )
      setGrant(true);
    else update.mutate(draft);
  };
  return (
    <>
      <section className="admin-panel mb-7">
        <div className="admin-panel-heading">
          <h2>Current admins</h2>
          {query.data && (
            <span className="admin-count">{query.data.length}</span>
          )}
        </div>
        {query.isPending && <p role="status">Loading admins…</p>}
        {query.isError && (
          <p role="alert">
            Could not load admins.{" "}
            <button className="underline" onClick={() => void query.refetch()}>
              Try again
            </button>
          </p>
        )}
        <ul className="divide-y divide-gray-100">
          {query.data?.map((account) => (
            <li
              key={account._id}
              className="flex flex-wrap items-center gap-3 py-4"
            >
              <span className="admin-avatar">
                {account.email[0].toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  className="break-all text-sm font-semibold"
                  to={`/admin/admins/${encodeURIComponent(account.email)}`}
                >
                  {account.email}
                </Link>
                <p className="mt-1 text-xs text-foreground-secondary">
                  {account.role === "owner"
                    ? "Owner"
                    : account.permissions
                        .map((p) => PERMISSION_LABELS[p])
                        .join(", ") || "No editing permissions"}
                  {account.email === me?.email ? " · You" : ""}
                </p>
              </div>
              <button
                className="admin-button secondary"
                onClick={() => {
                  update.reset();
                  setDraft({
                    ...account,
                    permissions: [...account.permissions],
                  });
                }}
              >
                Manage access
              </button>
              <button
                className="p-2 text-gray-500 disabled:opacity-30"
                aria-label={`Remove ${account.email}`}
                title={
                  account.role === "owner" && owners === 1
                    ? "Promote another owner first"
                    : "Remove admin"
                }
                disabled={account.role === "owner" && owners === 1}
                onClick={() => {
                  remove.reset();
                  setDeleting({ id: account._id, email: account.email });
                }}
              >
                <FiTrash2 />
              </button>
            </li>
          ))}
        </ul>
        {notice && (
          <p role="status" className="mt-4 text-sm">
            {notice}
          </p>
        )}
      </section>
      <section className="admin-panel">
        <h2 className="mb-5">Pending invitations</h2>
        {invites.isPending && <p role="status">Loading invitations…</p>}
        {invites.isError && (
          <p role="alert">
            Could not load invitations.{" "}
            <button
              className="underline"
              onClick={() => void invites.refetch()}
            >
              Try again
            </button>
          </p>
        )}
        {invites.data?.length === 0 && (
          <p className="text-sm text-foreground-secondary">
            No pending invitations.
          </p>
        )}
        <ul className="divide-y divide-gray-100">
          {invites.data?.map((invite) => (
            <li key={invite.id} className="flex items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-semibold">
                  {invite.email}
                </p>
                <p className="mt-1 text-xs text-foreground-secondary">
                  {invite.permissions
                    .map((p) => PERMISSION_LABELS[p])
                    .join(", ")}
                </p>
                <p className="mt-1 text-xs text-foreground-secondary">
                  Expires {new Date(invite.expiresAt).toLocaleString("en-NZ")}
                </p>
              </div>
              <button
                className="admin-button secondary"
                onClick={() => {
                  remove.reset();
                  setDeleting({
                    id: invite.id,
                    email: invite.email,
                    invite: true,
                  });
                }}
              >
                Revoke
              </button>
            </li>
          ))}
        </ul>
      </section>
      <dialog
        ref={dialog}
        className="admin-options-dialog admin-console"
        aria-label="Manage admin access"
        onCancel={(event) => {
          if (update.isPending) event.preventDefault();
          else setDraft(null);
        }}
      >
        {draft && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <header className="admin-editor-header">
              <h2>Manage access</h2>
              <button
                type="button"
                aria-label="Close access editor"
                disabled={update.isPending}
                onClick={() => setDraft(null)}
              >
                <FiX />
              </button>
            </header>
            <fieldset disabled={update.isPending} className="space-y-5 p-6">
              <p className="break-all text-sm font-semibold">{draft.email}</p>
              <label className="admin-label">
                Account type
                <select
                  className="admin-input mt-2"
                  value={draft.role}
                  onChange={(event) => {
                    update.reset();
                    setDraft({
                      ...draft,
                      role: event.target.value as AdminRole,
                    });
                  }}
                >
                  <option value="editor">Admin</option>
                  <option value="owner">Owner</option>
                </select>
              </label>
              {draft.role === "editor" ? (
                <PermissionFields
                  value={draft.permissions}
                  onChange={(permissions) =>
                    setDraft({ ...draft, permissions })
                  }
                />
              ) : (
                <p className="text-sm">
                  Owners can edit every section and manage admin accounts.
                </p>
              )}
              {update.isError && (
                <p role="alert" className="text-sm text-red-700">
                  {apiErrorMessage(update.error)}
                </p>
              )}
            </fieldset>
            <footer className="admin-editor-actions">
              <button
                type="button"
                className="admin-button secondary"
                disabled={update.isPending}
                onClick={() => setDraft(null)}
              >
                Cancel
              </button>
              <button className="admin-button" disabled={update.isPending}>
                {update.isPending ? "Saving…" : "Save access"}
              </button>
            </footer>
          </form>
        )}
      </dialog>
      <ConfirmDialog
        open={grant}
        title={`Make ${draft?.email ?? "this admin"} an owner?`}
        confirmLabel="Make owner"
        busy={update.isPending}
        error={update.isError ? apiErrorMessage(update.error) : undefined}
        onCancel={() => setGrant(false)}
        onConfirm={() => {
          if (draft) update.mutate(draft);
        }}
      >
        They will be able to manage all content, invite admins and change other
        accounts’ access.
      </ConfirmDialog>
      <ConfirmDialog
        open={!!deleting}
        title={deleting?.invite ? "Revoke invitation?" : "Remove admin access?"}
        confirmLabel={deleting?.invite ? "Revoke" : "Remove admin"}
        busy={remove.isPending}
        error={remove.isError ? apiErrorMessage(remove.error) : undefined}
        onCancel={() => setDeleting(null)}
        onConfirm={() => remove.mutate()}
      >
        {deleting?.email}
        {deleting?.invite
          ? " will no longer be able to use this invitation."
          : " will no longer have access to the CMS."}
      </ConfirmDialog>
    </>
  );
}
