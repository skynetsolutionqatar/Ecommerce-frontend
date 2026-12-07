"use client";

import { useMemo } from "react";
import { useMobileListingFacetProducts } from "@/hooks/useMobileListingFacetProducts";
import {
  buildDepartmentScopeMap,
  buildMobileListingFacetCounts,
  type MobileListingFacetCounts,
} from "@/lib/store/mobile-listing-filter-facets";
import type { ApiCategory } from "@/types/category.types";
import type { ApiProduct, ProductQueryParams } from "@/types/product.types";

export function useMobileListingFacets({
  enabled,
  categories,
  departmentIds,
  subcategoryIds,
  scopeIds,
  facetQuery,
  fallbackProducts,
}: {
  enabled: boolean;
  categories: ApiCategory[];
  departmentIds: string[];
  subcategoryIds: string[];
  scopeIds: string[] | undefined;
  facetQuery: ProductQueryParams;
  fallbackProducts: ApiProduct[];
}): MobileListingFacetCounts {
  const departmentScope = useMemo(
    () => buildDepartmentScopeMap(categories, departmentIds),
    [categories, departmentIds]
  );

  const facetQueryResult = useMobileListingFacetProducts(scopeIds, facetQuery, enabled);

  return useMemo(() => {
    const products = facetQueryResult.data?.products?.length
      ? facetQueryResult.data.products
      : fallbackProducts;
    return buildMobileListingFacetCounts(products, {
      departmentScope,
      subcategoryIds,
      categories,
    });
  }, [
    categories,
    departmentScope,
    facetQueryResult.data?.products,
    fallbackProducts,
    subcategoryIds,
  ]);
}