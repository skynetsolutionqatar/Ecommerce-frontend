/** Mobile web app shell — matches ecommerce-mobile-app tab bar footprint (not PWA). */
/** Upper bound of tab bar body; layout uses CSS `--mobile-tab-bar-space` (clamp). */
/** ≈ pill (58) + deals overhang (26) + safe bottom — layout uses CSS vars. */
export const MOBILE_TAB_BAR_HEIGHT_PX = 92;
export const MOBILE_TAB_PILL_HEIGHT_PX = 58;
/** Raised Deals FAB — keep in sync with `globals.css` + native `TabBar.tsx` `DEALS_FAB`. */
export const MOBILE_TAB_DEALS_FAB_PX = 60;
export const MOBILE_TAB_DEALS_JUMP_PX = 8;
export const MOBILE_TAB_DEALS_OVERHANG_PX = 26;

export const MOBILE_TAB_HIDE_PREFIXES = ["/checkout", "/reset-password"] as const;

export function shopDealsUrl() {
  return "/shop?deals=1";
}

/** Phone layout only. Tablet and desktop start at the `md` breakpoint (768px). */
export function isPhoneViewport(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
}

/** iOS Safari / iPadOS — avoid URL-bar scroll tricks that shrink the visual viewport. */
export function isIosWebKit(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function shouldShowMobileTabBar(pathname: string): boolean {
  return !MOBILE_TAB_HIDE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/** Stack routes that use in-page back/home instead of the store header (matches native app). */
export function isMobileStackRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/product/") ||
    pathname.startsWith("/pages/") ||
    (pathname.startsWith("/orders/") && pathname !== "/orders")
  );
}

/** Store header is hidden on mobile where tab screens provide their own chrome (matches native tabs). */
export function shouldHideStoreHeaderOnMobile(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/shop" ||
    pathname === "/checkout" ||
    pathname === "/orders" ||
    pathname === "/account" ||
    pathname.startsWith("/account/") ||
    isMobileStackRoute(pathname)
  );
}

export function isMobileDealsTab(searchParams: URLSearchParams | null): boolean {
  return searchParams?.get("deals") === "1";
}

export function isMobileShopListingTab(searchParams: URLSearchParams | null): boolean {
  return searchParams?.get("listing") === "1";
}

/** Flipkart-style subcategory / shop-by / brand browse on Categories tab (listing uses full filters). */
export const SHOW_MOBILE_CATEGORY_BROWSE_FILTERS = false;

export { SHOW_SHOP_BRAND_FILTERS as SHOW_MOBILE_SHOP_BRAND_FILTERS } from "./shop-filters";

export function isMobileCategoriesTab(pathname: string, searchParams: URLSearchParams | null): boolean {
  if (pathname !== "/shop") return false;
  if (isMobileDealsTab(searchParams)) return false;
  if (isMobileShopListingTab(searchParams)) return false;
  return true;
}

export function isAccountRoute(pathname: string): boolean {
  return pathname === "/account" || pathname.startsWith("/account/");
}

/** Account uses the native-style shell (no store header) through `lg`. */
export function shouldHideHeaderOnAccount(pathname: string): boolean {
  return isAccountRoute(pathname);
}

export const MOBILE_SAFE_TOP = "pt-[max(8px,env(safe-area-inset-top))]";

/** Bottom inset for fixed tab bar + home indicator (iOS) — single application in MobileStoreTabBar. */
export const MOBILE_TAB_BAR_SAFE_BOTTOM =
  "max(10px, env(safe-area-inset-bottom, 0px))" as const;

/** Auth card/footer padding above home indicator when not using the tab bar. */
export const MOBILE_AUTH_SAFE_BOTTOM =
  "max(calc(12px + env(safe-area-inset-bottom, 0px)), 20px)" as const;