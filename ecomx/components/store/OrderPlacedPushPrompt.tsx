"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { requestOpenPushPrompt } from "@/lib/store/push-prompt-bus";
import { isWebPushEnabled } from "@/lib/firebase/web-config";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";

/** After checkout, prompt the buyer to enable push (separate incognito session / device). */
export default function OrderPlacedPushPrompt() {
  const searchParams = useSearchParams();
  const placed = searchParams.get("placed");
  const isLoggedIn = useAuthStore(selectIsAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  useEffect(() => {
    if (!placed || !isWebPushEnabled() || !isHydrated || !isLoggedIn) return;

    const key = `skynet_push_order_prompt_${placed}`;
    try {
      if (sessionStorage.getItem(key) === "1") return;
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }

    const t = window.setTimeout(() => requestOpenPushPrompt("order"), 400);
    return () => window.clearTimeout(t);
  }, [placed, isHydrated, isLoggedIn]);

  return null;
}