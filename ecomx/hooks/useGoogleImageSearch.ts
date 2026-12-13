import { useQuery } from "@tanstack/react-query";
import { productImageApi } from "@/lib/api/product-image.api";

export const GOOGLE_IMAGE_SEARCH_KEY = "google-image-search";

/** Runs only for a submitted query. No retry: a blocked search stays blocked. */
export function useGoogleImageSearch(query: string) {
  return useQuery({
    queryKey: [GOOGLE_IMAGE_SEARCH_KEY, query],
    queryFn: ({ signal }) => productImageApi.search(query, signal),
    enabled: query.length >= 2,
    retry: false,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
