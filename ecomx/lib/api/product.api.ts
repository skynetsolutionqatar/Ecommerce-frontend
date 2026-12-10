import { apiResourcePath } from "@/lib/api/path-segment";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";
import { sortMergedProducts } from "@/lib/store/product-list-query";
import type { PaginationMeta } from "@/types/api.types";
import type {
  ApiProduct,
  CreateProductPayload,
  ProductQueryParams,
  UpdateProductPayload,
} from "@/types/product.types";

export const productApi = {
  getAll: (params?: ProductQueryParams) =>
    apiGet<{ products: ApiProduct[] }>("/products", params as Record<string, unknown>),

  getById: (id: string) => apiGet<{ product: ApiProduct }>(apiResourcePath("/products", id)),

  getBySlug: (slug: string) =>
    apiGet<{ product: ApiProduct }>(apiResourcePath("/products/slug", slug)),

  getByCategory: (categoryId: string, params?: ProductQueryParams) =>
    apiGet<{ products: ApiProduct[] }>(
      apiResourcePath("/products/category", categoryId),
      params as Record<string, unknown>
    ),

  create: (payload: CreateProductPayload) =>
    apiPost<{ product: ApiProduct }>("/products/add", payload),

  update: (id: string, payload: UpdateProductPayload) =>
    apiPatch<{ product: ApiProduct }>(apiResourcePath("/products", id), payload),

  delete: (id: string) => apiDelete<{ product: ApiProduct }>(apiResourcePath("/products", id)),

  bulkStatus: (ids: string[], status: string) =>
    apiPatch<{ matched: number; updated: number; requested: number }>("/products/bulk/status", {
      ids,
      status,
    }),

  bulkDelete: (ids: string[]) =>
    apiPost<{ deleted: number; requested: number }>("/products/bulk/delete", { ids }),
};

export type ProductsResult = {
  products: ApiProduct[];
  pagination?: PaginationMeta;
};

export async function fetchProducts(params?: ProductQueryParams): Promise<ProductsResult> {
  const res = await productApi.getAll(params);
  return { products: res.data.products, pagination: res.pagination };
}

export async function fetchProduct(id: string): Promise<ApiProduct> {
  const res = await productApi.getById(id);
  return res.data.product;
}

export async function fetchProductBySlug(slug: string): Promise<ApiProduct> {
  const res = await productApi.getBySlug(slug);
  return res.data.product;
}

const MAX_CATALOG_PAGES = 40;

/** Walk pagination so tail catalog items are not dropped on page 1 only. */
export async function fetchProductsAllPages(params?: ProductQueryParams): Promise<ProductsResult> {
  const limit = params?.limit ?? 100;
  let page = 1;
  const products: ApiProduct[] = [];
  let pagination: PaginationMeta | undefined;

  for (;;) {
    const res = await fetchProducts({ ...params, page, limit });
    products.push(...res.products);
    pagination = res.pagination;
    if (!res.pagination?.hasNextPage) break;
    page += 1;
    if (page > MAX_CATALOG_PAGES) break;
  }

  return { products, pagination };
}

async function fetchProductsForScopeId(
  categoryId: string,
  base: ProductQueryParams,
  allPages: boolean
): Promise<ApiProduct[]> {
  const { page: _page, ...scopeBase } = base;
  const single = { ...scopeBase, categoryId };
  const result = allPages ? await fetchProductsAllPages(single) : await fetchProducts(single);
  return result.products;
}

/** Merge products per category id (exact API categoryId match only). */
export async function fetchProductsForCategoryScope(
  scopeIds: string[],
  params?: ProductQueryParams,
  allPages = false
): Promise<ProductsResult> {
  const uniqueScope = [...new Set(scopeIds.filter(Boolean))];
  const base: ProductQueryParams = { ...(params ?? {}) };

  if (uniqueScope.length === 0) {
    return allPages ? fetchProductsAllPages(base) : fetchProducts(base);
  }

  if (uniqueScope.length === 1) {
    const products = await fetchProductsForScopeId(uniqueScope[0], base, allPages);
    const sorted = sortMergedProducts(products, base);
    return {
      products: sorted,
      pagination: {
        total: sorted.length,
        page: 1,
        limit: sorted.length || (params?.limit ?? 100),
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  }

  const pages = await Promise.all(
    uniqueScope.map((categoryId) => fetchProductsForScopeId(categoryId, base, true))
  );
  const seen = new Set<string>();
  const products: ApiProduct[] = [];
  for (const chunk of pages) {
    for (const product of chunk) {
      if (seen.has(product._id)) continue;
      seen.add(product._id);
      products.push(product);
    }
  }
  const sorted = sortMergedProducts(products, base);
  return {
    products: sorted,
    pagination: {
      total: sorted.length,
      page: 1,
      limit: sorted.length || (params?.limit ?? 100),
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
}