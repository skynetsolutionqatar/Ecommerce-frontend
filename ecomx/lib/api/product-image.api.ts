import apiClient, { apiGet, apiPatch } from "./client";
import { apiResourcePath } from "@/lib/api/path-segment";
import type { ApiResponse } from "@/types/api.types";
import type { ApiProduct, ProductQueryParams } from "@/types/product.types";
import type { ProductImageStatus } from "@/lib/admin/product-image-status";

export type ImageSuggestion = {
  url: string;
  kind: string;
};

export type ImageSuggestionProduct = {
  name: string;
  brand: string;
  barcode: string;
  quantity: string;
  images: ImageSuggestion[];
};

export type ImageSuggestionGroup = {
  provider: string;
  label: string;
  attribution: string;
  products: ImageSuggestionProduct[];
};

export type ImportedImagePreview = {
  preview: string;
  width: number;
  height: number;
  bytes: number;
  kind: string;
};

export type ImageSearchResult = {
  url: string;
  thumbnail: string;
};

export type AssignImageResult = {
  product: ApiProduct;
  imageStatus: ProductImageStatus;
  uploaded: { url: string; publicId: string; bytes: number };
};

export const productImageApi = {
  suggestions: async (
    params: { barcode?: string; name?: string; brand?: string },
    signal?: AbortSignal
  ) => {
    const { data } = await apiClient.get<ApiResponse<{ groups: ImageSuggestionGroup[] }>>(
      "/products/images/suggestions",
      { params, signal, timeout: 20000 }
    );
    return data.data;
  },

  search: async (q: string, signal?: AbortSignal) => {
    const { data } = await apiClient.get<ApiResponse<{ results: ImageSearchResult[] }>>(
      "/products/images/search",
      { params: { q }, signal, timeout: 20000 }
    );
    return data.data;
  },

  importUrl: async (url: string) => {
    const { data } = await apiClient.post<ApiResponse<ImportedImagePreview>>(
      "/products/images/import-url",
      { url },
      { timeout: 45000 }
    );
    return data.data;
  },

  assign: async (productId: string, form: FormData) => {
    const { data } = await apiClient.post<ApiResponse<AssignImageResult>>(
      apiResourcePath("/products/images", productId),
      form,
      { timeout: 60000 }
    );
    return data.data;
  },

  updateGallery: async (
    productId: string,
    body: { images: string[]; thumbnail?: string; confirmRemove?: boolean }
  ) => {
    const res = await apiPatch<{ product: ApiProduct; imageStatus: ProductImageStatus }>(
      apiResourcePath("/products/images", productId),
      body
    );
    return res.data;
  },

  nextPending: async (productId: string, params?: ProductQueryParams) => {
    const res = await apiGet<{ product: ApiProduct | null; imageStatus?: ProductImageStatus }>(
      `${apiResourcePath("/products/images", productId)}/next`,
      params as Record<string, unknown>
    );
    return res.data;
  },
};

/**
 * Imports a search result. Many sites refuse downloads or serve oversized files,
 * so fall back to the thumbnail when the full image fails.
 */
export async function importSearchImage(url: string, thumbnail?: string) {
  try {
    return { ...(await productImageApi.importUrl(url)), usedThumbnail: false };
  } catch (err) {
    if (!thumbnail || thumbnail === url) throw err;
    return { ...(await productImageApi.importUrl(thumbnail)), usedThumbnail: true };
  }
}
