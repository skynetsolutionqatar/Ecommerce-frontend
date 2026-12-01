"use client";

import { Bell, Loader2 } from "lucide-react";
import { useWebPushStatus } from "@/hooks/useWebPushStatus";
import { showError, showSuccess } from "@/lib/toast";

export default function OrderPushSettingsPanel({ compact = false }: { compact?: boolean }) {
  const { status, label, hint, busy, enablePush } = useWebPushStatus();

  const onEnable = async () => {
    const result = await enablePush();
    if (result === "registered") {
      showSuccess("Order notifications are enabled on this device.");
      return;
    }
    if (result === "denied") {
      showError("Notifications are blocked. Allow them in your browser site settings.");
      return;
    }
    if (result === "unsupported") {
      showError("This browser does not support web push. Try Chrome on Android or desktop.");
      return;
    }
    if (result === "disabled") {
      showError("Push is not configured on this store yet.");
      return;
    }
    if (result === "dismissed") {
      showError("Notification permission was not granted.");
      return;
    }
    if (result === "error") {
      showError("Could not enable notifications. Try again.");
    }
  };

  const body =
    status === "on"
        ? "This device will get alerts when your order is confirmed, shipped, or delivered."
      : status === "blocked"
        ? "Notifications are blocked for this site. Open browser settings → Site permissions → Notifications → Allow, then tap Enable below."
        : status === "unsupported"
          ? "Use Chrome or Edge on desktop/Android for order alerts. iOS needs Safari 16.4+ and may require adding the site to your Home Screen."
          : status === "unconfigured"
            ? "The store has not finished push setup yet."
            : "Each browser profile (normal vs incognito) needs its own permission — enable here on this device.";

  if (compact) {
    return (
      <div className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
            <Bell className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-gray-900">Order notifications</p>
            <p className="text-xs text-gray-500">{body}</p>
          </div>
          <span className="text-xs font-semibold text-gray-500">{label}</span>
        </div>
        {status !== "on" && status !== "unconfigured" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void onEnable()}
            className="mt-3 w-full rounded-xl bg-[#0a255d] py-2.5 text-sm font-extrabold text-white disabled:opacity-60"
          >
            {busy ? (
              <span className="inline-flex items-center gap-2 justify-center">
                <Loader2 className="h-4 w-4 animate-spin" />
                Enabling…
              </span>
            ) : status === "blocked"
              ? "Try again"
              : "Enable notifications"}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <section className="px-4 py-4 sm:px-5 sm:py-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">Order notifications</h2>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-700">
          {label}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-600">{body}</p>
      {status !== "on" && status !== "unconfigured" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void onEnable()}
          className="mt-4 rounded-lg bg-[#0a255d] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {busy ? "Enabling…" : status === "blocked" ? "Try again" : "Enable notifications"}
        </button>
      ) : null}
    </section>
  );
}