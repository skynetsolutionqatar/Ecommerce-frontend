import {
  departmentProductScopeIds,
  listingCategoryScopeIds,
  pruneAncestorCategoryFilterIds,
} from "@/lib/store/category-utils";
import type { ApiCategory } from "@/types/category.types";

export const CATEGORY_FILTER_QUERY_KEY = "catfilter";

/** Selected category nodes (departments and/or subcategories) from the filter sheet. */
export function parseCategoryFilterIds(params: URLSearchParams): string[] {
  const merged = params.get(CATEGORY_FILTER_QUERY_KEY);
  if (merged) {
    return [...new Set(merged.split(",").map((s) => s.trim()).filter(Boolean))];
  }
  const legacy = params.get("subcategory")?.trim();
  if (legacy) return [legacy];
  return [];
}

export function categoryFilterIdsToQuery(ids: string[] | undefined): string | undefined {
  const unique = [...new Set((ids ?? []).filter(Boolean))];
  if (!unique.length) return undefined;
  return unique.join(",");
}

export function resolveMobileListingScopeIds(
  categories: ApiCategory[],
  opts: {
    routeCategoryId?: string;
    routeIsDepartment?: boolean;
    categoryFilterIds?: string[];
  }
): string[] | undefined {
  const filterIds = [...new Set((opts.categoryFilterIds ?? []).filter(Boolean))];
  if (filterIds.length > 0) {
    if (!categories.length) return filterIds;
    const pruned = pruneAncestorCategoryFilterIds(categories, filterIds);
    return [
      ...new Set(pruned.flatMap((id) => listingCategoryScopeIds(categories, id))),
    ];
  }

  const routeId = opts.routeCategoryId;
  if (!routeId) return undefined;
  if (!categories.length) return [routeId];
  if (opts.routeIsDepartment) return departmentProductScopeIds(categories, routeId);
  return listingCategoryScopeIds(categories, routeId);
}

export function toggleCategoryFilterId<T extends { categoryFilterIds?: string[]; categoryId?: string }>(
  draft: T,
  id: string,
  checked: boolean,
  options?: { setFilterDepartmentId?: boolean }
): T {
  const set = new Set(draft.categoryFilterIds ?? []);
  if (checked) set.add(id);
  else set.delete(id);
  const categoryFilterIds = [...set];
  return {
    ...draft,
    categoryFilterIds: categoryFilterIds.length ? categoryFilterIds : undefined,
    categoryId: options?.setFilterDepartmentId && checked ? id : draft.categoryId,
  };
}