"use client";

import { Bell, Loader2 } from "lucide-react";
import { useWebPushStatus } from "@/hooks/useWebPushStatus";
import { webPushUnsupportedHint } from "@/lib/firebase/push-platform-hints";
import { showError, showSuccess } from "@/lib/toast";

export default function OrderPushSettingsPanel({ dense = false }: { dense?: boolean }) {
  const { status, label, busy, enablePush, disablePush } = useWebPushStatus();
  const enabled = status === "on";

  const onToggle = async () => {
    if (busy) return;
    if (enabled) {
      await disablePush();
      showSuccess("Order notifications turned off on this device.");
      return;
    }
    const result = await enablePush();
    if (result === "registered") {
      showSuccess("Order notifications are on for this device.");
      return;
    }
    if (result === "denied") {
      showError("Allow notifications in your browser site settings, then try again.");
    } else if (result === "unsupported") {
      showError(webPushUnsupportedHint() ?? "This browser does not support web push.");
    } else if (result === "disabled") {
      showError("Push is not configured on this store yet.");
    } else if (result === "dismissed") {
      showError("Notification permission was not granted. Try again.");
    } else if (result === "error") {
      showError(
        "Could not enable notifications. Check your connection, stay signed in, then try again."
      );
    }
  };

  const statusNote =
    status === "blocked"
      ? "Blocked in browser settings — allow notifications for this site, then turn on below."
      : status === "sync"
        ? "Browser allows alerts — turn on to register this device again."
        : status === "unsupported"
          ? webPushUnsupportedHint() ?? "Use Chrome or Edge on desktop/Android for alerts."
          : status === "unconfigured"
            ? "The store has not finished push setup."
            : "Each browser window (normal or private) needs its own setting on this device.";

  return (
    <div className={dense ? "p-4" : "px-4 py-5 sm:px-5"}>
      <div className="flex items-start justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/80 p-3">
        <div className="flex min-w-0 gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0a255d] shadow-sm">
            <Bell className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">Push on this device</p>
            <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{statusNote}</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={busy || status === "unconfigured" || status === "unsupported"}
          onClick={() => void onToggle()}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
            enabled ? "bg-emerald-500" : "bg-gray-300"
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
              enabled ? "left-[22px]" : "left-0.5"
            }`}
          />
          {busy ? (
            <Loader2 className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 animate-spin text-gray-600" />
          ) : null}
        </button>
      </div>

      <p className="mt-2 text-right text-[11px] font-semibold text-gray-500">Status: {label}</p>
    </div>
  );
}