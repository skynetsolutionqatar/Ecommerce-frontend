"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchCategories, fetchCategory, categoryApi } from "@/lib/api/category.api";
import { STALE_CATALOG_MS } from "@/lib/react-query/policy";
import type {
  CategoryQuery,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from "@/types/category.types";

export const CATEGORIES_KEY = "categories";
export const CATEGORY_KEY = "category";

/** Store browse list: active categories (parents + leaves) for header, shop filters, and strips. */
export const STORE_CATEGORY_QUERY: CategoryQuery = {
  isActive: true,
  limit: 200,
  sortBy: "displayOrder",
  sortOrder: "asc",
};

export function useCategories(params?: CategoryQuery, enabled = true) {
  return useQuery({
    queryKey: [CATEGORIES_KEY, params],
    queryFn: () => fetchCategories(params),
    staleTime: STALE_CATALOG_MS,
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useCategory(id: string, enabled = true) {
  return useQuery({
    queryKey: [CATEGORY_KEY, id],
    queryFn: () => fetchCategory(id),
    enabled: !!id && enabled,
    staleTime: STALE_CATALOG_MS,
  });
}

export function useCategoryMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: [CATEGORIES_KEY] });
    void queryClient.invalidateQueries({ queryKey: [CATEGORY_KEY] });
  };

  const create = useMutation({
    mutationFn: (payload: CreateCategoryPayload) => categoryApi.create(payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCategoryPayload }) =>
      categoryApi.update(id, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => categoryApi.delete(id),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
