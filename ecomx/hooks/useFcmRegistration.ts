"use client";

import { useEffect } from "react";
import { isWebPushEnabled } from "@/lib/firebase/web-config";
import { getNotificationPermission, registerWebPushNotifications } from "@/lib/firebase/register-push";

/**
 * When permission was already granted (e.g. earlier visit), register silently after login.
 * First-time prompt is handled by PushNotificationPrompt (user gesture).
 */
export function useFcmRegistration(
  isAuthenticated: boolean,
  isAuthHydrated: boolean
) {
  useEffect(() => {
    if (!isAuthenticated || !isAuthHydrated || !isWebPushEnabled()) return;
    if (typeof window === "undefined") return;
    if (getNotificationPermission() !== "granted") return;

    void registerWebPushNotifications();
  }, [isAuthenticated, isAuthHydrated]);
}