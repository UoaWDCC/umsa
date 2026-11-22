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
export const PERMISSION_LABELS: Record<Permission, string> = {
  home: "Homepage",
  events: "Events",
  gallery: "Gallery",
  team: "Team",
  sponsors: "Sponsors",
  faqs: "FAQs",
  settings: "Site settings, signup & contact",
};
export function routePermission(path: string): Permission | "owner" | null {
  if (path === "/admin/admin-adder") return "owner";
  if (path.startsWith("/admin/home-content")) return "home";
  if (path.startsWith("/admin/events")) return "events";
  if (path.startsWith("/admin/gallery")) return "gallery";
  if (path.startsWith("/admin/team")) return "team";
  if (path.startsWith("/admin/sponsors")) return "sponsors";
  if (path.startsWith("/admin/faqs")) return "faqs";
  if (path.startsWith("/admin/settings")) return "settings";
  return null;
}
