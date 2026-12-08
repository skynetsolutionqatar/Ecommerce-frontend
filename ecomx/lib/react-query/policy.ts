import type { QueryClient } from "@tanstack/react-query";

/** Catalog / storefront — aligns with backend HTTP cache TTL (~90–120s). */
export const STALE_CATALOG_MS = 120_000;

/** Home bundle config (hero, featured). */
export const STALE_STOREFRONT_MS = 120_000;

/** Admin list views — fresher than storefront. */
export const STALE_ADMIN_LIST_MS = 30_000;

/** User-specific lists (orders) — short stale; cleared on logout. */
export const STALE_USER_MS = 30_000;

/** Keep unused cache entries for 10 minutes (React Query v5 gcTime). */
export const GC_TIME_MS = 10 * 60_000;

/** Query roots that must not leak across users or sessions. */
const AUTHENTICATED_QUERY_ROOTS = new Set([
  "orders",
  "my-orders",
  "order",
  "my-order",
  "order-stats",
  "notifications",
  "customer-addresses",
  "customer-profile",
  "reviews",
  "dashboard",
  "report",
  "inventory",
  "customers",
  "customer",
  "coupons",
  "coupon",
  "guest-activity",
  "guest-visitors",
  "guest-timeline",
  "tenants",
  "tenant",
  "company",
  "content-pages",
  "content-page",
  "hero-sliders",
  "delivery-settings",
]);

export function clearAuthenticatedQueryCache(client: QueryClient) {
  client.removeQueries({
    predicate: (query) => {
      const root = query.queryKey[0];
      return typeof root === "string" && AUTHENTICATED_QUERY_ROOTS.has(root);
    },
  });
}