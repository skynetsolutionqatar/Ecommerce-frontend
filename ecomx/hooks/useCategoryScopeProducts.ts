"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchProductsForCategoryScope } from "@/lib/api/product.api";
import { PRODUCTS_KEY } from "@/hooks/useProducts";
import type { ProductQueryParams } from "@/types/product.types";

export function useCategoryScopeProducts(
  scopeIds: string[] | undefined,
  params: ProductQueryParams | undefined,
  enabled: boolean,
  fallbackSearch?: string
) {
  const scope = scopeIds?.filter(Boolean) ?? [];
  const useScope = scope.length > 0;
  const fallback = fallbackSearch?.trim() || undefined;

  return useQuery({
    queryKey: [PRODUCTS_KEY, params, "scope", fallback, ...scope],
    queryFn: () => fetchProductsForCategoryScope(scope, params, scope.length > 1, fallback),
    staleTime: 120_000,
    enabled: enabled && params != null && useScope,
    placeholderData: undefined,
  });
}