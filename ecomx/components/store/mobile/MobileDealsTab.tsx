"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import StoreProductCard from "@/components/store/StoreProductCard";
import MobileSearchTrigger from "@/components/store/mobile/MobileSearchTrigger";
import MobileCategoryStrip from "@/components/store/mobile/MobileCategoryStrip";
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
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import { departmentCategories } from "@/lib/store/category-utils";
import { useProducts } from "@/hooks/useProducts";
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
  const [sort, setSort] = useState<MobileListingSort | "discount">(() => parseDealsSort(searchParams));
  const [filterDraft, setFilterDraft] = useState<MobileListingFilters>(() =>
    mobileListingFiltersFromParams(searchParams)
  );
  const [activeChip, setActiveChip] = useState<string | undefined>();
  const { viewMode, setViewMode } = useMobileShopViewMode();
  const gridClass = viewMode === "grid" ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-3";

  const { data: categoryData } = useCategories({ ...STORE_CATEGORY_QUERY, limit: 200 });
  const departmentRoots = useMemo(() => departmentCategories(categoryData?.categories ?? []), [categoryData]);

  const appliedFilters = useMemo(() => mobileListingFiltersFromParams(searchParams), [searchParams]);

  const sortQuery = dealsSortToApi(sort);
  const query = useMemo(
    () => ({
      status: PRODUCT_STATUS.ACTIVE,
      hasDiscount: true,
      limit: 60,
      ...sortQuery,
      ...(appliedFilters.brand ? { brand: appliedFilters.brand } : {}),
      ...(appliedFilters.isNew ? { isNew: true } : {}),
      ...(appliedFilters.bestseller ? { isBestSeller: true } : {}),
      ...(appliedFilters.maxPrice != null ? { maxPrice: appliedFilters.maxPrice } : {}),
    }),
    [appliedFilters, sortQuery]
  );

  const { data, isLoading, isError, refetch } = useProducts(query);
  const products = useMemo(
    () => sortDealsClient(data?.products ?? [], sort),
    [data?.products, sort]
  );
  const resultCount = data?.pagination?.total ?? products.length;

  const quickChips = useMemo(() => {
    const chips: { key: string; label: string }[] = [{ key: "discount", label: "Biggest discount" }];
    if (appliedFilters.maxPrice === 300) chips.push({ key: "max300", label: "Under QAR 300" });
    return chips;
  }, [appliedFilters.maxPrice]);

  const buildDealsUrl = useCallback(
    (s: MobileListingSort | "discount", f: MobileListingFilters) =>
      shopUrl({
        deals: true,
        sort: s === "discount" ? "discount" : s,
        brand: f.brand,
        isNew: f.isNew || undefined,
        isBestSeller: f.bestseller || undefined,
        maxPrice: f.maxPrice,
      }),
    []
  );

  useEffect(() => {
    setSort(parseDealsSort(searchParams));
    setFilterDraft(mobileListingFiltersFromParams(searchParams));
  }, [searchParams]);

  const onSortChange = (next: MobileListingSort) => {
    setSort(next);
    router.replace(buildDealsUrl(next, appliedFilters), { scroll: false });
  };

  const openFilters = () => {
    setFilterDraft(mobileListingFiltersFromParams(searchParams));
    setFilterOpen(true);
  };

  const onApplyFilters = () => {
    setFilterOpen(false);
    router.replace(buildDealsUrl(sort, filterDraft), { scroll: false });
  };

  const onClearFilters = () => {
    const cleared: MobileListingFilters = { sale: false, isNew: false, bestseller: false };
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
      <MobileTabTitleHeader title="Deals" cartCount={cartCount} onCartOpen={onCartOpen}>
        <MobileSearchTrigger
          label="Search deals and products"
          onClick={() => onSearchOpen?.()}
          ariaLabel="Search deals and products"
        />
        {resultCount > 0 ? (
          <p className="text-[13px] text-gray-500">
            {resultCount} {resultCount === 1 ? "offer" : "offers"} · prices include VAT
          </p>
        ) : null}
        <MobileCategoryStrip
          departments={departmentRoots}
          onSelect={(id) => router.push(shopUrl({ categoryId: id }))}
        />
      </MobileTabTitleHeader>

      <MobileShopListingToolbar
        onSortOpen={() => setSortOpen(true)}
        onFilterOpen={openFilters}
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
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-gray-200" />
            ))}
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
        draft={filterOpen ? filterDraft : appliedFilters}
        onDraft={setFilterDraft}
        onClose={() => setFilterOpen(false)}
        onApply={onApplyFilters}
        onClear={onClearFilters}
      />
    </div>
  );
}