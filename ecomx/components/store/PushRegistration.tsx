"use client";

import { useFcmRegistration } from "@/hooks/useFcmRegistration";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import { isWebPushEnabled } from "@/lib/firebase/web-config";
import PushNotificationPrompt from "@/components/store/PushNotificationPrompt";

/** FCM token sync when logged in; prompt asks for permission on first visit. */
export default function PushRegistration() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const enabled = isWebPushEnabled();
  useFcmRegistration(enabled && isAuthenticated, isHydrated);
  return enabled ? <PushNotificationPrompt /> : null;
}