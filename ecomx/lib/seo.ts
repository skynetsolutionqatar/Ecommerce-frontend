import type { MetadataRoute } from "next";
import { AUTH_PATH, PRODUCT_STATUS, ROUTE_PREFIX } from "@/lib/Constant";
import { ROUTES } from "@/lib/routes";
import type { ApiContentPage } from "@/types/content-page.types";
import type { ApiProduct } from "@/types/product.types";

const PRODUCTION_STORE_URL = "https://store.skynetqatar.com";

/** Public origin used for absolute URLs in robots.txt and sitemap.xml. */
export function resolveSiteUrl(configured: string | undefined): string {
  return (configured?.trim() || PRODUCTION_STORE_URL).replace(/\/+$/, "");
}

type SitemapProduct = Pick<ApiProduct, "slug" | "status" | "updatedAt">;
type SitemapContentPage = Pick<ApiContentPage, "slug" | "isPublished" | "updatedAt">;

export function buildSitemap(
  siteUrl: string,
  products: SitemapProduct[],
  contentPages: SitemapContentPage[]
): MetadataRoute.Sitemap {
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (path: string, lastModified?: string) => {
    const url = `${siteUrl}${path}`;
    entries.set(url, lastModified ? { url, lastModified } : { url });
  };

  add(ROUTES.home);
  add(ROUTES.shop);
  // Renders built-in text even when the API has no cookie policy.
  add(ROUTES.cookiePolicy);

  for (const page of contentPages) {
    if (!page.slug || !page.isPublished) continue;
    add(ROUTES.page(encodeURIComponent(page.slug)), page.updatedAt);
  }

  for (const product of products) {
    if (!product.slug || product.status !== PRODUCT_STATUS.ACTIVE) continue;
    add(ROUTES.product(encodeURIComponent(product.slug)), product.updatedAt);
  }

  return [...entries.values()];
}

export function buildRobots(siteUrl: string): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ROUTES.home,
      disallow: [
        ROUTE_PREFIX.ADMIN,
        ROUTES.account,
        ROUTES.checkout,
        ROUTES.orders,
        AUTH_PATH.LOGIN,
        AUTH_PATH.REGISTER,
        AUTH_PATH.FORGOT_PASSWORD,
        AUTH_PATH.RESET_PASSWORD,
        "/auth/",
        "/api/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
