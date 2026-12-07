"use client";

import { useCallback, useEffect, useState } from "react";
import { isWebPushEnabled } from "@/lib/firebase/web-config";
import {
  PUSH_STATUS_EVENT,
  getNotificationPermission,
  isPushDeviceRegisteredLocally,
  registerWebPushNotifications,
  unregisterWebPushNotifications,
  type PushRegisterResult,
} from "@/lib/firebase/register-push";

export type WebPushUiStatus =
  | "unconfigured"
  | "unsupported"
  | "blocked"
  | "off"
  | "on"
  | "sync";

export function resolveWebPushUiStatus(
  configured: boolean,
  permission: NotificationPermission | "unsupported",
  deviceRegistered: boolean
): WebPushUiStatus {
  if (!configured) return "unconfigured";
  if (permission === "unsupported") return "unsupported";
  if (permission === "denied") return "blocked";
  if (permission === "granted" && deviceRegistered) return "on";
  if (permission === "granted" && !deviceRegistered) return "sync";
  return "off";
}

export function webPushStatusLabel(status: WebPushUiStatus): string {
  switch (status) {
    case "on":
      return "On";
    case "off":
      return "Off";
    case "blocked":
      return "Blocked";
    case "sync":
      return "Turn on";
    case "unsupported":
      return "Not supported";
    case "unconfigured":
      return "Unavailable";
    default:
      return "Off";
  }
}

export function webPushStatusHint(status: WebPushUiStatus): string | undefined {
  switch (status) {
    case "off":
    case "sync":
      return "Enable";
    case "blocked":
      return "Fix in browser";
    default:
      return undefined;
  }
}

export function useWebPushStatus() {
  const configured = isWebPushEnabled();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    "default"
  );
  const [deviceRegistered, setDeviceRegistered] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    setPermission(getNotificationPermission());
    setDeviceRegistered(isPushDeviceRegisteredLocally());
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(PUSH_STATUS_EVENT, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener(PUSH_STATUS_EVENT, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  const status = resolveWebPushUiStatus(configured, permission, deviceRegistered);
  const label = webPushStatusLabel(status);
  const hint = webPushStatusHint(status);

  const enablePush = useCallback(
    async (options?: { silent?: boolean; requestPermission?: boolean }): Promise<PushRegisterResult> => {
      if (busy) return "error";
      setBusy(true);
      try {
        const result = await registerWebPushNotifications({
          silent: options?.silent === true,
          requestPermission: options?.requestPermission !== false,
        });
        refresh();
        return result;
      } finally {
        setBusy(false);
      }
    },
    [busy, refresh]
  );

  const disablePush = useCallback(async (): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    try {
      const ok = await unregisterWebPushNotifications();
      refresh();
      return ok;
    } finally {
      setBusy(false);
    }
  }, [busy, refresh]);

  return {
    configured,
    permission,
    deviceRegistered,
    status,
    label,
    hint,
    busy,
    refresh,
    enablePush,
    disablePush,
  };
}