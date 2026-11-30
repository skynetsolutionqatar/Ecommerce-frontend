"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import {
  type CategoryTypeTile,
  MobileCategoryDepartmentTabs,
  MobileCategoryPopularSection,
  MobileCategoryShopSidebar,
} from "@/components/store/mobile/MobileCategorySections";
import MobileTabTitleHeader from "@/components/store/mobile/MobileTabTitleHeader";
import { useCategories, STORE_CATEGORY_QUERY } from "@/hooks/useCategories";
import { useCategoryScopeProducts } from "@/hooks/useCategoryScopeProducts";
import { resolveCategoryBannerColor } from "@/lib/store/category-banner-style";
import { categoryOfferLine, popularProducts, topBrands } from "@/lib/store/category-insights";
import {
  categoryScopeIds,
  childCategories,
  departmentCategories,
  resolveCategoryId,
} from "@/lib/store/category-utils";
import { MOBILE_TAB_BAR_HEIGHT_PX } from "@/lib/store/mobile-chrome";
import { shopUrl } from "@/lib/routes";
import { PRODUCT_STATUS } from "@/lib/Constant";
import type { ApiCategory } from "@/types/category.types";
import type { ApiProduct } from "@/types/product.types";

const PANE_LIMIT = 40;
const CHILD_PREFIX = "cat:";

const GENERIC_TYPES: CategoryTypeTile[] = [
  { key: "best-sellers", label: "Best sellers" },
  { key: "new", label: "New arrivals" },
  { key: "sale", label: "On sale" },
  { key: "under-300", label: "Under QAR 300" },
  { key: "all", label: "All products" },
];

export default function MobileCategoriesTab({
  cartCount,
  onCartOpen,
  onProductClick,
}: {
  cartCount: number;
  onCartOpen: () => void;
  onProductClick: (product: ApiProduct) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("category")?.trim() || undefined;
  const paneRef = useRef<HTMLDivElement>(null);

  const { data: categoryData, isLoading: categoriesLoading, isError, error, refetch } =
    useCategories(STORE_CATEGORY_QUERY);
  const categories = categoryData?.categories ?? [];
  const roots = useMemo(() => departmentCategories(categories), [categories]);

  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [draft, setDraft] = useState({ id: undefined as string | undefined, value: "" });
  const term = draft.id === selectedId ? draft.value : "";
  const prevRequested = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!roots.length) return;
    const cleared = Boolean(prevRequested.current) && !requested;
    prevRequested.current = requested;

    if (!requested) {
      setSelectedId((prev) => {
        if (cleared || !prev || !roots.some((c) => c._id === prev)) return roots[0]._id;
        return prev;
      });
      return;
    }
    const fromRoute = resolveCategoryId(categories, requested);
    let next = fromRoute;
    if (fromRoute && !roots.some((c) => c._id === fromRoute)) {
      const node = categories.find((c) => c._id === fromRoute);
      const parent = node?.parent;
      const parentId = !parent ? undefined : typeof parent === "string" ? parent : parent._id;
      if (parentId && roots.some((c) => c._id === parentId)) next = parentId;
    }
    setSelectedId(next && categories.some((c) => c._id === next) ? next : roots[0]._id);
  }, [requested, categories, roots]);

  useLayoutEffect(() => {
    if (paneRef.current) paneRef.current.scrollTop = 0;
  }, [selectedId]);

  const selected = useMemo(() => {
    if (!selectedId) return undefined;
    return (
      categories.find((c) => c._id === selectedId) ?? roots.find((c) => c._id === selectedId)
    );
  }, [categories, roots, selectedId]);
  const scopeIds = useMemo(() => {
    if (!selectedId || !categories.length) return undefined;
    return categoryScopeIds(categories, selectedId);
  }, [categories, selectedId]);

  const productsQuery = useCategoryScopeProducts(
    scopeIds,
  selectedId
      ? {
          status: PRODUCT_STATUS.ACTIVE,
          limit: PANE_LIMIT,
          sortBy: "createdAt",
          sortOrder: "desc",
        }
      : undefined,
    Boolean(selectedId) && categories.length > 0
  );

  const products = productsQuery.data?.products ?? [];
  const productsLoading = Boolean(selectedId) && (categories.length === 0 || productsQuery.isLoading);
  const brands = useMemo(() => topBrands(products), [products]);
  const productPreview = useMemo(() => {
    const ranked = popularProducts(products, 5);
    if (ranked.length) return ranked;
    return products.slice(0, 5);
  }, [products]);
  const productTotal = productsQuery.data?.pagination?.total ?? products.length;
  const offerLine = productsLoading
    ? null
    : categoryOfferLine(products, productsQuery.data?.pagination?.total);

  const typeTabTiles = useMemo<CategoryTypeTile[]>(() => {
    if (!selectedId) return [];
    const children = childCategories(categories, selectedId);
    if (!children.length) return GENERIC_TYPES;
    return children.map((c) => ({
      key: `${CHILD_PREFIX}${c._id}`,
      label: c.name,
    }));
  }, [categories, selectedId]);

  const selectCategory = useCallback(
    (category: ApiCategory) => {
      setSelectedId(category._id);
      const params = new URLSearchParams(searchParams.toString());
      params.set("category", category._id);
      params.delete("listing");
      params.delete("deals");
      router.replace(`${shopUrl()}?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const openType = useCallback(
    (tile: CategoryTypeTile) => {
      if (!selectedId) return;
      if (tile.key.startsWith(CHILD_PREFIX)) {
        const id = tile.key.slice(CHILD_PREFIX.length);
        router.push(shopUrl({ categoryId: id, listing: true }));
        return;
      }
      switch (tile.key) {
        case "best-sellers":
          router.push(shopUrl({ categoryId: selectedId, listing: true, isBestSeller: true }));
          break;
        case "new":
          router.push(shopUrl({ categoryId: selectedId, listing: true, isNew: true }));
          break;
        case "sale":
          router.push(shopUrl({ categoryId: selectedId, listing: true, hasDiscount: true }));
          break;
        case "under-300":
          router.push(shopUrl({ categoryId: selectedId, listing: true, maxPrice: 300 }));
          break;
        default:
          router.push(shopUrl({ categoryId: selectedId, listing: true }));
      }
    },
    [router, selectedId]
  );

  const submitSearch = () => {
    const q = term.trim();
    if (!q || !selectedId) return;
    router.push(shopUrl({ categoryId: selectedId, listing: true, search: q }));
  };

  const searchLabel = selected ? `Search in ${selected.name}` : "Search products";

  return (
    <div className="mobile-categories-tab flex min-h-0 flex-1 flex-col bg-[#f1f3f6] md:hidden">
      <MobileTabTitleHeader title="Categories" cartCount={cartCount} onCartOpen={onCartOpen}>
        <div className="flex h-[46px] items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 shadow-sm">
          <Search className="h-5 w-5 shrink-0 text-gray-400" strokeWidth={1.8} />
          <input
            type="search"
            value={term}
            onChange={(e) => setDraft({ id: selectedId, value: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && submitSearch()}
            placeholder={searchLabel}
            aria-label={searchLabel}
            className="min-w-0 flex-1 border-0 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
          />
        </div>
      </MobileTabTitleHeader>

      {isError && !categories.length ? (
        <div className="px-4 py-8 text-center">
          <p className="text-sm font-semibold text-gray-900">Could not load categories</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 text-sm font-bold text-[#0a255d]"
          >
            Retry
          </button>
        </div>
      ) : !categoriesLoading && !categories.length ? (
        <p className="px-4 py-8 text-center text-sm text-gray-600">No categories yet.</p>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col border-t border-gray-200">
          <MobileCategoryDepartmentTabs
            departments={roots}
            selectedId={selectedId}
            loading={categoriesLoading}
            onSelect={selectCategory}
          />

          <div
            ref={paneRef}
            className="mobile-scroll-pane min-h-0 flex-1 overflow-y-auto p-3.5"
            style={{
              paddingBottom: `calc(${MOBILE_TAB_BAR_HEIGHT_PX}px + env(safe-area-inset-bottom, 0px) + 20px)`,
            }}
          >
            {selected ? (
              <div className="flex flex-col gap-5">
                <div
                  className="relative overflow-hidden rounded-[22px] p-[18px] text-white"
                  style={{ background: resolveCategoryBannerColor(selected) }}
                >
                  <h2 className="text-xl font-extrabold leading-6">{selected.name}</h2>
                  {offerLine === null ? (
                    <div className="mt-2 h-3 w-[70%] animate-pulse rounded bg-white/25" />
                  ) : offerLine ? (
                    <p className="mt-1 text-[13px] font-medium text-white/80">{offerLine}</p>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => router.push(shopUrl({ categoryId: selected._id, listing: true }))}
                    className="mt-3 inline-flex h-[34px] items-center gap-1 rounded-full bg-white px-3.5 text-[13px] font-extrabold text-gray-900"
                  >
                    Shop all
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                </div>

                <div className="-mx-0.5 flex min-h-0 gap-2">
                  <MobileCategoryShopSidebar
                    typeTiles={typeTabTiles}
                    brands={brands}
                    loading={productsLoading}
                    onType={openType}
                    onBrand={(brand) =>
                      router.push(shopUrl({ categoryId: selected._id, listing: true, brand }))
                    }
                  />
                  <MobileCategoryPopularSection
                    products={productPreview}
                    loading={productsLoading}
                    showViewAll={!productsLoading && productTotal > productPreview.length}
                    onViewAll={() => router.push(shopUrl({ categoryId: selected._id, listing: true }))}
                    onProduct={onProductClick}
                  />
                </div>

                {!productsLoading && productPreview.length === 0 && productTotal === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-600">
                    No products in this category yet.
                  </p>
                ) : null}

                {productsQuery.isError ? (
                  <p className="text-center text-sm text-red-600">Could not load products.</p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="h-[136px] animate-pulse rounded-[22px] bg-gray-200" />
                <div className="h-[180px] animate-pulse rounded-xl bg-gray-200" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}