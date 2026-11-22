import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLogout, useMe, ME_KEY } from "../hooks/useAuth";
import { Link } from "react-router-dom";
import { FiArrowUpRight, FiTrash2 } from "react-icons/fi";
import { api, apiErrorMessage } from "../lib/api";

type AdminAccount = { _id: string; email: string };
export default function AdminList() {
  const user = useMe().data;
  const logout = useLogout();
  const cache = useQueryClient();
  const [notice, setNotice] = useState("");
  const query = useQuery({
    queryKey: ["admin", "accounts"],
    queryFn: () =>
      api
        .get<AdminAccount[]>("/admin/settings/admins")
        .then((response) => response.data),
  });
  const remove = useMutation({
    mutationFn: (account: AdminAccount) =>
      api.delete(`/admin/settings/admins/${account._id}`),
    onSuccess: async (_response, account) => {
      if (account.email === user?.email) {
        cache.setQueryData(ME_KEY, null);
        logout.mutate();
      } else {
        setNotice(`Removed ${account.email}.`);
        await cache.invalidateQueries({ queryKey: ["admin", "accounts"] });
      }
    },
  });
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <h2>Current admins</h2>
        {query.data && <span className="admin-count">{query.data.length}</span>}
      </div>
      {query.isPending && (
        <p role="status" className="text-sm">
          Loading admins…
        </p>
      )}
      {query.isError && (
        <p role="alert" className="text-sm">
          Could not load admins.{" "}
          <button className="underline" onClick={() => void query.refetch()}>
            Try again
          </button>
        </p>
      )}
      <ul className="divide-y divide-gray-100">
        {query.data?.map((account) => (
          <li key={account._id} className="flex items-center gap-3 py-4">
            <span className="admin-avatar">
              {account.email.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <Link
                className="flex items-center gap-2 text-sm font-medium"
                to={`/admin/admins/${encodeURIComponent(account.email)}`}
              >
                <span className="truncate">{account.email}</span>
                <FiArrowUpRight className="shrink-0" />
              </Link>
              {account.email === user?.email && (
                <span className="text-[11px] text-foreground-secondary">
                  You
                </span>
              )}
            </div>
            <button
              type="button"
              className="rounded-lg p-2 text-foreground-secondary disabled:opacity-30"
              disabled={remove.isPending || query.data?.length === 1}
              title={
                query.data?.length === 1
                  ? "The last admin cannot be removed"
                  : "Remove admin"
              }
              aria-label={`Remove ${account.email}`}
              onClick={() => {
                setNotice("");
                if (
                  window.confirm(
                    `Remove admin access for ${account.email}?${account.email === user?.email ? " You will be signed out." : ""}`,
                  )
                )
                  remove.mutate(account);
              }}
            >
              <FiTrash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      {query.data?.length === 1 && (
        <p className="mt-4 text-xs text-foreground-secondary">
          At least one admin must remain.
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm">
          {notice}
        </p>
      )}
      {remove.isError && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {apiErrorMessage(remove.error)}
        </p>
      )}
    </section>
  );
}
