"use client";

import { useCategoryScopeProducts } from "@/hooks/useCategoryScopeProducts";
import { useProducts } from "@/hooks/useProducts";
import type { ProductQueryParams } from "@/types/product.types";

/** Product slice for mobile filter facet counts (opens with filter sheet). */
export function useMobileListingFacetProducts(
  scopeIds: string[] | undefined,
  params: ProductQueryParams,
  enabled: boolean
) {
  const scope = scopeIds?.filter(Boolean) ?? [];
  const useScope = scope.length > 0;
  const scoped = useCategoryScopeProducts(scope, params, enabled && useScope);
  const flat = useProducts(params, enabled && !useScope);
  return useScope ? scoped : flat;
}