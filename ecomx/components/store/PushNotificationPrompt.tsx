"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { isWebPushEnabled } from "@/lib/firebase/web-config";
import {
  getNotificationPermission,
  registerWebPushNotifications,
} from "@/lib/firebase/register-push";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";

const DISMISS_KEY = "skynet_push_prompt_dismissed";

export default function PushNotificationPrompt() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isWebPushEnabled() || !isAuthenticated || !isHydrated) {
      setVisible(false);
      return;
    }
    const perm = getNotificationPermission();
    if (perm !== "default") {
      setVisible(false);
      return;
    }
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") {
        setVisible(false);
        return;
      }
    } catch {
      /* ignore */
    }
    const t = window.setTimeout(() => setVisible(true), 1200);
    return () => window.clearTimeout(t);
  }, [isAuthenticated, isHydrated]);

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  }, []);

  const enable = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await registerWebPushNotifications();
      if (result === "registered") {
        setVisible(false);
        return;
      }
      if (result === "denied" || result === "dismissed") {
        dismiss();
      }
    } finally {
      setBusy(false);
    }
  }, [busy, dismiss]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-3 right-3 z-[360] mx-auto flex max-w-md items-start gap-3 rounded-xl border border-[#0d5d45]/20 bg-white p-3.5 shadow-lg md:bottom-6 md:left-auto md:right-6"
      role="region"
      aria-label="Enable order notifications"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0d5d45]/10 text-[#0d5d45]">
        <Bell className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-gray-900">Order updates</p>
        <p className="mt-0.5 text-xs text-gray-600">
          Allow notifications to get alerts when your order is confirmed or shipped.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void enable()}
            className="rounded-lg bg-[#0d5d45] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
          >
            {busy ? "Enabling…" : "Enable notifications"}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="text-xs font-semibold text-gray-500 underline"
          >
            Not now
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="shrink-0 rounded p-1 text-gray-400 hover:text-gray-600"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
