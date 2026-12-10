"use client";

import { useEffect, useRef } from "react";
import { isWebPushEnabled } from "@/lib/firebase/web-config";
import {
  getNotificationPermission,
  registerWebPushNotifications,
  syncWebPushToken,
} from "@/lib/firebase/register-push";

/**
 * Keeps FCM token in sync with the API (rotation, tab restore, after failed CORS save).
 */
export function useFcmRegistration(
  isAuthenticated: boolean,
  isAuthHydrated: boolean
) {
  const synced = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !isAuthHydrated || !isWebPushEnabled()) return;
    if (typeof window === "undefined") return;
    if (getNotificationPermission() !== "granted") return;

    if (!synced.current) {
      synced.current = true;
      void registerWebPushNotifications({ requestPermission: false, silent: true });
    }

    let lastSyncAt = 0;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (getNotificationPermission() !== "granted") return;
      const now = Date.now();
      if (now - lastSyncAt < 1500) return;
      lastSyncAt = now;
      void syncWebPushToken();
    };

    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isAuthenticated, isAuthHydrated]);
}