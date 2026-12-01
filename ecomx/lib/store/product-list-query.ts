import type { ApiProduct } from "@/types/product.types";
import type { ProductQueryParams } from "@/types/product.types";

/** Sort-only API fields — never mix with offer filters (isNew, isBestSeller, hasDiscount). */
export function sortParamsOnly(
  sortBy: ProductQueryParams["sortBy"],
  sortOrder: ProductQueryParams["sortOrder"]
): Pick<ProductQueryParams, "sortBy" | "sortOrder"> {
  return { sortBy, sortOrder };
}

export function sortMergedProducts(
  products: ApiProduct[],
  params?: ProductQueryParams
): ApiProduct[] {
  const list = [...products];
  const sortBy = params?.sortBy ?? "createdAt";
  const dir = params?.sortOrder === "asc" ? 1 : -1;

  list.sort((a, b) => {
    switch (sortBy) {
      case "price":
        return (a.price - b.price) * dir;
      case "averageRating":
        return ((a.averageRating ?? 0) - (b.averageRating ?? 0)) * dir;
      case "totalSold":
        return ((a.totalSold ?? 0) - (b.totalSold ?? 0)) * dir;
      case "name":
        return a.name.localeCompare(b.name) * dir;
      case "createdAt":
      default: {
        const at = a.createdAt ? Date.parse(a.createdAt) : 0;
        const bt = b.createdAt ? Date.parse(b.createdAt) : 0;
        return (at - bt) * dir;
      }
    }
  });

  return list;
}