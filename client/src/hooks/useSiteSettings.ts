import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, publicReadOptions } from "../lib/api";
import {
  siteSettingsSchema,
  SITE_DEFAULTS,
  type SiteSettings,
} from "../schemas/siteSettings";

const KEY = ["settings", "site"];
export function useSiteSettings() {
  return useQuery({
    ...publicReadOptions,
    queryKey: KEY,
    queryFn: ({ signal }) =>
      api
        .get<SiteSettings>("/settings", { signal, timeout: 10000 })
        .then((response) => siteSettingsSchema.parse(response.data)),
    staleTime: 60_000,
  });
}
export function useSiteAppearance() {
  return useSiteSettings().data ?? SITE_DEFAULTS;
}
export function useSaveSiteSettings() {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (values: SiteSettings) =>
      api
        .put<SiteSettings>("/admin/settings", values)
        .then((response) => siteSettingsSchema.parse(response.data)),
    onSuccess: (values) => cache.setQueryData(KEY, values),
  });
}
