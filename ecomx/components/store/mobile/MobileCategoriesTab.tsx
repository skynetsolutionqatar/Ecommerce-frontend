"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import MobileCategoryStrip from "@/components/store/mobile/MobileCategoryStrip";
import MobileTabTitleHeader from "@/components/store/mobile/MobileTabTitleHeader";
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
import StoreProductCard from "@/components/store/StoreProductCard";
import { MobileProductGridCardSkeleton } from "@/components/store/mobile/MobileSkeletons";
import { useMobileListingFacets } from "@/hooks/useMobileListingFacets";
import { useMobileShopViewMode } from "@/hooks/useMobileShopViewMode";
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import { useCategoryScopeProducts } from "@/hooks/useCategoryScopeProducts";
import { useProducts } from "@/hooks/useProducts";
import { useShopFilterMeta } from "@/hooks/useShopFilterMeta";
import { topBrands } from "@/lib/store/category-insights";
import {
  childCategories,
  categoryParentId,
  departmentCategories,
  resolveCategoryId,
  resolveDepartmentId,
} from "@/lib/store/category-utils";
import { resolveMobileListingScopeIds } from "@/lib/store/mobile-listing-filters";
import { ROUTES, shopUrl } from "@/lib/routes";
import { PRODUCT_STATUS } from "@/lib/Constant";
import type { ApiProduct } from "@/types/product.types";

const PANE_LIMIT = 120;
const CATEGORY_TAB_QUERY = { ...STORE_CATEGORY_QUERY, limit: 200 };

export default function MobileCategoriesTab({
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
  onSearchOpen?: (departmentCategoryId?: string) => void;
  onProductClick?: (product: ApiProduct) => void;
  onAddToCart?: (product: ApiProduct) => void;
  onWishlistToggle?: (product: ApiProduct) => void;
  isWishlisted?: (id: string) => boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("category")?.trim() || undefined;
  const paneRef = useRef<HTMLDivElement>(null);

  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const sort = useMemo<MobileListingSort>(() => parseMobileListingSort(searchParams), [searchParams]);
  const [filterDraft, setFilterDraft] = useState<MobileListingFilters>(() =>
    mobileListingFiltersFromParams(searchParams)
  );
  const [activeChip, setActiveChip] = useState<string | undefined>();
  const { viewMode, setViewMode } = useMobileShopViewMode();
  const gridClass = viewMode === "grid" ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-3";

  const { data: categoryData, isLoading: categoriesLoading, isError: categoriesError, refetch: refetchCategories } =
    useCategories(CATEGORY_TAB_QUERY);
  const categories = categoryData?.categories ?? [];
  const roots = useMemo(() => departmentCategories(categories), [categories]);

  const selectedDepartmentId = useMemo(() => {
    if (!roots.length) return undefined;
    if (!requested) return undefined;
    const fromRoute = resolveCategoryId(categories, requested);
    if (!fromRoute) return undefined;
    if (roots.some((c) => c._id === fromRoute)) return fromRoute;
    return resolveDepartmentId(categories, roots, fromRoute);
  }, [requested, categories, roots]);

  const selected = useMemo(() => {
    if (!selectedDepartmentId) return undefined;
    return (
      categories.find((c) => c._id === selectedDepartmentId) ??
      roots.find((c) => c._id === selectedDepartmentId)
    );
  }, [categories, roots, selectedDepartmentId]);

  const appliedFilters = useMemo(() => mobileListingFiltersFromParams(searchParams), [searchParams]);
  const { brands: catalogBrands } = useShopFilterMeta();

  const filterDepartments = useMemo(() => roots.map((c) => ({ id: c._id, name: c.name })), [roots]);
  const filterDraftDepartmentId = filterOpen ? filterDraft.categoryId : selectedDepartmentId;
  const filterSubcategories = useMemo(() => {
    const parentId = filterDraftDepartmentId;
    if (!parentId) return [];
    return childCategories(categories, parentId).map((c) => ({ id: c._id, name: c.name }));
  }, [categories, filterDraftDepartmentId]);

  const scopeIds = useMemo(
    () =>
      resolveMobileListingScopeIds(categories, {
        routeCategoryId: selectedDepartmentId,
        routeIsDepartment: Boolean(selectedDepartmentId),
        categoryFilterIds: appliedFilters.categoryFilterIds,
      }),
    [categories, selectedDepartmentId, appliedFilters.categoryFilterIds]
  );

  const sortQuery = mobileSortToQuery(sort);
  const searchQ = searchParams.get("search")?.trim() || undefined;
  const productQuery = useMemo(
    () => ({
      status: PRODUCT_STATUS.ACTIVE,
      limit: PANE_LIMIT,
      ...sortQuery,
      ...(searchQ ? { search: searchQ } : {}),
      ...(appliedFilters.brand ? { brand: appliedFilters.brand } : {}),
      ...(appliedFilters.sale ? { hasDiscount: true } : {}),
      ...(appliedFilters.isNew ? { isNew: true } : {}),
      ...(appliedFilters.bestseller ? { isBestSeller: true } : {}),
      ...(appliedFilters.maxPrice != null ? { maxPrice: appliedFilters.maxPrice } : {}),
    }),
    [appliedFilters, searchQ, sortQuery]
  );

  const scopedProductsQuery = useCategoryScopeProducts(
    scopeIds,
    productQuery,
    Boolean(scopeIds?.length)
  );
  const allProductsQuery = useProducts(
    productQuery,
    !scopeIds && !categoriesLoading && categories.length > 0
  );
  const productsQuery = scopeIds ? scopedProductsQuery : allProductsQuery;

  const products = productsQuery.data?.products ?? [];
  const resultCount = productsQuery.data?.pagination?.total ?? products.length;
  const productsLoading =
    categoriesLoading ||
    (scopeIds
      ? !scopeIds.length || productsQuery.isLoading
      : categories.length === 0 || productsQuery.isLoading);

  const brands = useMemo(() => {
    const fromProducts = topBrands(products);
    if (fromProducts.length) return fromProducts;
    return catalogBrands.slice(0, 16);
  }, [catalogBrands, products]);

  const facetScopeIds = useMemo(
    () =>
      resolveMobileListingScopeIds(categories, {
        routeCategoryId: selectedDepartmentId,
        routeIsDepartment: Boolean(selectedDepartmentId),
        categoryFilterIds: undefined,
      }),
    [categories, selectedDepartmentId]
  );

  const facetQuery = useMemo(
    () => ({
      status: PRODUCT_STATUS.ACTIVE,
      limit: 200,
      ...(searchQ ? { search: searchQ } : {}),
    }),
    [searchQ]
  );

  const facets = useMobileListingFacets({
    enabled: filterOpen,
    categories,
    departmentIds: roots.map((c) => c._id),
    subcategoryIds: filterSubcategories.map((c) => c.id),
    scopeIds: facetScopeIds,
    facetQuery,
    fallbackProducts: products,
  });

  const activeFilterCount = useMemo(
    () =>
      countMobileListingFilters(
        { ...appliedFilters, categoryId: selectedDepartmentId },
        { routeDepartmentId: selectedDepartmentId }
      ),
    [appliedFilters, selectedDepartmentId]
  );

  const quickChips = useMemo(() => {
    const chips: { key: string; label: string }[] = [];
    if (appliedFilters.sale) chips.push({ key: "sale", label: "On sale" });
    if (appliedFilters.maxPrice === 300) chips.push({ key: "max300", label: "Under QAR 300" });
    for (const id of appliedFilters.categoryFilterIds ?? []) {
      const name = categories.find((c) => c._id === id)?.name;
      if (name) chips.push({ key: `cat:${id}`, label: name });
    }
    brands.slice(0, 4).forEach((b) => chips.push({ key: `brand:${b}`, label: b }));
    return chips;
  }, [appliedFilters.maxPrice, appliedFilters.sale, appliedFilters.categoryFilterIds, brands, categories]);

  const buildCategoryUrl = useCallback(
    (s: MobileListingSort, f: MobileListingFilters, search?: string) =>
      shopUrl({
        categoryId: f.categoryId ?? selectedDepartmentId,
        search,
        sort: s,
        brand: f.brand,
        categoryFilterIds: f.categoryFilterIds,
        hasDiscount: f.sale || undefined,
        isNew: f.isNew || undefined,
        isBestSeller: f.bestseller || undefined,
        maxPrice: f.maxPrice,
      }),
    [selectedDepartmentId]
  );

  const selectDepartment = useCallback(
    (departmentId?: string) => {
      router.replace(
        shopUrl({
          categoryId: departmentId,
          sort,
        }),
        { scroll: false }
      );
    },
    [router, sort]
  );

  useEffect(() => {
    if (!categories.length || !requested) return;
    const fromRoute = resolveCategoryId(categories, requested);
    if (!fromRoute) return;
    const isDepartment = roots.some((c) => c._id === fromRoute);
    const isUnderDepartment = Boolean(resolveDepartmentId(categories, roots, fromRoute));
    if (!isDepartment && !isUnderDepartment) {
      router.replace(shopUrl({ categoryId: fromRoute, listing: true }), { scroll: false });
    }
  }, [requested, categories, roots, router]);

  useEffect(() => {
    if (paneRef.current) paneRef.current.scrollTop = 0;
  }, [searchParams, selectedDepartmentId]);

  const onSortChange = (next: MobileListingSort) => {
    router.replace(buildCategoryUrl(next, appliedFilters), { scroll: false });
  };

  const openFilters = () => {
    setFilterDraft({
      ...mobileListingFiltersFromParams(searchParams),
      categoryId: selectedDepartmentId,
    });
    setFilterOpen(true);
  };

  const onApplyFilters = () => {
    setFilterOpen(false);
    router.replace(buildCategoryUrl(sort, filterDraft), { scroll: false });
  };

  const onClearFilters = () => {
    const cleared: MobileListingFilters = {
      sale: false,
      isNew: false,
      bestseller: false,
      categoryFilterIds: undefined,
    };
    setFilterDraft(cleared);
    router.replace(buildCategoryUrl(sort, cleared), { scroll: false });
  };

  const onQuickChip = (key: string | undefined) => {
    setActiveChip(key);
    if (!key) return;
    const next = { ...appliedFilters };
    if (key === "sale") next.sale = !appliedFilters.sale;
    else if (key === "max300") next.maxPrice = appliedFilters.maxPrice === 300 ? undefined : 300;
    else if (key.startsWith("brand:")) next.brand = key.slice(6);
    else if (key.startsWith("cat:")) {
      const id = key.slice(4);
      const rest = (next.categoryFilterIds ?? []).filter((entry) => entry !== id);
      next.categoryFilterIds = rest.length ? rest : undefined;
    }
    router.replace(buildCategoryUrl(sort, next), { scroll: false });
  };

  const openProduct = (product: ApiProduct) => {
    if (product.slug) {
      router.push(ROUTES.product(product.slug));
      return;
    }
    onProductClick?.(product);
  };

  const title = selected?.name ?? "All categories";
  const searchLabel = selected ? `Search in ${selected.name}` : "Search all products";

  return (
    <div className="mobile-categories-tab mobile-canvas-bg flex h-full min-h-0 flex-1 flex-col overflow-hidden md:hidden">
      <MobileTabTitleHeader title={title} cartCount={cartCount} onCartOpen={onCartOpen}>
        <button
          type="button"
          onClick={() => onSearchOpen?.(selectedDepartmentId)}
          className="flex h-[46px] w-full items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 text-left shadow-sm"
          aria-label={searchLabel}
        >
          <Search className="h-5 w-5 shrink-0 text-gray-400" strokeWidth={1.8} />
          <span className="min-w-0 flex-1 truncate text-base text-gray-400">{searchLabel}</span>
        </button>
        <MobileCategoryStrip departments={roots} selectedId={selectedDepartmentId} onSelect={selectDepartment} />
      </MobileTabTitleHeader>

      <MobileShopListingToolbar
        onSortOpen={() => setSortOpen(true)}
        onFilterOpen={openFilters}
        activeFilterCount={activeFilterCount}
        viewToggle={<MobileShopViewToggle value={viewMode} onChange={setViewMode} />}
      />
      <MobileShopQuickChips chips={quickChips} activeKey={activeChip} onSelect={onQuickChip} />

      {categoriesError && !categories.length ? (
        <div className="px-4 py-8 text-center">
          <p className="text-sm font-semibold text-gray-900">Could not load categories</p>
          <button
            type="button"
            onClick={() => void refetchCategories()}
            className="mt-3 text-sm font-bold text-[#0a255d]"
          >
            Retry
          </button>
        </div>
      ) : (
        <div
          ref={paneRef}
          className="mobile-scroll-pane mobile-scroll-pane--tab-inset min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 pt-2"
        >
          {productsLoading ? (
            <div className={gridClass}>
              <MobileProductGridCardSkeleton count={4} />
            </div>
          ) : productsQuery.isError ? (
            <div className="py-12 text-center">
              <button
                type="button"
                onClick={() => void productsQuery.refetch()}
                className="text-sm font-bold text-[#0a255d]"
              >
                Retry
              </button>
            </div>
          ) : products.length === 0 ? (
            <p className="py-12 text-center text-sm text-gray-600">No products in this category yet.</p>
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
                  isWishlisted={isWishlisted?.(product._id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <MobileShopSortSheet
        open={sortOpen}
        value={sort}
        onClose={() => setSortOpen(false)}
        onChange={onSortChange}
      />
      <MobileShopFilterSheet
        open={filterOpen}
        resultCount={resultCount}
        brands={brands}
        departments={filterDepartments}
        subcategories={filterSubcategories}
        facets={facets}
        draft={filterOpen ? filterDraft : { ...appliedFilters, categoryId: selectedDepartmentId }}
        onDraft={setFilterDraft}
        onClose={() => setFilterOpen(false)}
        onApply={onApplyFilters}
        onClear={onClearFilters}
      />
    </div>
  );
}