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
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import {
  childCategories,
  departmentCategories,
  resolveCategoryParam,
  resolveDepartmentId,
} from "@/lib/store/category-utils";
import { resolveMobileListingScopeIds } from "@/lib/store/mobile-listing-filters";
import { useCategoryScopeProducts } from "@/hooks/useCategoryScopeProducts";
import { useProducts } from "@/hooks/useProducts";
import { useMobileListingFacets } from "@/hooks/useMobileListingFacets";
import { useMobileShopViewMode } from "@/hooks/useMobileShopViewMode";
import { apiProductDiscountPercent } from "@/lib/store/api-product-display";
import { ROUTES, shopUrl } from "@/lib/routes";
import { PRODUCT_STATUS } from "@/lib/Constant";
import type { ApiProduct } from "@/types/product.types";

function parseDealsSort(params: URLSearchParams): MobileListingSort | "discount" {
  if (params.get("sort") === "discount") return "discount";
  return parseMobileListingSort(params);
}

function dealsSortToApi(sort: MobileListingSort | "discount") {
  if (sort === "discount") {
    return { sortBy: "createdAt" as const, sortOrder: "desc" as const };
  }
  return mobileSortToQuery(sort);
}

function sortDealsClient(products: readonly ApiProduct[], sort: MobileListingSort | "discount"): ApiProduct[] {
  const list = [...products];
  if (sort === "discount") {
    return list.sort((a, b) => apiProductDiscountPercent(b) - apiProductDiscountPercent(a));
  }
  return list;
}

export default function MobileDealsTab({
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
  onSearchOpen?: () => void;
  onProductClick: (product: ApiProduct) => void;
  onAddToCart: (product: ApiProduct) => void;
  onWishlistToggle: (product: ApiProduct) => void;
  isWishlisted: (id: string) => boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const sort = useMemo<MobileListingSort | "discount">(() => parseDealsSort(searchParams), [searchParams]);
  const [filterDraft, setFilterDraft] = useState<MobileListingFilters>(() =>
    mobileListingFiltersFromParams(searchParams)
  );
  const [activeChip, setActiveChip] = useState<string | undefined>();
  const { viewMode, setViewMode } = useMobileShopViewMode();
  const gridClass = viewMode === "grid" ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-3";

  const { data: categoryData } = useCategories({ ...STORE_CATEGORY_QUERY, limit: 200 });
  const categories = categoryData?.categories ?? [];
  const departmentRoots = useMemo(() => departmentCategories(categories), [categories]);
  const categoryParam = searchParams.get("category") ?? undefined;
  const categoryId = categoryParam ? resolveCategoryParam(categories, categoryParam) : undefined;
  const isDepartment = Boolean(categoryId && departmentRoots.some((r) => r._id === categoryId));
  const departmentId = useMemo(
    () =>
      categoryId
        ? resolveDepartmentId(categories, departmentRoots, categoryId) ?? (isDepartment ? categoryId : undefined)
        : undefined,
    [categories, departmentRoots, categoryId, isDepartment]
  );
  const appliedDepartmentId = departmentId ?? (isDepartment ? categoryId : undefined);

  const filterDepartments = useMemo(
    () => departmentRoots.map((c) => ({ id: c._id, name: c.name })),
    [departmentRoots]
  );
  const filterDraftDepartmentId = filterOpen ? filterDraft.categoryId : appliedDepartmentId;
  const filterSubcategories = useMemo(() => {
    const parentId = filterDraftDepartmentId;
    if (!parentId) return [];
    return childCategories(categories, parentId).map((c) => ({ id: c._id, name: c.name }));
  }, [categories, filterDraftDepartmentId]);

  const appliedFilters = useMemo(() => mobileListingFiltersFromParams(searchParams), [searchParams]);

  const search = searchParams.get("search")?.trim() || undefined;

  const scopeIds = useMemo(
    () =>
      resolveMobileListingScopeIds(categories, {
        routeCategoryId: categoryId,
        routeIsDepartment: isDepartment,
        categoryFilterIds: appliedFilters.categoryFilterIds,
      }),
    [categories, categoryId, isDepartment, appliedFilters.categoryFilterIds]
  );

  const sortQuery = dealsSortToApi(sort);
  const query = useMemo(
    () => ({
      status: PRODUCT_STATUS.ACTIVE,
      hasDiscount: true,
      limit: 60,
      ...sortQuery,
      ...(search ? { search } : {}),
      ...(appliedFilters.brand ? { brand: appliedFilters.brand } : {}),
      ...(appliedFilters.isNew ? { isNew: true } : {}),
      ...(appliedFilters.bestseller ? { isBestSeller: true } : {}),
      ...(appliedFilters.maxPrice != null ? { maxPrice: appliedFilters.maxPrice } : {}),
    }),
    [appliedFilters, search, sortQuery]
  );

  const useScopedListing = Boolean(scopeIds?.length);
  const scopedProducts = useCategoryScopeProducts(scopeIds, query, useScopedListing);
  const flatProducts = useProducts(query, !useScopedListing);
  const activeQuery = useScopedListing ? scopedProducts : flatProducts;
  const { isLoading, isError, refetch } = activeQuery;
  const products = useMemo(
    () => sortDealsClient(activeQuery.data?.products ?? [], sort),
    [activeQuery.data?.products, sort]
  );
  const resultCount = activeQuery.data?.pagination?.total ?? products.length;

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
      hasDiscount: true,
      limit: 200,
      ...(search ? { search } : {}),
    }),
    [search]
  );

  const facets = useMobileListingFacets({
    enabled: filterOpen,
    categories,
    departmentIds: departmentRoots.map((c) => c._id),
    subcategoryIds: filterSubcategories.map((c) => c.id),
    scopeIds: facetScopeIds,
    facetQuery,
    fallbackProducts: products,
  });

  const activeFilterCount = useMemo(
    () =>
      countMobileListingFilters(
        { ...appliedFilters, categoryId: appliedDepartmentId },
        { routeDepartmentId: appliedDepartmentId, implicitSale: true }
      ),
    [appliedFilters, appliedDepartmentId]
  );

  const quickChips = useMemo(() => {
    const chips: { key: string; label: string }[] = [{ key: "discount", label: "Biggest discount" }];
    if (appliedFilters.maxPrice === 300) chips.push({ key: "max300", label: "Under QAR 300" });
    for (const id of appliedFilters.categoryFilterIds ?? []) {
      const name = categories.find((c) => c._id === id)?.name;
      if (name) chips.push({ key: `cat:${id}`, label: name });
    }
    return chips;
  }, [appliedFilters.maxPrice, appliedFilters.categoryFilterIds, categories]);

  const buildDealsUrl = useCallback(
    (s: MobileListingSort | "discount", f: MobileListingFilters) =>
      shopUrl({
        deals: true,
        listing: true,
        search,
        sort: s === "discount" ? "discount" : s,
        categoryId: f.categoryId ?? appliedDepartmentId,
        categoryFilterIds: f.categoryFilterIds,
        brand: f.brand,
        isNew: f.isNew || undefined,
        isBestSeller: f.bestseller || undefined,
        maxPrice: f.maxPrice,
      }),
    [appliedDepartmentId, search]
  );

  const onSortChange = (next: MobileListingSort) => {
    router.replace(buildDealsUrl(next, appliedFilters), { scroll: false });
  };

  const openFilters = () => {
    setFilterDraft({
      ...mobileListingFiltersFromParams(searchParams),
      categoryId: appliedDepartmentId,
    });
    setFilterOpen(true);
  };

  const onApplyFilters = () => {
    setFilterOpen(false);
    router.replace(buildDealsUrl(sort, filterDraft), { scroll: false });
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
    router.replace(buildDealsUrl(sort, cleared), { scroll: false });
  };

  const onQuickChip = (key: string | undefined) => {
    setActiveChip(key);
    if (!key) return;
    const next = { ...appliedFilters };
    if (key === "discount") {
      router.replace(buildDealsUrl("discount", next), { scroll: false });
      return;
    }
    if (key === "max300") next.maxPrice = appliedFilters.maxPrice === 300 ? undefined : 300;
    else if (key.startsWith("cat:")) {
      const id = key.slice(4);
      const rest = (next.categoryFilterIds ?? []).filter((entry) => entry !== id);
      next.categoryFilterIds = rest.length ? rest : undefined;
    }
    router.replace(buildDealsUrl(sort, next), { scroll: false });
  };

  const handleOpen = useCallback(
    (product: ApiProduct) => {
      if (product.slug) {
        router.push(ROUTES.product(product.slug));
        return;
      }
      onProductClick(product);
    },
    [onProductClick, router]
  );

  const sheetSort: MobileListingSort = sort === "discount" ? "relevance" : sort;

  return (
    <div className="mobile-deals-tab mobile-shop-listing mobile-canvas-bg flex h-full min-h-0 flex-1 flex-col overflow-hidden md:hidden">
      <MobileTabTitleHeader
        title="Deals"
        cartCount={cartCount}
        onCartOpen={onCartOpen}
        search={
          <MobileSearchTrigger
            compact
            label="Search deals"
            onClick={() => onSearchOpen?.()}
            ariaLabel="Search deals and products"
          />
        }
      >
        {resultCount > 0 ? (
          <p className="mobile-chrome-muted text-[13px]">
            {resultCount} {resultCount === 1 ? "offer" : "offers"} · prices include VAT
          </p>
        ) : null}
      </MobileTabTitleHeader>

      <MobileShopListingToolbar
        onSortOpen={() => setSortOpen(true)}
        onFilterOpen={openFilters}
        activeFilterCount={activeFilterCount}
        viewToggle={<MobileShopViewToggle value={viewMode} onChange={setViewMode} />}
      />
      <MobileShopQuickChips
        chips={quickChips}
        activeKey={activeChip ?? (sort === "discount" ? "discount" : undefined)}
        onSelect={onQuickChip}
      />

      <div className="mobile-scroll-pane mobile-scroll-pane--tab-inset min-h-0 flex-1 overflow-y-auto px-3 pt-2">
        {isLoading ? (
          <div className={gridClass}>
            <MobileProductGridCardSkeleton count={6} />
          </div>
        ) : isError ? (
          <div className="py-12 text-center">
            <p className="mobile-home-section-title text-sm font-semibold">Could not load deals</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 text-sm font-bold text-[#0a255d]"
            >
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center">
            <p className="mobile-home-section-title text-base font-extrabold">No deals right now</p>
            <button
              type="button"
              onClick={() => router.push(ROUTES.shop)}
              className="mt-4 rounded-lg bg-[#0a255d] px-6 py-2.5 text-sm font-bold text-white"
            >
              Browse categories
            </button>
          </div>
        ) : (
          <div className={gridClass}>
            {products.map((product, index) => (
              <StoreProductCard
                key={product._id}
                product={product}
                index={index}
                variant={viewMode}
                onClick={handleOpen}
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
        value={sheetSort}
        onClose={() => setSortOpen(false)}
        onChange={onSortChange}
      />
      <MobileShopFilterSheet
        open={filterOpen}
        resultCount={resultCount}
        brands={[]}
        departments={filterDepartments}
        subcategories={filterSubcategories}
        facets={facets}
        draft={filterOpen ? filterDraft : { ...appliedFilters, categoryId: appliedDepartmentId }}
        onDraft={setFilterDraft}
        onClose={() => setFilterOpen(false)}
        onApply={onApplyFilters}
        onClear={onClearFilters}
      />
    </div>
  );
}