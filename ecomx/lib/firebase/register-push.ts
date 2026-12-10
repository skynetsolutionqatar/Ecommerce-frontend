"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type Messaging,
} from "firebase/messaging";
import { customerApi } from "@/lib/api/customer.api";
import {
  getFirebaseVapidKey,
  getFirebaseWebConfig,
  isWebPushEnabled,
} from "@/lib/firebase/web-config";

export const PUSH_DEVICE_REGISTERED_KEY = "skynet_push_device_registered";
export const PUSH_FCM_TOKEN_KEY = "skynet_push_fcm_token";
export const PUSH_STATUS_EVENT = "skynet-push-status-change";

let foregroundListenerBound = false;
let registerInFlight: Promise<PushRegisterResult> | null = null;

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

function readForegroundPushCopy(payload: {
  notification?: { title?: string; body?: string };
  data?: Record<string, string | undefined>;
}): { title: string; body: string } {
  const data = payload.data ?? {};
  const title =
    (typeof data.title === "string" && data.title.trim()) ||
    payload.notification?.title?.trim() ||
    "Order update";
  const body =
    (typeof data.body === "string" && data.body.trim()) ||
    payload.notification?.body?.trim() ||
    "";
  return { title, body };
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
      const { title, body } = readForegroundPushCopy(payload);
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

async function getPushServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  let registration = registrations.find((r) =>
    r.active?.scriptURL?.includes("firebase-messaging-sw.js")
  );
  if (!registration) {
    registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/",
    });
  } else {
    await registration.update().catch(() => {});
  }
  await navigator.serviceWorker.ready;
  return registration;
}

async function unsubscribePushManager(registration: ServiceWorkerRegistration): Promise<void> {
  try {
    const sub = await registration.pushManager.getSubscription();
    if (sub) await sub.unsubscribe();
  } catch {
    /* ignore */
  }
}

async function obtainFcmToken(
  messaging: Messaging,
  vapidKey: string,
  registration: ServiceWorkerRegistration,
  logErrors: boolean
): Promise<string | null> {
  const opts = { vapidKey, serviceWorkerRegistration: registration };

  const tryGet = async (): Promise<string | null> => {
    try {
      const t = await getToken(messaging, opts);
      return t || null;
    } catch (err) {
      if (logErrors) console.warn("[Push] getToken failed:", err);
      return null;
    }
  };

  const first = await tryGet();
  if (first) return first;

  await deleteToken(messaging).catch(() => {});
  await unsubscribePushManager(registration);

  return tryGet();
}

export type PushRegisterResult =
  | "registered"
  | "disabled"
  | "unsupported"
  | "denied"
  | "dismissed"
  | "error";

/** Re-register FCM token with API when permission already granted (token rotation / failed first save). */
export async function syncWebPushToken(): Promise<PushRegisterResult> {
  return registerWebPushNotifications({ requestPermission: false, silent: true });
}

/**
 * Request notification permission (call from a user click when possible), obtain FCM token, register with API.
 */
export async function registerWebPushNotifications(options?: {
  requestPermission?: boolean;
  silent?: boolean;
}): Promise<PushRegisterResult> {
  if (registerInFlight) return registerInFlight;
  registerInFlight = registerWebPushNotificationsOnce(options).finally(() => {
    registerInFlight = null;
  });
  return registerInFlight;
}

async function registerWebPushNotificationsOnce(options?: {
  requestPermission?: boolean;
  silent?: boolean;
}): Promise<PushRegisterResult> {
  const requestPermission = options?.requestPermission !== false;
  const silent = options?.silent === true;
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

    const permission = Notification.permission;
    if (permission !== "granted") {
      if (!requestPermission) return permission === "denied" ? "denied" : "dismissed";
      const next = await Notification.requestPermission();
      if (next !== "granted") {
        console.info("[Push] Notification permission:", next);
        return next === "denied" ? "denied" : "dismissed";
      }
    }

    const registration = await getPushServiceWorkerRegistration();

    const messaging: Messaging = getMessaging(app);
    const token = await obtainFcmToken(messaging, vapidKey, registration, !silent);

    if (!token) {
      if (!silent) {
        console.warn("[Push] getToken returned empty — check VAPID key and service worker.");
      }
      return "error";
    }

    const previous =
      typeof localStorage !== "undefined" ? localStorage.getItem(PUSH_FCM_TOKEN_KEY) : null;

    await customerApi.registerFcmToken({ token, platform: "web" });
    if (!silent) console.info("[Push] Device token registered with API.");
    try {
      localStorage.setItem(PUSH_FCM_TOKEN_KEY, token);
    } catch {
      /* ignore */
    }
    if (previous && previous !== token) {
      try {
        await customerApi.removeFcmToken(previous);
      } catch {
        /* ignore */
      }
    }
    markPushDeviceRegistered(true);
    await ensureForegroundPushListener();

    return "registered";
  } catch (err) {
    if (!silent) console.warn("[Push] Registration failed:", err);
    markPushDeviceRegistered(false);
    return "error";
  }
}

export async function unregisterWebPushNotifications(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  let token: string | null = null;
  try {
    token = localStorage.getItem(PUSH_FCM_TOKEN_KEY);
  } catch {
    /* ignore */
  }

  if (token) {
    try {
      await customerApi.removeFcmToken(token);
    } catch (err) {
      console.warn("[Push] API unregister failed:", err);
    }
  }

  try {
    if (isWebPushEnabled()) {
      const supported = await isSupported();
      const app = getOrInitApp();
      const registration = await navigator.serviceWorker.getRegistration("/");
      if (registration) {
        await unsubscribePushManager(registration);
      }
      if (supported && app) {
        const messaging = getMessaging(app);
        await deleteToken(messaging).catch(() => {});
      }
    }
  } catch {
    /* ignore */
  }

  try {
    localStorage.removeItem(PUSH_FCM_TOKEN_KEY);
  } catch {
    /* ignore */
  }
  markPushDeviceRegistered(false);
  return true;
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return "unsupported";
  }
  return Notification.permission;
}