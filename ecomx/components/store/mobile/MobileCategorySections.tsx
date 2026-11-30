"use client";

import StoreImage from "@/components/StoreImage";
import { apiProductImage } from "@/lib/store/api-product-display";
import { productImageSurfaceClass } from "@/lib/store/product-image-utils";
import { formatPrice } from "@/lib/utils";
import type { ApiCategory } from "@/types/category.types";
import type { ApiProduct } from "@/types/product.types";

export type CategoryTypeTile = { key: string; label: string };

const SCROLL_ROW =
  "flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/** Department switcher — replaces the hidden left icon rail. */
export function MobileCategoryDepartmentTabs({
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
  if (!loading && !departments.length) return null;

  return (
    <div className="shrink-0 border-b border-gray-200 bg-white px-3.5 py-2.5">
      <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-gray-500">Departments</p>
      <div className={SCROLL_ROW}>
        <div className="flex w-max gap-2 pr-1">
          {loading
            ? [0, 1, 2, 3].map((i) => (
                <div key={i} className="h-9 w-20 shrink-0 animate-pulse rounded-full bg-gray-100" />
              ))
            : departments.map((cat) => {
                const active = cat._id === selectedId;
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => onSelect(cat)}
                    aria-current={active ? "true" : undefined}
                    className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold shadow-sm transition ${
                      active
                        ? "border-[#0a255d] bg-[#0a255d] text-white"
                        : "border-gray-200 bg-white text-gray-800"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
        </div>
      </div>
    </div>
  );
}

/** Shop by type + top brands in a compact left sidebar beside products. */
export function MobileCategoryShopSidebar({
  typeTiles,
  brands,
  loading,
  onType,
  onBrand,
}: {
  typeTiles: CategoryTypeTile[];
  brands: string[];
  loading?: boolean;
  onType: (tile: CategoryTypeTile) => void;
  onBrand: (brand: string) => void;
}) {
  const hasTypes = typeTiles.length > 0;
  const hasBrands = loading || brands.length > 0;
  if (!hasTypes && !hasBrands) return null;

  return (
    <aside
      className="w-[96px] shrink-0 self-stretch border-r border-gray-200 pr-2"
      aria-label="Shop by type and brand"
    >
      {hasTypes ? (
        <div className="mb-3">
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wide text-gray-500">Type</p>
          <ul className="flex flex-col gap-1.5">
            {typeTiles.map((tile) => (
              <li key={tile.key}>
                <button
                  type="button"
                  onClick={() => onType(tile)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-1.5 py-2 text-center text-[10px] font-bold leading-[13px] text-gray-800 active:border-[#0a255d] active:bg-[#0a255d] active:text-white"
                >
                  {tile.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {hasBrands ? (
        <div>
          <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-gray-500">Brands</p>
          <ul className="flex flex-col gap-1.5 pb-1">
            {loading
              ? [0, 1, 2].map((i) => (
                  <li key={i} className="h-9 animate-pulse rounded-lg bg-gray-200" />
                ))
              : brands.map((brand) => (
                  <li key={brand}>
                    <button
                      type="button"
                      onClick={() => onBrand(brand)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-1.5 py-2 text-center text-[10px] font-bold leading-[13px] text-gray-800"
                    >
                      <span className="line-clamp-2">{brand}</span>
                    </button>
                  </li>
                ))}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}

/** Compact product rows below filters. */
export function MobileCategoryPopularSection({
  products,
  loading,
  showViewAll,
  onViewAll,
  onProduct,
}: {
  products: ApiProduct[];
  loading?: boolean;
  showViewAll?: boolean;
  onViewAll: () => void;
  onProduct: (product: ApiProduct) => void;
}) {
  if (!loading && !products.length) return null;

  return (
    <section className="min-w-0 w-full">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-gray-900">Popular right now</h3>
        {showViewAll ? (
          <button
            type="button"
            onClick={onViewAll}
            className="shrink-0 border-0 bg-transparent text-xs font-bold text-[#0a255d]"
          >
            View all
          </button>
        ) : null}
      </div>
      {loading
        ? [0, 1, 2].map((i) => (
            <div key={i} className="mb-2 h-[76px] animate-pulse rounded-[18px] bg-gray-200" />
          ))
        : products.map((product) => (
            <button
              key={product._id}
              type="button"
              onClick={() => onProduct(product)}
              className="mb-2 flex w-full gap-2.5 rounded-[18px] border border-gray-200 bg-white p-2 text-left"
            >
              <div className={`h-12 w-12 shrink-0 rounded-lg p-0.5 ${productImageSurfaceClass}`}>
                {apiProductImage(product) ? (
                  <StoreImage
                    src={apiProductImage(product)!}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[12px] font-semibold leading-[15px] text-gray-900">
                  {product.name}
                </p>
                <p className="mt-0.5 text-[13px] font-extrabold text-gray-900">{formatPrice(product.price)}</p>
              </div>
            </button>
          ))}
    </section>
  );
}