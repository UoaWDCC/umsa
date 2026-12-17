import { useQuery } from "@tanstack/react-query";
import { api, publicReadOptions } from "../lib/api";
import type { GalleryItem } from "../types/content";
type PhotoPage = {
  items: GalleryItem[];
  page: number;
  pages: number;
  total: number;
};
export function useAlbumPhotos(
  albumId: string | undefined,
  page: number,
  enabled = true,
  retainPreviousPage = true,
) {
  return useQuery<PhotoPage>({
    ...publicReadOptions,
    queryKey: ["gallery", "album", albumId, page],
    enabled: Boolean(albumId) && enabled,
    placeholderData: (previous, query) =>
      retainPreviousPage && query?.queryKey[2] === albumId
        ? previous
        : undefined,
    queryFn: ({ signal }) =>
      api
        .get<PhotoPage>(`/albums/${encodeURIComponent(albumId!)}/photos`, {
          params: { page, limit: 24 },
          signal,
          timeout: 10000,
        })
        .then((r) => r.data),
  });
}
