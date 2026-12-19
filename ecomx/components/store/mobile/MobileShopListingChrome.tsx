"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDownUp, LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { SHOW_SHOP_BRAND_FILTERS } from "@/lib/store/shop-filters";
import { parseCategoryFilterIds, toggleCategoryFilterId } from "@/lib/store/mobile-listing-filters";
import {
  flipkartSeeProductsLabel,
  formatFacetCount,
  type MobileListingFacetCounts,
} from "@/lib/store/mobile-listing-filter-facets";
import { Colors } from "@/lib/theme";
import type { ShopViewMode } from "@/components/store/StoreProductCard";
export type MobileListingSort =
  | "relevance"
  | "price-asc"
  | "price-desc"
  | "newest"
  | "bestseller";

const SORT_OPTIONS: { id: MobileListingSort; label: string }[] = [
  { id: "relevance", label: "Popularity" },
  { id: "price-asc", label: "Price -- Low to High" },
  { id: "price-desc", label: "Price -- High to Low" },
  { id: "newest", label: "Newest First" },
];

type FilterSection = "category" | "brand" | "offers" | "price";

export type MobileListingFilters = {
  /** Department context in the filter sheet (subcategory list); not always the route `category` param. */
  categoryId?: string;
  brand?: string;
  /** Checked departments / subcategories in the filter sheet (`catfilter` query). */
  categoryFilterIds?: string[];
  sale: boolean;
  isNew: boolean;
  bestseller: boolean;
  maxPrice?: number;
};

export type MobileFilterCategoryOption = { id: string; name: string };

function FilterCheckboxRow({
  label,
  count,
  checked,
  onChange,
  bold,
}: {
  label: string;
  count?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  bold?: boolean;
}) {
  return (
    <label className="flex items-center gap-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 rounded accent-[#0a255d]"
      />
      <span
        className={`mobile-filter-sheet__option min-w-0 flex-1 ${bold ? "text-sm font-semibold" : "text-sm"}`}
      >
        {label}
      </span>
      {count ? (
        <span className="mobile-chrome-muted shrink-0 text-xs tabular-nums">{count}</span>
      ) : null}
    </label>
  );
}

export function parseMobileListingSort(params: URLSearchParams): MobileListingSort {
  const raw = params.get("sort");
  if (
    raw === "price-asc" ||
    raw === "price-desc" ||
    raw === "newest" ||
    raw === "bestseller" ||
    raw === "relevance"
  ) {
    return raw;
  }
  if (params.get("bestseller") === "1") return "bestseller";
  if (params.get("new") === "1") return "newest";
  return "relevance";
}

export function mobileListingFiltersFromParams(params: URLSearchParams): MobileListingFilters {
  const categoryFilterIds = parseCategoryFilterIds(params);
  return {
    brand: params.get("brand")?.trim() || undefined,
    categoryFilterIds: categoryFilterIds.length ? categoryFilterIds : undefined,
    sale: params.get("sale") === "1",
    isNew: params.get("new") === "1",
    bestseller: params.get("bestseller") === "1",
    maxPrice: params.get("maxPrice") ? Number(params.get("maxPrice")) : undefined,
  };
}

export type MobileListingFilterCountContext = {
  /** Department id from the URL when the listing is category-scoped. */
  routeDepartmentId?: string;
  /** Deals tab — discount is implicit, ignore `sale` flag. */
  implicitSale?: boolean;
};

/**
 * Toolbar filter badge — one per filter dimension (category section, each offer, price, brand).
 * Category counts when a department/subcategory is selected and it is not the lone default
 * route scope (same dept in URL with no other filters).
 */
export function countMobileListingFilters(
  filters: MobileListingFilters,
  context: MobileListingFilterCountContext = {}
): number {
  let count = 0;

  const offerAndPriceCount =
    (SHOW_SHOP_BRAND_FILTERS && filters.brand ? 1 : 0) +
    (filters.sale && !context.implicitSale ? 1 : 0) +
    (filters.isNew ? 1 : 0) +
    (filters.bestseller ? 1 : 0) +
    (filters.maxPrice != null && Number.isFinite(filters.maxPrice) ? 1 : 0);

  const filterIds = filters.categoryFilterIds ?? [];
  if (filterIds.length > 0) {
    const onlyRouteDepartmentWithNoExtras =
      filterIds.length === 1 &&
      Boolean(context.routeDepartmentId) &&
      filterIds[0] === context.routeDepartmentId &&
      offerAndPriceCount === 0;

    if (!onlyRouteDepartmentWithNoExtras) {
      count += filterIds.length;
    }
  } else if (filters.categoryId && filters.categoryId !== context.routeDepartmentId) {
    count += 1;
  }

  return count + offerAndPriceCount;
}

function formatFilterBadgeCount(count: number): string {
  if (count > 9) return "9+";
  return String(count);
}

export function mobileSortToQuery(sort: MobileListingSort) {
  switch (sort) {
    case "price-asc":
      return { sortBy: "price" as const, sortOrder: "asc" as const };
    case "price-desc":
      return { sortBy: "price" as const, sortOrder: "desc" as const };
    case "newest":
      return { sortBy: "createdAt" as const, sortOrder: "desc" as const };
    case "bestseller":
      return { sortBy: "totalSold" as const, sortOrder: "desc" as const };
    default:
      return { sortBy: "displayOrder" as const, sortOrder: "asc" as const };
  }
}

export function MobileShopViewToggle({
  value,
  onChange,
}: {
  value: ShopViewMode;
  onChange: (mode: ShopViewMode) => void;
}) {
  return (
    <div
      className="mobile-chrome-segment flex shrink-0 overflow-hidden rounded-lg border"
      role="group"
      aria-label="Product layout"
    >
      <button
        type="button"
        onClick={() => onChange("grid")}
        aria-label="Two column grid"
        aria-pressed={value === "grid"}
        className={`flex h-9 w-9 items-center justify-center border-0 transition ${
          value === "grid" ? "text-white" : "mobile-chrome-segment-btn bg-transparent"
        }`}
        style={value === "grid" ? { background: Colors.base_color } : undefined}
      >
        <LayoutGrid className="h-4 w-4" strokeWidth={2} />
      </button>
      <button
        type="button"
        onClick={() => onChange("list")}
        aria-label="Single column list"
        aria-pressed={value === "list"}
        className={`flex h-9 w-9 items-center justify-center border-0 transition ${
          value === "list" ? "text-white" : "mobile-chrome-segment-btn bg-transparent"
        }`}
        style={value === "list" ? { background: Colors.base_color } : undefined}
      >
        <List className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
}

export function MobileShopListingToolbar({
  onSortOpen,
  onFilterOpen,
  activeFilterCount = 0,
  viewToggle,
}: {
  onSortOpen: () => void;
  onFilterOpen: () => void;
  /** Applied filters (badge on icon when &gt; 0). */
  activeFilterCount?: number;
  viewToggle?: ReactNode;
}) {
  const filterBadge =
    activeFilterCount > 0 ? (
      <span className="mobile-filter-count-badge" aria-hidden>
        {formatFilterBadgeCount(activeFilterCount)}
      </span>
    ) : null;

  return (
    <div className="mobile-chrome-toolbar sticky top-0 z-[2] flex items-stretch border-y text-sm font-semibold shadow-sm">
      <button
        type="button"
        onClick={onSortOpen}
        className="mobile-chrome-toolbar-btn flex flex-1 items-center justify-center gap-2 border-0 border-r py-3"
      >
        <ArrowDownUp className="h-4 w-4" strokeWidth={2} />
        Sort
      </button>
      <button
        type="button"
        onClick={onFilterOpen}
        aria-label={
          activeFilterCount > 0 ? `Filter, ${activeFilterCount} active` : "Filter products"
        }
        className="mobile-chrome-toolbar-btn flex flex-1 items-center justify-center gap-2 border-0 py-3"
      >
        <span className="relative inline-flex items-center justify-center">
          <SlidersHorizontal className="h-4 w-4" strokeWidth={2} />
          {filterBadge}
        </span>
        Filter
      </button>
      {viewToggle ? (
        <div className="flex items-center border-l border-[color:var(--mobile-chrome-header-border)] px-2 py-1.5">
          {viewToggle}
        </div>
      ) : null}
    </div>
  );
}

export function MobileShopQuickChips({
  chips,
  activeKey,
  onSelect,
}: {
  chips: { key: string; label: string }[];
  activeKey?: string;
  onSelect: (key: string | undefined) => void;
}) {
  if (!chips.length) return null;
  return (
    <div className="mobile-chrome-chip-row border-b px-3 py-2">
      <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map((chip) => {
          const active = activeKey === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => onSelect(active ? undefined : chip.key)}
              className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                active ? "mobile-chrome-chip mobile-chrome-chip--active" : "mobile-chrome-chip"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MobileShopSortSheet({
  open,
  value,
  onClose,
  onChange,
}: {
  open: boolean;
  value: MobileListingSort;
  onClose: () => void;
  onChange: (sort: MobileListingSort) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
  <div className="fixed inset-0 z-[220] md:hidden" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 max-h-[70dvh] rounded-t-2xl bg-white pb-[max(16px,env(safe-area-inset-bottom))] shadow-2xl">
        <p className="border-b border-gray-100 px-4 py-3 text-xs font-extrabold uppercase tracking-wide text-gray-500">
          Sort by
        </p>
        <ul className="max-h-[50dvh] overflow-y-auto">
          {SORT_OPTIONS.map((opt) => (
            <li key={opt.id}>
              <label className="flex cursor-pointer items-center justify-between border-b border-gray-50 px-4 py-3.5">
                <span className="text-sm font-medium text-gray-900">{opt.label}</span>
                <input
                  type="radio"
                  name="mobile-sort"
                  checked={value === opt.id}
                  onChange={() => {
                    onChange(opt.id);
                    onClose();
                  }}
                  className="h-4 w-4 accent-[#0a255d]"
                />
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function MobileShopFilterSheet({
  open,
  resultCount,
  brands,
  departments = [],
  subcategories = [],
  facets,
  draft,
  onDraft,
  onClose,
  onApply,
  onClear,
}: {
  open: boolean;
  /** Matches for the sheet selection; undefined while counting. */
  resultCount?: number;
  brands: string[];
  departments?: MobileFilterCategoryOption[];
  subcategories?: MobileFilterCategoryOption[];
  facets?: MobileListingFacetCounts;
  draft: MobileListingFilters;
  onDraft: (next: MobileListingFilters) => void;
  onClose: () => void;
  onApply: () => void;
  onClear: () => void;
}) {
  const showCategorySection = departments.length > 0;

  const [section, setSection] = useState<FilterSection>(() => {
    if (showCategorySection) return "category";
    if (SHOW_SHOP_BRAND_FILTERS) return "brand";
    return "offers";
  });

  useEffect(() => {
    if (!open) return;
    if (showCategorySection) setSection("category");
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, showCategorySection]);

  const sectionLabels: { id: FilterSection; label: string }[] = useMemo(() => {
    const rows: { id: FilterSection; label: string }[] = [];
    if (showCategorySection) rows.push({ id: "category", label: "Category" });
    if (SHOW_SHOP_BRAND_FILTERS) rows.push({ id: "brand", label: "Brand" });
    rows.push({ id: "offers", label: "Offers" }, { id: "price", label: "Price" });
    return rows;
  }, [showCategorySection]);

  if (!open) return null;

  return (
    <div
      className="mobile-filter-sheet fixed inset-0 z-[220] flex flex-col md:hidden"
      role="dialog"
      aria-modal="true"
    >
      <header className="mobile-filter-sheet__header flex items-center gap-3 border-b px-3 py-3 pt-[max(12px,env(safe-area-inset-top))]">
        <button type="button" onClick={onClose} className="mobile-chrome-icon-btn border-0 bg-transparent p-1" aria-label="Close filters">
          <X className="h-5 w-5" strokeWidth={2} />
        </button>
        <span className="mobile-chrome-title text-base font-bold">Filters</span>
        <button
          type="button"
          onClick={onClear}
          className="mobile-chrome-accent ml-auto border-0 bg-transparent text-sm font-semibold"
        >
          Clear all
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="mobile-filter-sheet__nav w-[132px] shrink-0 overflow-y-auto">
          {sectionLabels.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              aria-current={section === s.id ? "true" : undefined}
              className={`mobile-filter-sheet__nav-btn block w-full border-0 py-3.5 pl-2.5 pr-2 text-left text-xs leading-snug ${
                section === s.id ? "mobile-filter-sheet__nav-btn--active" : ""
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>
        <div className="mobile-filter-sheet__panel min-w-0 flex-1 overflow-y-auto p-3">
          {section === "category" ? (
            <ul className="space-y-1">
              <li>
                <FilterCheckboxRow
                  label="All categories"
                  bold
                  count={formatFacetCount(facets?.categoryAll)}
                  checked={!draft.categoryFilterIds?.length}
                  onChange={(checked) => {
                    if (checked) {
                      onDraft({ ...draft, categoryId: undefined, categoryFilterIds: undefined });
                    }
                  }}
                />
              </li>
              {departments.map((c) => (
                <li key={c.id}>
                  <FilterCheckboxRow
                    label={c.name}
                    bold
                    count={formatFacetCount(facets?.departments[c.id])}
                    checked={draft.categoryFilterIds?.includes(c.id) ?? false}
                    onChange={(checked) =>
                      onDraft(
                        toggleCategoryFilterId(draft, c.id, checked, {
                          setFilterDepartmentId: true,
                        })
                      )
                    }
                  />
                </li>
              ))}
              {subcategories.length > 0 ? (
                <li className="mt-2 border-t border-[color:var(--mobile-chrome-header-border)] pt-2">
                  <p className="mobile-chrome-muted px-1 pb-1 text-[11px] font-bold uppercase tracking-wide">
                    Subcategories
                  </p>
                  <ul className="space-y-1">
                    {subcategories.map((c) => (
                      <li key={c.id}>
                        <FilterCheckboxRow
                          label={c.name}
                          count={formatFacetCount(facets?.subcategories[c.id])}
                          checked={draft.categoryFilterIds?.includes(c.id) ?? false}
                          onChange={(checked) =>
                            onDraft(toggleCategoryFilterId(draft, c.id, checked))
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </li>
              ) : null}
            </ul>
          ) : null}
          {SHOW_SHOP_BRAND_FILTERS && section === "brand" ? (
            <ul className="space-y-1">
              {brands.map((b) => (
                <li key={b}>
                  <label className="flex items-center gap-3 py-2">
                    <input
                      type="radio"
                      name="filter-brand"
                      checked={draft.brand === b}
                      onChange={() => onDraft({ ...draft, brand: b })}
                      className="h-4 w-4 shrink-0 accent-[#0a255d]"
                    />
                    <span className="mobile-filter-sheet__option min-w-0 flex-1 text-sm">{b}</span>
                    {formatFacetCount(facets?.brands[b]) ? (
                      <span className="mobile-chrome-muted shrink-0 text-xs tabular-nums">
                        {formatFacetCount(facets?.brands[b])}
                      </span>
                    ) : null}
                  </label>
                </li>
              ))}
              {!brands.length ? <p className="mobile-chrome-muted text-sm">No brands in this list.</p> : null}
            </ul>
          ) : null}
          {section === "offers" ? (
            <ul className="space-y-2">
              {(
                [
                  { key: "sale" as const, label: "On sale", count: facets?.offers.sale },
                  { key: "isNew" as const, label: "New arrivals", count: facets?.offers.isNew },
                  { key: "bestseller" as const, label: "Best sellers", count: facets?.offers.bestseller },
                ] as const
              ).map((item) => (
                <li key={item.key}>
                  <FilterCheckboxRow
                    label={item.label}
                    count={formatFacetCount(item.count)}
                    checked={draft[item.key]}
                    onChange={(checked) => onDraft({ ...draft, [item.key]: checked })}
                  />
                </li>
              ))}
            </ul>
          ) : null}
          {section === "price" ? (
            <ul className="space-y-2">
              <li>
                <label className="flex items-center gap-3 py-2">
                  <input
                    type="radio"
                    name="filter-price"
                    checked={draft.maxPrice === 300}
                    onChange={() => onDraft({ ...draft, maxPrice: 300 })}
                    className="h-4 w-4 shrink-0 accent-[#0a255d]"
                  />
                  <span className="mobile-filter-sheet__option min-w-0 flex-1 text-sm">Under QAR 300</span>
                  {formatFacetCount(facets?.priceUnder300) ? (
                    <span className="mobile-chrome-muted shrink-0 text-xs tabular-nums">
                      {formatFacetCount(facets?.priceUnder300)}
                    </span>
                  ) : null}
                </label>
              </li>
              <li>
                <label className="flex items-center gap-3 py-2">
                  <input
                    type="radio"
                    name="filter-price"
                    checked={draft.maxPrice == null}
                    onChange={() => onDraft({ ...draft, maxPrice: undefined })}
                    className="h-4 w-4 shrink-0 accent-[#0a255d]"
                  />
                  <span className="mobile-filter-sheet__option min-w-0 flex-1 text-sm">Any price</span>
                  {formatFacetCount(facets?.anyPrice ?? facets?.categoryAll) ? (
                    <span className="mobile-chrome-muted shrink-0 text-xs tabular-nums">
                      {formatFacetCount(facets?.anyPrice ?? facets?.categoryAll)}
                    </span>
                  ) : null}
                </label>
              </li>
            </ul>
          ) : null}
        </div>
      </div>

      <footer className="mobile-filter-sheet__footer flex items-center gap-3 border-t px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onApply}
          className="mobile-cart-cta w-full rounded-sm border-0 px-4 py-3 text-sm font-bold shadow-sm"
        >
          {flipkartSeeProductsLabel(resultCount)}
        </button>
      </footer>
    </div>
  );
}