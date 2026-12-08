import { listingCategoryScopeIds } from "@/lib/store/category-utils";
import type { ApiCategory } from "@/types/category.types";
import type { ApiProduct } from "@/types/product.types";

export type MobileListingFacetCounts = {
  categoryAll: number;
  departments: Record<string, number>;
  subcategories: Record<string, number>;
  brands: Record<string, number>;
  offers: { sale: number; isNew: number; bestseller: number };
  priceUnder300: number;
  /** "Any price" row, when it differs from `categoryAll`. */
  anyPrice?: number;
};

function productCategoryId(product: ApiProduct): string | undefined {
  const c = product.categoryId;
  if (!c) return undefined;
  return typeof c === "object" && c && "_id" in c ? c._id : String(c);
}

function inScope(catId: string, scope: Set<string>): boolean {
  return scope.has(catId);
}

/** Dept id → category ids that count toward that department (parity with ecommerce-mobile-app). */
export function buildDepartmentScopeMap(
  categories: ApiCategory[],
  departmentIds: string[]
): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  if (!categories.length) return map;
  for (const deptId of departmentIds) {
    map.set(deptId, new Set(listingCategoryScopeIds(categories, deptId)));
  }
  return map;
}

/** Client-side facet counts from PLP product slice (no API facets). */
export function buildMobileListingFacetCounts(
  products: ApiProduct[],
  opts: {
    departmentScope: Map<string, Set<string>>;
    subcategoryIds: string[];
    categories: ApiCategory[];
  }
): MobileListingFacetCounts {
  const departments: Record<string, number> = {};
  const subcategories: Record<string, number> = {};
  const brands: Record<string, number> = {};
  const offers = { sale: 0, isNew: 0, bestseller: 0 };
  let priceUnder300 = 0;

  for (const deptId of opts.departmentScope.keys()) departments[deptId] = 0;
  for (const subId of opts.subcategoryIds) subcategories[subId] = 0;

  const subScopes = new Map<string, Set<string>>();
  for (const subId of opts.subcategoryIds) {
    subScopes.set(
      subId,
      new Set(
        opts.categories.length ? listingCategoryScopeIds(opts.categories, subId) : [subId]
      )
    );
  }

  for (const product of products) {
    const brand = product.brand?.trim();
    if (brand) brands[brand] = (brands[brand] ?? 0) + 1;

    if (product.price <= 300) priceUnder300 += 1;

    if (product.compareAtPrice != null && product.compareAtPrice > product.price) {
      offers.sale += 1;
    }
    if (product.isNew) offers.isNew += 1;
    if (product.isBestSeller) offers.bestseller += 1;

    const catId = productCategoryId(product);
    if (!catId) continue;

    for (const [deptId, scope] of opts.departmentScope) {
      if (inScope(catId, scope)) departments[deptId] = (departments[deptId] ?? 0) + 1;
    }
    for (const [subId, scope] of subScopes) {
      if (inScope(catId, scope)) subcategories[subId] = (subcategories[subId] ?? 0) + 1;
    }
  }

  return {
    categoryAll: products.length,
    departments,
    subcategories,
    brands,
    offers,
    priceUnder300,
  };
}

export function formatFacetCount(n: number | undefined): string | undefined {
  if (n == null || n <= 0) return undefined;
  return n.toLocaleString();
}

export function flipkartSeeProductsLabel(resultCount?: number): string {
  if (resultCount == null) return "Apply";
  if (resultCount >= 50_000) return "See 50000+ products";
  if (resultCount >= 10_000) {
    const bucket = Math.floor(resultCount / 10_000) * 10_000;
    return `See ${bucket.toLocaleString()}+ products`;
  }
  const noun = resultCount === 1 ? "product" : "products";
  return `See ${resultCount.toLocaleString()} ${noun}`;
}