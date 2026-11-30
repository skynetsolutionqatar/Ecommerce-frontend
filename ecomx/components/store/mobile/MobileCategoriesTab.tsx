"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import MobileTabTitleHeader from "@/components/store/mobile/MobileTabTitleHeader";
import {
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
import { useMobileShopViewMode } from "@/hooks/useMobileShopViewMode";
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import { useCategoryScopeProducts } from "@/hooks/useCategoryScopeProducts";
import { useProducts } from "@/hooks/useProducts";
import { useShopFilterMeta } from "@/hooks/useShopFilterMeta";
import { topBrands } from "@/lib/store/category-insights";
import {
  categoryScopeIds,
  childCategories,
  categoryParentId,
  departmentCategories,
  departmentProductScopeIds,
  resolveCategoryId,
  resolveDepartmentId,
} from "@/lib/store/category-utils";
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
  const [sort, setSort] = useState<MobileListingSort>(() => parseMobileListingSort(searchParams));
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

  const filterCategories = useMemo(() => {
    if (selectedDepartmentId) {
      return childCategories(categories, selectedDepartmentId).map((c) => ({ id: c._id, name: c.name }));
    }
    return categories
      .filter((c) => {
        const parent = categoryParentId(c);
        return !parent || roots.some((r) => r._id === parent);
      })
      .map((c) => ({ id: c._id, name: c.name }));
  }, [categories, roots, selectedDepartmentId]);

  const scopeIds = useMemo(() => {
    if (!categories.length) return selectedDepartmentId ? [selectedDepartmentId] : undefined;
    if (appliedFilters.subcategoryId) {
      return categoryScopeIds(categories, appliedFilters.subcategoryId);
    }
    if (selectedDepartmentId) {
      return departmentProductScopeIds(categories, selectedDepartmentId);
    }
    return undefined;
  }, [categories, selectedDepartmentId, appliedFilters.subcategoryId]);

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
    Boolean(scopeIds?.length),
    selected?.name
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

  const quickChips = useMemo(() => {
    const chips: { key: string; label: string }[] = [];
    if (appliedFilters.sale) chips.push({ key: "sale", label: "On sale" });
    if (appliedFilters.maxPrice === 300) chips.push({ key: "max300", label: "Under QAR 300" });
    if (appliedFilters.subcategoryId) {
      const name = filterCategories.find((c) => c.id === appliedFilters.subcategoryId)?.name;
      if (name) chips.push({ key: `subcat:${appliedFilters.subcategoryId}`, label: name });
    }
    brands.slice(0, 4).forEach((b) => chips.push({ key: `brand:${b}`, label: b }));
    return chips;
  }, [appliedFilters.maxPrice, appliedFilters.sale, appliedFilters.subcategoryId, brands, filterCategories]);

  const buildCategoryUrl = useCallback(
    (s: MobileListingSort, f: MobileListingFilters, search?: string) =>
      shopUrl({
        categoryId: selectedDepartmentId,
        search,
        sort: s,
        brand: f.brand,
        subcategoryId: f.subcategoryId,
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
    setSort(parseMobileListingSort(searchParams));
    setFilterDraft(mobileListingFiltersFromParams(searchParams));
    if (paneRef.current) paneRef.current.scrollTop = 0;
  }, [searchParams, selectedDepartmentId]);

  const onSortChange = (next: MobileListingSort) => {
    setSort(next);
    router.replace(buildCategoryUrl(next, appliedFilters), { scroll: false });
  };

  const openFilters = () => {
    setFilterDraft(mobileListingFiltersFromParams(searchParams));
    setFilterOpen(true);
  };

  const onApplyFilters = () => {
    setFilterOpen(false);
    router.replace(buildCategoryUrl(sort, filterDraft), { scroll: false });
  };

  const onClearFilters = () => {
    const cleared: MobileListingFilters = { sale: false, isNew: false, bestseller: false };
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
    else if (key.startsWith("subcat:")) next.subcategoryId = undefined;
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
    <div className="mobile-categories-tab flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[#f1f3f6] md:hidden">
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
      </MobileTabTitleHeader>

      <MobileShopListingToolbar
        onSortOpen={() => setSortOpen(true)}
        onFilterOpen={openFilters}
        viewToggle={<MobileShopViewToggle value={viewMode} onChange={setViewMode} />}
      />
      <MobileShopQuickChips chips={quickChips} activeKey={activeChip} onSelect={onQuickChip} />

      {roots.length > 0 ? (
        <div className="border-b border-gray-200 bg-white px-3 py-2">
          <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => selectDepartment(undefined)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${
                !selectedDepartmentId
                  ? "border-[#0a255d] bg-[#0a255d] text-white"
                  : "border-gray-200 bg-white text-gray-700"
              }`}
            >
              All
            </button>
            {roots.map((dept) => (
              <button
                key={dept._id}
                type="button"
                onClick={() => selectDepartment(dept._id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${
                  selectedDepartmentId === dept._id
                    ? "border-[#0a255d] bg-[#0a255d] text-white"
                    : "border-gray-200 bg-white text-gray-700"
                }`}
              >
                {dept.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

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
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-gray-200" />
              ))}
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
        categories={filterCategories}
        draft={filterOpen ? filterDraft : appliedFilters}
        onDraft={setFilterDraft}
        onClose={() => setFilterOpen(false)}
        onApply={onApplyFilters}
        onClear={onClearFilters}
      />
    </div>
  );
}