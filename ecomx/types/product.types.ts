import type { PaginationParams } from "@/types/api.types";
import type { ProductStatus } from "@/lib/Constant";

export type { ProductStatus };

/** Populated category reference from backend `.populate("categoryId")`. */
export interface ApiCategoryRef {
  _id: string;
  name: string;
  slug: string;
}

export interface ProductVariant {
  name: string;
  value: string;
  price?: number;
  sku?: string;
  stock?: number;
  image?: string;
}

export interface ProductColor {
  name?: string;
  hex?: string;
}

export interface ProductDimensions {
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
}

/** Product document shape from SKYNET ECOMMERCE B backend. */
export interface ApiProduct {
  _id: string;
  tenantId: string;
  name: string;
  slug: string;
  sku?: string;
  barcode?: string;
  shortDescription?: string;
  description?: string;
  categoryId?: string | ApiCategoryRef;
  tags?: string[];
  brand?: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  taxPercent?: number;
  badge?: string;
  badgeColor?: string;
  isNew?: boolean;
  isBestSeller?: boolean;
  colors?: ProductColor[];
  displaySizes?: string[];
  images?: string[];
  thumbnail?: string;
  hasVariants?: boolean;
  variants?: ProductVariant[];
  stock?: number;
  lowStockAlert?: number;
  trackInventory?: boolean;
  isFreeShipping?: boolean;
  dimensions?: ProductDimensions;
  status: ProductStatus;
  /** Set when created via admin Excel bulk import */
  bulkImported?: boolean;
  isFeatured?: boolean;
  /** Position in the /shop default order (lower first); null/absent = not positioned. */
  displayOrder?: number | null;
  isDigital?: boolean;
  quoteOnly?: boolean;
  details?: { label: string; value: string }[];
  totalSold?: number;
  averageRating?: number;
  reviewCount?: number;
  isLowStock?: boolean;
  isInStock?: boolean;
  discountPercent?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductQueryParams extends PaginationParams {
  categoryId?: string;
  status?: ProductStatus | "all";
  /** Backend accepts string `"true"` / `"false"` via toQueryParams */
  bulkImported?: boolean;
  imageStatus?: "missing" | "partial" | "complete";
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  maxRating?: number;
  /** Backend accepts only the string `"true"` */
  inStock?: boolean;
  isFeatured?: boolean;
  isNew?: boolean;
  isBestSeller?: boolean;
  isDigital?: boolean;
  hasVariants?: boolean;
  isFreeShipping?: boolean;
  trackInventory?: boolean;
  hasDiscount?: boolean;
  brand?: string;
  sku?: string;
  tags?: string | string[];
  sortBy?: "price" | "name" | "createdAt" | "totalSold" | "averageRating" | "displayOrder";
  /** Catalog text search (backend query param). */
  search?: string;
}

/** POST /products/add body — keys match backend model + validation. */
export interface CreateProductPayload {
  name: string;
  slug: string;
  categoryId: string;
  price: number;
  sku?: string;
  barcode?: string;
  shortDescription?: string;
  description?: string;
  tags?: string[];
  brand?: string;
  compareAtPrice?: number;
  costPrice?: number;
  taxPercent?: number;
  badge?: string;
  badgeColor?: string;
  isNew?: boolean;
  isBestSeller?: boolean;
  colors?: ProductColor[];
  displaySizes?: string[];
  images?: string[];
  thumbnail?: string;
  hasVariants?: boolean;
  variants?: ProductVariant[];
  stock?: number;
  lowStockAlert?: number;
  trackInventory?: boolean;
  isFreeShipping?: boolean;
  dimensions?: ProductDimensions;
  status?: ProductStatus;
  isFeatured?: boolean;
  /** Position in the /shop default order (lower first); null/absent = not positioned. */
  displayOrder?: number | null;
  isDigital?: boolean;
  quoteOnly?: boolean;
  details?: { label: string; value: string }[];
}

export type UpdateProductPayload = Partial<CreateProductPayload>;
