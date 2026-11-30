"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import StoreProductCard from "@/components/store/StoreProductCard";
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
import { useMobileShopViewMode } from "@/hooks/useMobileShopViewMode";
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import { useCategoryScopeProducts } from "@/hooks/useCategoryScopeProducts";
import { useProducts } from "@/hooks/useProducts";
import { useShopFilterMeta } from "@/hooks/useShopFilterMeta";
import { topBrands } from "@/lib/store/category-insights";
import {
  categoryScopeIds,
  childCategories,
  departmentCategories,
  departmentProductScopeIds,
  resolveCategoryParam,
} from "@/lib/store/category-utils";
import { ROUTES, shopUrl } from "@/lib/routes";
import { PRODUCT_STATUS } from "@/lib/Constant";
import type { ApiProduct } from "@/types/product.types";

export default function MobileShopListingTab({
  cartCount,
  onCartOpen,
  onProductClick,
  onAddToCart,
  onWishlistToggle,
  isWishlisted,
}: {
  cartCount: number;
  onCartOpen: () => void;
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
  const [sort, setSort] = useState<MobileListingSort>(() => parseMobileListingSort(searchParams));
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
  const categoryName = useMemo(() => {
    if (!categoryId) return undefined;
    return categories.find((c) => c._id === categoryId)?.name;
  }, [categories, categoryId]);

  const appliedFilters = useMemo(() => mobileListingFiltersFromParams(searchParams), [searchParams]);
  const { brands: catalogBrands } = useShopFilterMeta();

  const filterCategories = useMemo(() => {
    if (!categoryId || !isDepartment) return [];
    return childCategories(categories, categoryId).map((c) => ({ id: c._id, name: c.name }));
  }, [categories, categoryId, isDepartment]);

  const scopeIds = useMemo(() => {
    if (!categoryId) return undefined;
    if (!categories.length) return [categoryId];
    if (appliedFilters.subcategoryId) {
      return categoryScopeIds(categories, appliedFilters.subcategoryId);
    }
    if (isDepartment) return departmentProductScopeIds(categories, categoryId);
    return categoryScopeIds(categories, categoryId);
  }, [categories, categoryId, isDepartment, appliedFilters.subcategoryId]);

  const sortQuery = mobileSortToQuery(sort);

  const query = useMemo(
    () => ({
      status: PRODUCT_STATUS.ACTIVE,
      limit: 40,
      ...sortQuery,
      ...(search ? { search } : {}),
      ...(appliedFilters.brand ? { brand: appliedFilters.brand } : {}),
      ...(appliedFilters.sale ? { hasDiscount: true } : {}),
      ...(appliedFilters.isNew ? { isNew: true } : {}),
      ...(appliedFilters.bestseller ? { isBestSeller: true } : {}),
      ...(appliedFilters.maxPrice != null ? { maxPrice: appliedFilters.maxPrice } : {}),
    }),
    [appliedFilters, search, sortQuery]
  );

  const scopedProducts = useCategoryScopeProducts(
    scopeIds,
    query,
    Boolean(categoryId),
    categoryName
  );
  const flatProducts = useProducts({ ...query, page: 1, ...(categoryId ? { categoryId } : {}) }, !categoryId);

  const activeQuery = categoryId ? scopedProducts : flatProducts;
  const { isLoading, isError, refetch } = activeQuery;
  const products = activeQuery.data?.products ?? [];
  const resultCount = activeQuery.data?.pagination?.total ?? products.length;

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

  const buildListingUrl = useCallback(
    (s: MobileListingSort, f: MobileListingFilters) =>
      shopUrl({
        categoryId,
        listing: true,
        search,
        sort: s,
        brand: f.brand,
        subcategoryId: f.subcategoryId,
        hasDiscount: f.sale || undefined,
        isNew: f.isNew || undefined,
        isBestSeller: f.bestseller || undefined,
        maxPrice: f.maxPrice,
      }),
    [categoryId, search]
  );

  useEffect(() => {
    setSort(parseMobileListingSort(searchParams));
    setFilterDraft(mobileListingFiltersFromParams(searchParams));
  }, [searchParams]);

  const onSortChange = (next: MobileListingSort) => {
    setSort(next);
    router.replace(buildListingUrl(next, appliedFilters), { scroll: false });
  };

  const openFilters = () => {
    setFilterDraft(mobileListingFiltersFromParams(searchParams));
    setFilterOpen(true);
  };

  const onApplyFilters = () => {
    setFilterOpen(false);
    router.replace(buildListingUrl(sort, filterDraft), { scroll: false });
  };

  const onClearFilters = () => {
    const cleared: MobileListingFilters = { sale: false, isNew: false, bestseller: false };
    setFilterDraft(cleared);
    router.replace(buildListingUrl(sort, cleared), { scroll: false });
  };

  const onQuickChip = (key: string | undefined) => {
    setActiveChip(key);
    if (!key) return;
    const next = { ...appliedFilters };
    if (key === "sale") next.sale = !appliedFilters.sale;
    else if (key === "max300") next.maxPrice = appliedFilters.maxPrice === 300 ? undefined : 300;
    else if (key.startsWith("brand:")) next.brand = key.slice(6);
    else if (key.startsWith("subcat:")) next.subcategoryId = undefined;
    router.replace(buildListingUrl(sort, next), { scroll: false });
  };

  const title = categoryName ?? (search ? `“${search}”` : "Products");

  const openProduct = (product: ApiProduct) => {
    if (product.slug) {
      router.push(ROUTES.product(product.slug));
      return;
    }
    onProductClick(product);
  };

  return (
    <div className="mobile-shop-listing flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[#f1f3f6] md:hidden">
      <MobileTabTitleHeader title={title} cartCount={cartCount} onCartOpen={onCartOpen}>
        <button
          type="button"
          onClick={() => router.push(shopUrl({ categoryId }))}
          className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-sm font-bold text-[#0a255d]"
        >
          <ChevronLeft className="h-4 w-4" />
          Categories
        </button>
      </MobileTabTitleHeader>

      <MobileShopListingToolbar
        onSortOpen={() => setSortOpen(true)}
        onFilterOpen={openFilters}
        viewToggle={<MobileShopViewToggle value={viewMode} onChange={setViewMode} />}
      />
      <MobileShopQuickChips chips={quickChips} activeKey={activeChip} onSelect={onQuickChip} />

      <div
        className="mobile-scroll-pane mobile-scroll-pane--tab-inset min-h-0 flex-1 overflow-y-auto px-4 pt-2"
      >
        {isLoading ? (
          <div className={gridClass}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-gray-200" />
            ))}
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