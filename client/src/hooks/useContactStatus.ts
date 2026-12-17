import { useQuery } from "@tanstack/react-query";
import { api, publicReadOptions } from "../lib/api";
export function useContactStatus() {
  return useQuery({
    ...publicReadOptions,
    queryKey: ["contact", "status"],
    queryFn: ({ signal }) =>
      api
        .get<{
          available: boolean;
        }>("/contact/status", { signal, timeout: 10000 })
        .then((r) => r.data),
    staleTime: 30000,
  });
}
