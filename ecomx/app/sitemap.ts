import type { MetadataRoute } from "next";
import { fetchContentPages } from "@/lib/api/content-page.api";
import { fetchProductsAllPages } from "@/lib/api/product.api";
import { API_CONFIG } from "@/lib/config";
import { PRODUCT_STATUS } from "@/lib/Constant";
import { buildSitemap, resolveSiteUrl } from "@/lib/seo";

/** Rebuild at most hourly so new products appear without a redeploy. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // An unreachable API must not fail the build: serve the fixed pages instead.
  const [products, contentPages] = await Promise.all([
    fetchProductsAllPages({ status: PRODUCT_STATUS.ACTIVE })
      .then((result) => result.products)
      .catch((error: unknown) => {
        console.error("sitemap: products unavailable", (error as Error).message);
        return [];
      }),
    fetchContentPages({ limit: 100 })
      .then((result) => result.contentPages)
      .catch((error: unknown) => {
        console.error("sitemap: content pages unavailable", (error as Error).message);
        return [];
      }),
  ]);

  return buildSitemap(resolveSiteUrl(API_CONFIG.clientUrl), products, contentPages);
}
