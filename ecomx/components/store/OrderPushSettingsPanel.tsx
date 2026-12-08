"use client";

import { Bell, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useWebPushStatus } from "@/hooks/useWebPushStatus";
import { webPushUnsupportedHint } from "@/lib/firebase/push-platform-hints";
import type { PushRegisterResult } from "@/lib/firebase/register-push";

function pushFailureCopy(result: PushRegisterResult): string | null {
  switch (result) {
    case "denied":
      return "Allow notifications in your browser site settings, then try again.";
    case "unsupported":
      return webPushUnsupportedHint() ?? "This browser does not support web push.";
    case "disabled":
      return "Push is not configured on this store yet.";
    case "dismissed":
      return "Notification permission was not granted. Try again.";
    case "error":
      return "Could not register this device. Check your connection, stay signed in, then try again.";
    default:
      return null;
  }
}

export default function OrderPushSettingsPanel({ dense = false }: { dense?: boolean }) {
  const { status, label, busy, enablePush, disablePush } = useWebPushStatus();
  const enabled = status === "on";
  const [inlineNote, setInlineNote] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const silentSyncAttempted = useRef(false);

  /** Permission granted but token not saved — retry quietly (no shop-wide toast). */
  useEffect(() => {
    if (status !== "sync" || busy) return;
    if (silentSyncAttempted.current) return;
    silentSyncAttempted.current = true;
    void (async () => {
      const result = await enablePush({ silent: true, requestPermission: false });
      if (result === "registered") {
        setInlineNote({ tone: "ok", text: "Order notifications are on for this device." });
      }
    })();
  }, [status, busy, enablePush]);

  useEffect(() => {
    if (status === "on") silentSyncAttempted.current = false;
  }, [status]);

  const onToggle = async () => {
    if (busy) return;
    setInlineNote(null);
    if (enabled) {
      await disablePush();
      setInlineNote({ tone: "ok", text: "Order notifications turned off on this device." });
      return;
    }
    const result = await enablePush();
    if (result === "registered") {
      setInlineNote({ tone: "ok", text: "Order notifications are on for this device." });
      return;
    }
    const copy = pushFailureCopy(result);
    if (copy) setInlineNote({ tone: "warn", text: copy });
  };

  const statusNote =
    status === "blocked"
      ? "Blocked in browser settings — allow notifications for this site, then turn on below."
      : status === "sync"
        ? "Browser allows alerts — registering this device…"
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
            {inlineNote ? (
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  inlineNote.tone === "ok" ? "text-emerald-700" : "text-amber-800"
                }`}
                role="status"
              >
                {inlineNote.text}
              </p>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-label="Order notifications"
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