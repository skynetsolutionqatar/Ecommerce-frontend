"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import StoreProductCard from "@/components/store/StoreProductCard";
import MobileSearchTrigger from "@/components/store/mobile/MobileSearchTrigger";
import MobileTabTitleHeader from "@/components/store/mobile/MobileTabTitleHeader";
import { MobileProductGridCardSkeleton } from "@/components/store/mobile/MobileSkeletons";
import {
  countMobileListingFilters,
  mobileListingFiltersFromParams,
  mobileSortToQuery,
  MobileListingFilters,
  MobileShopFilterSheet,
  MobileShopListingToolbar,
  MobileShopQuickChips,
  MobileShopSortSheet,
  MobileShopViewToggle,
  parseMobileListingSort,
  type MobileListingSort,
} from "@/components/store/mobile/MobileShopListingChrome";
import { useMobileListingFacets } from "@/hooks/useMobileListingFacets";
import { useMobileShopViewMode } from "@/hooks/useMobileShopViewMode";
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import { useCategoryScopeProducts } from "@/hooks/useCategoryScopeProducts";
import { useProducts } from "@/hooks/useProducts";
import {
  childCategories,
  departmentCategories,
  resolveCategoryParam,
  resolveDepartmentId,
} from "@/lib/store/category-utils";
import {
  mobileListingProductQuery,
  resolveMobileListingScopeIds,
  resolveSheetRouteCategoryId,
} from "@/lib/store/mobile-listing-filters";
import { ROUTES, shopUrl } from "@/lib/routes";
import { PRODUCT_STATUS } from "@/lib/Constant";
import type { ApiProduct } from "@/types/product.types";

export default function MobileShopListingTab({
  cartCount,
  onCartOpen,
  onSearchOpen,
  onProductClick,
  onAddToCart,
  onWishlistToggle,
  isWishlisted,
}: {
  cartCount: number;
  onCartOpen: () => void;
  onSearchOpen?: (categoryId?: string) => void;
  onProductClick: (product: ApiProduct) => void;
  onAddToCart: (product: ApiProduct) => void;
  onWishlistToggle: (product: ApiProduct) => void;
  isWishlisted: (id: string) => boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") ?? undefined;
  const search = searchParams.get("search")?.trim() || undefined;

  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const sort = useMemo<MobileListingSort>(() => parseMobileListingSort(searchParams), [searchParams]);
  const [filterDraft, setFilterDraft] = useState<MobileListingFilters>(() =>
    mobileListingFiltersFromParams(searchParams)
  );
  const [activeChip, setActiveChip] = useState<string | undefined>();
  const { viewMode, setViewMode } = useMobileShopViewMode();
  const gridClass = viewMode === "grid" ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-3";

  const { data: categoryData } = useCategories({ ...STORE_CATEGORY_QUERY, limit: 200 });
  const categories = categoryData?.categories ?? [];
  const categoryId = categoryParam ? resolveCategoryParam(categories, categoryParam) : undefined;
  const departmentRoots = useMemo(() => departmentCategories(categories), [categories]);
  const isDepartment = Boolean(categoryId && departmentRoots.some((r) => r._id === categoryId));
  const departmentId = useMemo(
    () => (categoryId ? resolveDepartmentId(categories, departmentRoots, categoryId) ?? (isDepartment ? categoryId : undefined) : undefined),
    [categories, departmentRoots, categoryId, isDepartment]
  );
  const categoryName = useMemo(() => {
    if (!categoryId) return undefined;
    return categories.find((c) => c._id === categoryId)?.name;
  }, [categories, categoryId]);

  const appliedFilters = useMemo(() => mobileListingFiltersFromParams(searchParams), [searchParams]);
  const filterDepartments = useMemo(
    () => departmentRoots.map((c) => ({ id: c._id, name: c.name })),
    [departmentRoots]
  );

  const filterDraftDepartmentId = filterOpen ? filterDraft.categoryId : departmentId ?? (isDepartment ? categoryId : undefined);

  const filterSubcategories = useMemo(() => {
    const parentId = filterDraftDepartmentId;
    if (!parentId) return [];
    return childCategories(categories, parentId).map((c) => ({ id: c._id, name: c.name }));
  }, [categories, filterDraftDepartmentId]);

  const appliedDepartmentId = departmentId ?? (isDepartment ? categoryId : undefined);

  const scopeIds = useMemo(
    () =>
      resolveMobileListingScopeIds(categories, {
        routeCategoryId: categoryId,
        routeIsDepartment: isDepartment,
        categoryFilterIds: appliedFilters.categoryFilterIds,
      }),
    [categories, categoryId, isDepartment, appliedFilters.categoryFilterIds]
  );

  const sortQuery = mobileSortToQuery(sort);

  const query = useMemo(
    () => ({
      status: PRODUCT_STATUS.ACTIVE,
      limit: 40,
      ...sortQuery,
      ...(search ? { search } : {}),
      ...mobileListingProductQuery(appliedFilters),
    }),
    [appliedFilters, search, sortQuery]
  );

  const facetScopeIds = useMemo(
    () =>
      resolveMobileListingScopeIds(categories, {
        routeCategoryId: categoryId,
        routeIsDepartment: isDepartment,
        categoryFilterIds: undefined,
      }),
    [categories, categoryId, isDepartment]
  );

  const facetQuery = useMemo(
    () => ({
      status: PRODUCT_STATUS.ACTIVE,
      limit: 200,
      ...(search ? { search } : {}),
    }),
    [search]
  );

  const useScopedListing = Boolean(scopeIds?.length);
  const scopedProducts = useCategoryScopeProducts(scopeIds, query, useScopedListing);
  const flatProducts = useProducts(query, !useScopedListing);

  const activeQuery = useScopedListing ? scopedProducts : flatProducts;
  const { isLoading, isError, refetch } = activeQuery;
  const products = activeQuery.data?.products ?? [];

  const routeCategoryFor = useCallback(
    (f: MobileListingFilters, fromSheet = false) =>
      resolveSheetRouteCategoryId(categories, {
        fromSheet,
        next: f,
        applied: appliedFilters,
        routeCategoryId: categoryId,
      }),
    [categories, appliedFilters, categoryId]
  );

  // Count for the unapplied sheet selection: the same query "See products" would load.
  const draftCategoryId = routeCategoryFor(filterDraft, true);
  const draftScopeIds = resolveMobileListingScopeIds(categories, {
    routeCategoryId: draftCategoryId,
    routeIsDepartment: departmentRoots.some((r) => r._id === draftCategoryId),
    categoryFilterIds: filterDraft.categoryFilterIds,
  });
  const draftQuery = {
    status: PRODUCT_STATUS.ACTIVE,
    limit: 40,
    ...sortQuery,
    ...(search ? { search } : {}),
    ...mobileListingProductQuery(filterDraft),
  };
  const useDraftScope = Boolean(draftScopeIds?.length);
  const draftScoped = useCategoryScopeProducts(draftScopeIds, draftQuery, filterOpen && useDraftScope);
  const draftFlat = useProducts(draftQuery, filterOpen && !useDraftScope);
  const draftData = (useDraftScope ? draftScoped : draftFlat).data;
  const draftCount = draftData?.pagination?.total ?? draftData?.products.length;

  const facets = useMobileListingFacets({
    enabled: filterOpen,
    categories,
    departmentIds: departmentRoots.map((c) => c._id),
    subcategoryIds: filterSubcategories.map((c) => c.id),
    scopeIds: facetScopeIds,
    facetQuery,
    fallbackProducts: products,
  });
  // Category counts cover the whole catalog, so a ticked category does not hide the others.
  const catalogFacets = useMobileListingFacets({
    enabled: filterOpen,
    categories,
    departmentIds: departmentRoots.map((c) => c._id),
    subcategoryIds: filterSubcategories.map((c) => c.id),
    scopeIds: undefined,
    facetQuery,
    fallbackProducts: products,
  });

  const activeFilterCount = useMemo(
    () =>
      countMobileListingFilters(
        { ...appliedFilters, categoryId: appliedDepartmentId },
        { routeDepartmentId: appliedDepartmentId }
      ),
    [appliedFilters, appliedDepartmentId]
  );

  const quickChips = useMemo(() => {
    const chips: { key: string; label: string }[] = [];
    if (appliedFilters.sale) chips.push({ key: "sale", label: "On sale" });
    if (appliedFilters.maxPrice === 300) chips.push({ key: "max300", label: "Under QAR 300" });
    for (const id of appliedFilters.categoryFilterIds ?? []) {
      const name = categories.find((c) => c._id === id)?.name;
      if (name) chips.push({ key: `cat:${id}`, label: name });
    }
    return chips;
  }, [appliedFilters.maxPrice, appliedFilters.sale, appliedFilters.categoryFilterIds, categories]);

  const buildListingUrl = useCallback(
    (s: MobileListingSort, f: MobileListingFilters, fromSheet = false) =>
      shopUrl({
        categoryId: routeCategoryFor(f, fromSheet),
        listing: true,
        search,
        sort: s,
        brand: f.brand,
        categoryFilterIds: f.categoryFilterIds,
        hasDiscount: f.sale || undefined,
        isNew: f.isNew || undefined,
        isBestSeller: f.bestseller || undefined,
        maxPrice: f.maxPrice,
      }),
    [routeCategoryFor, search]
  );

  const onSortChange = (next: MobileListingSort) => {
    router.replace(buildListingUrl(next, appliedFilters), { scroll: false });
  };

  const openFilters = () => {
    setFilterDraft({
      ...appliedFilters,
      // Show the category that limits the page as ticked, so it can be unticked.
      categoryFilterIds: appliedFilters.categoryFilterIds ?? (categoryId ? [categoryId] : undefined),
      categoryId:
        appliedDepartmentId ??
        appliedFilters.categoryFilterIds?.find((id) => departmentRoots.some((r) => r._id === id)),
    });
    setFilterOpen(true);
  };

  const onApplyFilters = () => {
    setFilterOpen(false);
    router.replace(buildListingUrl(sort, filterDraft, true), { scroll: false });
  };

  const onClearFilters = () => {
    const cleared: MobileListingFilters = {
      sale: false,
      isNew: false,
      bestseller: false,
      categoryId: undefined,
      categoryFilterIds: undefined,
    };
    setFilterDraft(cleared);
    router.replace(buildListingUrl(sort, cleared, true), { scroll: false });
  };

  const onQuickChip = (key: string | undefined) => {
    setActiveChip(key);
    if (!key) return;
    const next = { ...appliedFilters };
    if (key === "sale") next.sale = !appliedFilters.sale;
    else if (key === "max300") next.maxPrice = appliedFilters.maxPrice === 300 ? undefined : 300;
    else if (key.startsWith("cat:")) {
      const id = key.slice(4);
      const rest = (next.categoryFilterIds ?? []).filter((entry) => entry !== id);
      next.categoryFilterIds = rest.length ? rest : undefined;
    }
    router.replace(buildListingUrl(sort, next), { scroll: false });
  };

  const title = categoryName ?? (search ? `“${search}”` : "Products");
  const searchPlaceholder = search
    ? search
    : categoryName
      ? `Search in ${categoryName}`
      : "Search labels, printers, POS…";

  const openProduct = (product: ApiProduct) => {
    if (product.slug) {
      router.push(ROUTES.product(product.slug));
      return;
    }
    onProductClick(product);
  };

  return (
    <div className="mobile-shop-listing mobile-canvas-bg flex h-full min-h-0 flex-1 flex-col overflow-hidden md:hidden">
      <MobileTabTitleHeader
        title={title}
        cartCount={cartCount}
        onCartOpen={onCartOpen}
        search={
          <MobileSearchTrigger
            compact
            label={searchPlaceholder}
            onClick={() => onSearchOpen?.(categoryId)}
            ariaLabel={categoryName ? `Search in ${categoryName}` : "Search products"}
          />
        }
      />

      <MobileShopListingToolbar
        onSortOpen={() => setSortOpen(true)}
        onFilterOpen={openFilters}
        activeFilterCount={activeFilterCount}
        viewToggle={<MobileShopViewToggle value={viewMode} onChange={setViewMode} />}
      />
      <MobileShopQuickChips chips={quickChips} activeKey={activeChip} onSelect={onQuickChip} />

      <div
        className="mobile-scroll-pane mobile-scroll-pane--tab-inset min-h-0 flex-1 overflow-y-auto px-4 pt-2"
      >
        {isLoading ? (
          <div className={gridClass}>
            <MobileProductGridCardSkeleton count={4} />
          </div>
        ) : isError ? (
          <div className="py-12 text-center">
            <button type="button" onClick={() => void refetch()} className="text-sm font-bold text-[#0a255d]">
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-600">No products match these filters.</p>
        ) : (
          <div className={gridClass}>
            {products.map((product, index) => (
              <StoreProductCard
                key={product._id}
                product={product}
                index={index}
                variant={viewMode}
                onClick={openProduct}
                onAddToCart={onAddToCart}
                onWishlistToggle={onWishlistToggle}
                isWishlisted={isWishlisted(product._id)}
              />
            ))}
          </div>
        )}
      </div>

      <MobileShopSortSheet
        open={sortOpen}
        value={sort}
        onClose={() => setSortOpen(false)}
        onChange={onSortChange}
      />
      <MobileShopFilterSheet
        open={filterOpen}
        resultCount={draftCount}
        brands={[]}
        departments={filterDepartments}
        subcategories={filterSubcategories}
        facets={{
          ...facets,
          categoryAll: catalogFacets.categoryAll,
          departments: catalogFacets.departments,
          subcategories: catalogFacets.subcategories,
          anyPrice: facets.categoryAll,
        }}
        draft={filterOpen ? filterDraft : { ...appliedFilters, categoryId: appliedDepartmentId }}
        onDraft={setFilterDraft}
        onClose={() => setFilterOpen(false)}
        onApply={onApplyFilters}
        onClear={onClearFilters}
      />
    </div>
  );
}