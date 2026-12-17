import {
  AUTH_PATH,
  isAdminRole,
  isDeveloperRole,
  isOwnerRole,
  isPlatformHubRole,
  ROUTE_PREFIX,
  sanitizeRedirectPath,
  STORAGE_KEYS,
} from "@/lib/Constant";

export { isAdminRole, isDeveloperRole, isOwnerRole, sanitizeRedirectPath };

function readOtpPhoneCountry(): "QA" | "IN" {
  return process.env.NEXT_PUBLIC_OTP_PHONE_COUNTRY?.trim().toUpperCase() === "IN"
    ? "IN"
    : "QA";
}

export const API_CONFIG = {
  // baseURL: process.env.NEXT_PUBLIC_API_URL ?? "https://api-skynet-ecommerce-store.onrender.com/api/v1",
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5050/api/v1",
  tenantId: process.env.NEXT_PUBLIC_TENANT_ID ?? "6a363c2f05587300d65b2720",
  tenantSlug: process.env.NEXT_PUBLIC_TENANT_SLUG ?? "skynet-qa",
  /** This deployment's public site URL (optional; API tenant clientUrl overrides when loaded). */
  clientUrl:
    process.env.NEXT_PUBLIC_CLIENT_URL?.replace(/\/$/, "") ??
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    "",
  googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
  /** When true, /admin is restricted to platform hub roles (developer / owner). */
  developerPortal: process.env.NEXT_PUBLIC_DEVELOPER_PORTAL === "true",
  /** Phone OTP on the storefront login modal. Set to "false" to hide it. */
  otpLoginEnabled: process.env.NEXT_PUBLIC_OTP_LOGIN_ENABLED !== "false",
  /** Default country in the phone OTP dropdown. */
  otpPhoneCountry: readOtpPhoneCountry(),
  /** Show India in email/password register phone dropdown (testing). Set false in production. */
  registerAllowIndiaPhone: process.env.NEXT_PUBLIC_REGISTER_ALLOW_INDIA === "true",
  /** Public MSG91 widget id. Required only when the widget has reCAPTCHA on. */
  msg91WidgetId: process.env.NEXT_PUBLIC_MSG91_WIDGET_ID?.trim() ?? "",
  /** Public MSG91 widget token (OTP → Token). Not the account auth key. */
  msg91Token: process.env.NEXT_PUBLIC_MSG91_TOKEN?.trim() ?? "",
} as const;

/** Who may open the admin panel in this frontend deployment. */
export function canAccessAdminPanel(role?: string): boolean {
  if (!role) return false;
  if (API_CONFIG.developerPortal) return isPlatformHubRole(role);
  return isAdminRole(role) || isPlatformHubRole(role);
}

export const ADMIN_ROUTES = {
  dashboard: `${ROUTE_PREFIX.ADMIN}/dashboard`,
  reports: `${ROUTE_PREFIX.ADMIN}/reports`,
  report: (type: string) => `${ROUTE_PREFIX.ADMIN}/reports/${type}`,
  products: `${ROUTE_PREFIX.ADMIN}/products`,
  productsBulk: `${ROUTE_PREFIX.ADMIN}/products/bulk`,
  product: (id: string) => `${ROUTE_PREFIX.ADMIN}/products/${id}`,
  orders: `${ROUTE_PREFIX.ADMIN}/orders`,
  order: (id: string) => `${ROUTE_PREFIX.ADMIN}/orders/${id}`,
  customers: `${ROUTE_PREFIX.ADMIN}/customers`,
  guestActivity: `${ROUTE_PREFIX.ADMIN}/guest-activity`,
  categories: `${ROUTE_PREFIX.ADMIN}/categories`,
  category: (id: string) => `${ROUTE_PREFIX.ADMIN}/categories/${id}`,
  inventory: `${ROUTE_PREFIX.ADMIN}/inventory`,
  inventoryUpdate: (productId: string) =>
    `${ROUTE_PREFIX.ADMIN}/inventory?update=${encodeURIComponent(productId)}`,
  inventoryProduct: (productId: string) => `${ROUTE_PREFIX.ADMIN}/inventory/${productId}`,
  coupons: `${ROUTE_PREFIX.ADMIN}/coupons`,
  coupon: (id: string) => `${ROUTE_PREFIX.ADMIN}/coupons/${id}`,
  reviews: `${ROUTE_PREFIX.ADMIN}/reviews`,
  review: (id: string) => `${ROUTE_PREFIX.ADMIN}/reviews/${id}`,
  customer: (id: string) => `${ROUTE_PREFIX.ADMIN}/customers/${id}`,
  tenants: `${ROUTE_PREFIX.ADMIN}/tenants`,
  tenant: (slug: string) => `${ROUTE_PREFIX.ADMIN}/tenants/${slug}`,
  tenantEdit: (slug: string) => `${ROUTE_PREFIX.ADMIN}/tenants/edit/${slug}`,
  company: `${ROUTE_PREFIX.ADMIN}/company`,
  delivery: `${ROUTE_PREFIX.ADMIN}/delivery-settings`,
  orderAlerts: `${ROUTE_PREFIX.ADMIN}/order-alerts`,
  faq: `${ROUTE_PREFIX.ADMIN}/faq`,
  terms: `${ROUTE_PREFIX.ADMIN}/terms-and-conditions`,
  cancellationPolicy: `${ROUTE_PREFIX.ADMIN}/cancellation-policy`,
  cookiePolicy: `${ROUTE_PREFIX.ADMIN}/cookie-policy`,
  heroSliders: `${ROUTE_PREFIX.ADMIN}/hero-sliders`,
  heroSlider: (id: string) => `${ROUTE_PREFIX.ADMIN}/hero-sliders/${id}`,
} as const;

export const AUTH_ROUTES = {
  login: AUTH_PATH.LOGIN,
  register: AUTH_PATH.REGISTER,
  forgotPassword: AUTH_PATH.FORGOT_PASSWORD,
  resetPassword: AUTH_PATH.RESET_PASSWORD,
} as const;

export const TOKEN_KEYS = {
  access: STORAGE_KEYS.ACCESS_TOKEN,
  refresh: STORAGE_KEYS.REFRESH_TOKEN,
} as const;

/** Resolve where to send the user after login/register. Pass `null` to skip redirect (e.g. store modal). */
export function getPostAuthRedirect(
  role: string | undefined,
  redirectTo?: string | null
): string | null {
  if (redirectTo === null) return null;

  const fallback = canAccessAdminPanel(role) ? ADMIN_ROUTES.dashboard : "/";
  if (redirectTo) return sanitizeRedirectPath(redirectTo, fallback);
  return fallback;
}
