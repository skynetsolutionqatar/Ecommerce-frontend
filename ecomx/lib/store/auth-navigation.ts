import { AUTH_ROUTES, sanitizeRedirectPath } from "@/lib/config";
import { ROUTES } from "@/lib/routes";

/** Current storefront path for post-auth redirect (client-only). */
export function getAuthReturnPath(fallback: string = ROUTES.account): string {
  if (typeof window === "undefined") return fallback;
  return sanitizeRedirectPath(
    `${window.location.pathname}${window.location.search}`,
    fallback
  );
}

export function authLoginHref(returnPath?: string): string {
  const redirect = returnPath ?? getAuthReturnPath();
  return `${AUTH_ROUTES.login}?redirect=${encodeURIComponent(redirect)}`;
}

export function authRegisterHref(returnPath?: string): string {
  const redirect = returnPath ?? getAuthReturnPath();
  return `${AUTH_ROUTES.register}?redirect=${encodeURIComponent(redirect)}`;
}