"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchProductsForCategoryScope } from "@/lib/api/product.api";
import { PRODUCTS_KEY } from "@/hooks/useProducts";
import { STALE_CATALOG_MS } from "@/lib/react-query/policy";
import type { ProductQueryParams } from "@/types/product.types";

export function useCategoryScopeProducts(
  scopeIds: string[] | undefined,
  params: ProductQueryParams | undefined,
  enabled: boolean
) {
  const scope = scopeIds?.filter(Boolean) ?? [];
  const useScope = scope.length > 0;

  return useQuery({
    queryKey: [PRODUCTS_KEY, params, "scope", ...scope],
    queryFn: () => fetchProductsForCategoryScope(scope, params, true),
    staleTime: STALE_CATALOG_MS,
    enabled: enabled && params != null && useScope,
    placeholderData: undefined,
  });
}