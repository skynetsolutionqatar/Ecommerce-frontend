"use client";

import dynamic from "next/dynamic";
import type { ApiProduct, ProductQueryParams } from "@/types/product.types";

const ProductImageFinder = dynamic(() => import("./ProductImageFinder"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/20 text-sm text-slate-600">
      Loading image finder...
    </div>
  ),
});

export default function ProductImageFinderLoader({
  product,
  filters,
  onClose,
  onProductChange,
}: {
  product: ApiProduct;
  filters?: ProductQueryParams;
  onClose: () => void;
  onProductChange?: (product: ApiProduct) => void;
}) {
  return (
    <ProductImageFinder
      product={product}
      filters={filters}
      onClose={onClose}
      onProductChange={onProductChange}
    />
  );
}
