"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getMessaging, getToken, isSupported, onMessage, type Messaging } from "firebase/messaging";
import { customerApi } from "@/lib/api/customer.api";
import {
  getFirebaseVapidKey,
  getFirebaseWebConfig,
  isWebPushEnabled,
} from "@/lib/firebase/web-config";

export const PUSH_DEVICE_REGISTERED_KEY = "skynet_push_device_registered";
export const PUSH_STATUS_EVENT = "skynet-push-status-change";

let foregroundListenerBound = false;

function emitPushStatusChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PUSH_STATUS_EVENT));
}

export function markPushDeviceRegistered(registered: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (registered) {
      localStorage.setItem(PUSH_DEVICE_REGISTERED_KEY, "1");
    } else {
      localStorage.removeItem(PUSH_DEVICE_REGISTERED_KEY);
    }
  } catch {
    /* ignore */
  }
  emitPushStatusChange();
}

export function isPushDeviceRegisteredLocally(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(PUSH_DEVICE_REGISTERED_KEY) === "1";
  } catch {
    return false;
  }
}

/** In-app toast when a push arrives while the tab is open (customer storefront). */
export async function ensureForegroundPushListener(): Promise<void> {
  if (!isWebPushEnabled() || foregroundListenerBound) return;
  try {
    const supported = await isSupported();
    if (!supported) return;
    const app = getOrInitApp();
    if (!app) return;
    const messaging: Messaging = getMessaging(app);
    foregroundListenerBound = true;
    onMessage(messaging, (payload) => {
      const title = payload.notification?.title ?? "Order update";
      const body = payload.notification?.body ?? "";
      void import("@/lib/toast").then(({ showSuccess }) =>
        showSuccess(body ? `${title}: ${body}` : title)
      );
    });
  } catch {
    foregroundListenerBound = false;
  }
}

function getOrInitApp(): FirebaseApp | null {
  const config = getFirebaseWebConfig();
  if (!config) return null;
  const existing = getApps();
  if (existing.length) return existing[0];
  return initializeApp(config);
}

export type PushRegisterResult =
  | "registered"
  | "disabled"
  | "unsupported"
  | "denied"
  | "dismissed"
  | "error";

/**
 * Request notification permission (call from a user click when possible), obtain FCM token, register with API.
 */
export async function registerWebPushNotifications(): Promise<PushRegisterResult> {
  if (typeof window === "undefined") return "error";
  if (!isWebPushEnabled()) {
    console.info(
      "[Push] Disabled — set NEXT_PUBLIC_FIREBASE_* and NEXT_PUBLIC_FIREBASE_VAPID_KEY in .env.local, then restart dev."
    );
    return "disabled";
  }

  try {
    const supported = await isSupported();
    if (!supported) {
      console.info("[Push] FCM is not supported in this browser.");
      return "unsupported";
    }

    const app = getOrInitApp();
    const vapidKey = getFirebaseVapidKey();
    if (!app || !vapidKey) return "disabled";

    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission !== "granted") {
      console.info("[Push] Notification permission:", permission);
      return permission === "denied" ? "denied" : "dismissed";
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
      return "error";
    }

    await customerApi.registerFcmToken({ token, platform: "web" });
    console.info("[Push] Device token registered with API.");
    markPushDeviceRegistered(true);
    await ensureForegroundPushListener();

    return "registered";
  } catch (err) {
    console.warn("[Push] Registration failed:", err);
    return "error";
  }
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return "unsupported";
  }
  return Notification.permission;
}