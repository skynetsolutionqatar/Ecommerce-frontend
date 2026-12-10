import { apiResourcePath } from "@/lib/api/path-segment";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";
import type { PaginationMeta } from "@/types/api.types";
import type {
  ApiCategory,
  CategoryQuery,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from "@/types/category.types";

export const categoryApi = {
  getAll: (params?: CategoryQuery) =>
    apiGet<{ categories: ApiCategory[] }>("/categories", params as Record<string, unknown>),

  getById: (id: string) => apiGet<{ category: ApiCategory }>(apiResourcePath("/categories", id)),

  getBySlug: (slug: string) =>
    apiGet<{ category: ApiCategory }>(apiResourcePath("/categories/slug", slug)),

  create: (payload: CreateCategoryPayload) =>
    apiPost<{ category: ApiCategory }>("/categories/add", payload),

  update: (id: string, payload: UpdateCategoryPayload) =>
    apiPatch<{ category: ApiCategory }>(apiResourcePath("/categories", id), payload),

  delete: (id: string) => apiDelete<{ category: ApiCategory }>(apiResourcePath("/categories", id)),

  bulkStatus: (ids: string[], isActive: boolean) =>
    apiPatch<{ matched: number; updated: number; requested: number }>("/categories/bulk/status", {
      ids,
      isActive,
    }),

  bulkDelete: (ids: string[]) =>
    apiPost<{ deleted: number; requested: number }>("/categories/bulk/delete", { ids }),
};

export type CategoriesResult = {
  categories: ApiCategory[];
  pagination?: PaginationMeta;
};

export async function fetchCategories(params?: CategoryQuery): Promise<CategoriesResult> {
  const res = await categoryApi.getAll(params);
  return {
    categories: res.data.categories ?? (res.data as unknown as ApiCategory[]),
    pagination: res.pagination,
  };
}

export async function fetchCategory(id: string): Promise<ApiCategory> {
  const res = await categoryApi.getById(id);
  return res.data.category;
}
