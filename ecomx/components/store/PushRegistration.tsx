"use client";

import { useFcmRegistration } from "@/hooks/useFcmRegistration";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import { isWebPushEnabled } from "@/lib/firebase/web-config";

/** No UI — enables FCM when the shopper (or admin) is logged in on the storefront. */
export default function PushRegistration() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const enabled = isWebPushEnabled();
  useFcmRegistration(enabled && isAuthenticated);
  return null;
}