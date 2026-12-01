"use client";

import { Bell, Loader2, Truck, Package, CheckCircle2 } from "lucide-react";
import { ORDER_PUSH_ALERTS } from "@/lib/firebase/push-alert-types";
import { useWebPushStatus } from "@/hooks/useWebPushStatus";
import { showError, showSuccess } from "@/lib/toast";

const alertIcon = (id: string) => {
  if (id === "shipped") return <Truck className="h-4 w-4" />;
  if (id === "delivered") return <CheckCircle2 className="h-4 w-4" />;
  if (id === "placed") return <Package className="h-4 w-4" />;
  return <Bell className="h-4 w-4" />;
};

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
      showError("This browser does not support web push.");
    } else if (result === "disabled") {
      showError("Push is not configured on this store yet.");
    } else if (result === "error") {
      showError("Could not enable notifications.");
    }
  };

  const statusNote =
    status === "blocked"
      ? "Blocked in browser settings — allow notifications for this site, then turn on below."
      : status === "unsupported"
        ? "Use Chrome or Edge on desktop/Android for alerts."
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

      <div className="mt-4">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-gray-500">
          You will be notified about
        </p>
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
          {ORDER_PUSH_ALERTS.map((item) => (
            <li key={item.id} className="flex items-start gap-3 px-3 py-2.5">
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  enabled ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-400"
                }`}
              >
                {alertIcon(item.id)}
              </span>
              <span className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                <p className="text-xs text-gray-500">{item.description}</p>
              </span>
              {enabled ? (
                <span className="text-[10px] font-bold uppercase text-emerald-600">On</span>
              ) : (
                <span className="text-[10px] font-bold uppercase text-gray-400">Off</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}