export const PERMISSIONS = [
  "home",
  "events",
  "gallery",
  "team",
  "sponsors",
  "faqs",
  "settings",
] as const;
export type Permission = (typeof PERMISSIONS)[number];
export type AdminRole = "owner" | "editor";
export type AdminAccess = {
  id: string;
  email: string;
  role: AdminRole;
  permissions: Permission[];
};
export function hasPermission(
  admin: Pick<AdminAccess, "role" | "permissions"> | null | undefined,
  permission: Permission,
) {
  return admin?.role === "owner" || !!admin?.permissions?.includes(permission);
}
export function serializeAdmin(user: {
  id: string;
  email: string;
  role?: AdminRole;
  permissions?: Permission[];
}): AdminAccess {
  return {
    id: user.id,
    email: user.email,
    role: user.role === "owner" ? "owner" : "editor",
    permissions:
      user.role === "owner"
        ? [...PERMISSIONS]
        : (user.permissions ?? [...PERMISSIONS]),
  };
}
