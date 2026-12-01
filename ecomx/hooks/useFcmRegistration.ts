"use client";

import { useEffect, useRef } from "react";
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getMessaging, getToken, isSupported, onMessage, type Messaging } from "firebase/messaging";
import { customerApi } from "@/lib/api/customer.api";
import {
  getFirebaseVapidKey,
  getFirebaseWebConfig,
  isWebPushEnabled,
} from "@/lib/firebase/web-config";
import { showSuccess } from "@/lib/toast";

function getOrInitApp(): FirebaseApp | null {
  const config = getFirebaseWebConfig();
  if (!config) return null;
  const existing = getApps();
  if (existing.length) return existing[0];
  return initializeApp(config);
}

/**
 * After login: request permission, register FCM token with the API.
 * Requires Firebase web config + VAPID key and backend FIREBASE_SERVICE_ACCOUNT_PATH.
 */
export function useFcmRegistration(isAuthenticated: boolean) {
  const started = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !isWebPushEnabled() || started.current) return;
    if (typeof window === "undefined") return;

    started.current = true;

    const run = async () => {
      try {
        const supported = await isSupported();
        if (!supported) {
          console.info("[Push] FCM is not supported in this browser.");
          return;
        }

        const app = getOrInitApp();
        const vapidKey = getFirebaseVapidKey();
        if (!app || !vapidKey) return;

        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          console.info("[Push] Notification permission not granted.");
          return;
        }

        const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
          scope: "/",
        });
        await navigator.serviceWorker.ready;

        const messaging: Messaging = getMessaging(app);
        const token = await getToken(messaging, {
          vapidKey,
          serviceWorkerRegistration: registration,
        });

        if (!token) {
          console.warn("[Push] getToken returned empty — check VAPID key and service worker.");
          return;
        }

        await customerApi.registerFcmToken({ token, platform: "web" });
        console.info("[Push] Device token registered with API.");

        onMessage(messaging, (payload) => {
          const title = payload.notification?.title ?? "Order update";
          const body = payload.notification?.body ?? "";
          showSuccess(body ? `${title}: ${body}` : title);
        });
      } catch (err) {
        console.warn("[Push] Registration failed:", err);
      }
    };

    void run();
  }, [isAuthenticated]);
}