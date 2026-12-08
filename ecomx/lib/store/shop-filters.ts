import type { FilterState } from "@/lib/types";
import type { ProductQueryParams } from "@/types/product.types";

export const FALLBACK_PRICE_MAX = 10000;

/** Brand filter UI in shop (desktop sidebar, tablet drawer, mobile sheets). */
export const SHOW_SHOP_BRAND_FILTERS = false;

export function createDefaultFilters(priceMax = FALLBACK_PRICE_MAX): FilterState {
  return {
    categories: [],
    priceRange: [0, priceMax],
    minRating: null,
    brands: [],
    inStock: false,
    hasDiscount: false,
  };
}

export function toggleFilterIdList(list: string[], id: string): string[] {
  const next = new Set(list);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return [...next];
}

export function countActiveFilters(filters: FilterState, priceMax: number): number {
  let count = 0;
  count += filters.categories.length;
  count += filters.brands.length;
  if (filters.inStock) count++;
  if (filters.hasDiscount) count++;
  if (filters.minRating != null) count++;
  if (filters.priceRange[0] > 0 || filters.priceRange[1] < priceMax) count++;
  return count;
}

export function filtersToProductQuery(
  filters: FilterState,
  priceMax: number
): Pick<
  ProductQueryParams,
  "categoryId" | "brand" | "minPrice" | "maxPrice" | "minRating" | "inStock" | "hasDiscount"
> {
  const query: Pick<
    ProductQueryParams,
    "categoryId" | "brand" | "minPrice" | "maxPrice" | "minRating" | "inStock" | "hasDiscount"
  > = {};

  if (filters.categories[0]) query.categoryId = filters.categories[0];
  if (filters.brands[0]) query.brand = filters.brands[0];
  if (filters.inStock) query.inStock = true;
  if (filters.hasDiscount) query.hasDiscount = true;
  if (filters.minRating != null) query.minRating = filters.minRating;
  if (filters.priceRange[0] > 0) query.minPrice = filters.priceRange[0];
  if (filters.priceRange[1] < priceMax) query.maxPrice = filters.priceRange[1];

  return query;
}

/** Catalog filters without category (used with category scope product fetch). */
export function filtersToProductQuerySansCategory(
  filters: FilterState,
  priceMax: number
): Omit<ReturnType<typeof filtersToProductQuery>, "categoryId"> {
  const { categoryId: _omit, ...rest } = filtersToProductQuery(filters, priceMax);
  return rest;
}
