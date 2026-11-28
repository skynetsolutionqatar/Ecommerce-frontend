import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { ROUTES } from "@/lib/routes";

/** Back when browser history exists; otherwise go home (matches ecommerce-mobile-app). */
export function backOrHome(router: AppRouterInstance) {
  if (typeof window !== "undefined" && window.history.length > 1) {
    router.back();
    return;
  }
  router.push(ROUTES.home);
}