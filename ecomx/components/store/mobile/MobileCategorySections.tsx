"use client";

import StoreImage from "@/components/StoreImage";
import StoreProductCard from "@/components/store/StoreProductCard";
import { resolveCategoryIcon } from "@/lib/store/category-icons";
import type { ApiCategory } from "@/types/category.types";
import type { ApiProduct } from "@/types/product.types";

export type CategoryTypeTile = { key: string; label: string };

const RAIL_WIDTH = "w-[92px] min-w-[92px]";

function CategoryVisual({ category, size = "md" }: { category: ApiCategory; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-11 w-11" : "h-12 w-12";
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white text-[#0a255d] ${box}`}
    >
      {category.image ? (
        <StoreImage src={category.image} alt="" className="h-full w-full object-contain p-1" />
      ) : (
        <span className="scale-90 [&_svg]:h-6 [&_svg]:w-6">{resolveCategoryIcon(category.name)}</span>
      )}
    </span>
  );
}

/** Flipkart-style L1 category rail (left) with icons. */
export function MobileCategoryLeftRail({
  departments,
  selectedId,
  loading,
  onSelect,
}: {
  departments: ApiCategory[];
  selectedId?: string;
  loading?: boolean;
  onSelect: (category: ApiCategory) => void;
}) {
  return (
    <nav
      className={`${RAIL_WIDTH} sticky top-0 shrink-0 self-start border-r border-gray-200 bg-[#f5f5f5]`}
      aria-label="Departments"
    >
      {loading
        ? [0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="mx-2 my-2 h-16 animate-pulse rounded-md bg-gray-200" />
          ))
        : departments.map((cat) => {
            const active = cat._id === selectedId;
            return (
              <button
                key={cat._id}
                type="button"
                onClick={() => onSelect(cat)}
                aria-current={active ? "true" : undefined}
                className={`flex w-full flex-col items-center gap-1.5 border-0 px-1.5 py-3 ${
                  active
                    ? "bg-white text-[#0a255d] shadow-[inset_3px_0_0_0_#0a255d]"
                    : "bg-transparent text-gray-700"
                }`}
              >
                <CategoryVisual category={cat} size="sm" />
                <span className="line-clamp-2 w-full text-center text-[10px] font-bold leading-[12px]">
                  {cat.name}
                </span>
              </button>
            );
          })}
    </nav>
  );
}

function ShopAllTile({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="col-span-2 flex items-center gap-3 rounded-lg border border-[#0a255d]/20 bg-[#0a255d]/5 px-3 py-2.5 text-left"
    >
      <span className="text-xs font-extrabold text-[#0a255d]">View all products →</span>
    </button>
  );
}

/** Right pane: subcategory image grid + filter rows (no product cards). */
export function MobileCategoryFilterPane({
  title,
  totalProducts,
  loading,
  subcategories,
  typeTiles,
  brands,
  onSubcategory,
  onType,
  onBrand,
  onShopAll,
}: {
  title: string;
  totalProducts?: number;
  loading?: boolean;
  subcategories: ApiCategory[];
  typeTiles: CategoryTypeTile[];
  brands: string[];
  onSubcategory: (category: ApiCategory) => void;
  onType: (tile: CategoryTypeTile) => void;
  onBrand: (brand: string) => void;
  onShopAll: () => void;
}) {
  const hasSubs = subcategories.length > 0;
  const hasTypes = typeTiles.length > 0;
  const hasBrands = !loading && brands.length > 0;

  return (
    <div className="min-w-0 flex-1 bg-white">
      <div className="border-b border-gray-100 px-3 py-2.5">
        <h2 className="text-sm font-extrabold text-gray-900">{title}</h2>
        {loading ? (
          <div className="mt-1 h-3 w-20 animate-pulse rounded bg-gray-200" />
        ) : totalProducts != null && totalProducts > 0 ? (
          <p className="mt-0.5 text-[11px] text-gray-500">{totalProducts} products</p>
        ) : null}
      </div>

      <div className="p-3">
        <ShopAllTile onClick={onShopAll} />

        {hasSubs ? (
          <>
            <p className="mb-2 mt-3 text-[10px] font-extrabold uppercase tracking-wide text-gray-500">
              Subcategories
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {subcategories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => onSubcategory(cat)}
                  className="flex flex-col items-center gap-1.5 border-0 bg-transparent p-0"
                >
                  <CategoryVisual category={cat} />
                  <span className="line-clamp-2 w-full text-center text-[10px] font-bold leading-[12px] text-gray-800">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : null}

        {hasTypes ? (
          <>
            <p className="mb-2 mt-4 text-[10px] font-extrabold uppercase tracking-wide text-gray-500">Shop by</p>
            <div className="flex flex-wrap gap-2">
              {typeTiles.map((tile) => (
                <button
                  key={tile.key}
                  type="button"
                  onClick={() => onType(tile)}
                  className="rounded-md border border-gray-200 bg-[#f8f9fb] px-3 py-2 text-[11px] font-bold text-gray-800"
                >
                  {tile.label}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {hasBrands ? (
          <>
            <p className="mb-2 mt-4 text-[10px] font-extrabold uppercase tracking-wide text-gray-500">Brand</p>
            <div className="flex flex-wrap gap-2">
              {brands.slice(0, 14).map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => onBrand(brand)}
                  className="max-w-full truncate rounded-md border border-gray-200 bg-white px-3 py-2 text-[11px] font-semibold text-gray-800"
                >
                  {brand}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {!loading && !hasSubs && !hasTypes && !hasBrands ? (
          <p className="py-6 text-center text-sm text-gray-600">No filters for this category yet.</p>
        ) : null}
      </div>
    </div>
  );
}

/** Right pane: products for the selected department (filters live on listing when needed). */
export function MobileCategoryProductPane({
  title,
  totalProducts,
  loading,
  isError,
  onRetry,
  products,
  onOpenFilters,
  onProductClick,
  onAddToCart,
  onWishlistToggle,
  isWishlisted,
}: {
  title: string;
  totalProducts?: number;
  loading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  products: ApiProduct[];
  onOpenFilters: () => void;
  onProductClick: (product: ApiProduct) => void;
  onAddToCart?: (product: ApiProduct) => void;
  onWishlistToggle?: (product: ApiProduct) => void;
  isWishlisted?: (id: string) => boolean;
}) {
  return (
    <div className="min-w-0 flex-1 bg-white">
      <div className="sticky top-0 z-[1] flex items-start justify-between gap-2 border-b border-gray-100 bg-white px-3 py-2.5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold text-gray-900">{title}</h2>
          {loading ? (
            <div className="mt-1 h-3 w-20 animate-pulse rounded bg-gray-200" />
          ) : totalProducts != null && totalProducts > 0 ? (
            <p className="mt-0.5 text-[11px] text-gray-500">{totalProducts} products</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onOpenFilters}
          className="shrink-0 rounded-md border border-gray-200 bg-[#f8f9fb] px-2.5 py-1.5 text-[11px] font-bold text-[#0a255d]"
        >
          Filter
        </button>
      </div>

      <div className="p-2">
        {loading ? (
          <div className="grid grid-cols-1 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-gray-200" />
            ))}
          </div>
        ) : isError ? (
          <div className="py-10 text-center">
            <p className="text-sm text-gray-700">Could not load products.</p>
            {onRetry ? (
              <button type="button" onClick={() => void onRetry()} className="mt-2 text-sm font-bold text-[#0a255d]">
                Retry
              </button>
            ) : null}
          </div>
        ) : products.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-600">No products in this category yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {products.map((product, index) => (
              <StoreProductCard
                key={product._id}
                product={product}
                index={index}
                onClick={() => onProductClick(product)}
                onAddToCart={onAddToCart ? () => onAddToCart(product) : undefined}
                onWishlistToggle={onWishlistToggle ? () => onWishlistToggle(product) : undefined}
                isWishlisted={isWishlisted?.(product._id)}
              />
            ))}
          </div>
        )}
        {!loading && products.length > 0 ? (
          <button
            type="button"
            onClick={onOpenFilters}
            className="mt-3 w-full rounded-lg border border-[#0a255d]/25 py-2.5 text-center text-xs font-extrabold text-[#0a255d]"
          >
            Filter & sort all in {title}
          </button>
        ) : null}
      </div>
    </div>
  );
}