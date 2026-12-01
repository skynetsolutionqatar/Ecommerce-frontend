"use client";

import { useEffect, useState } from "react";
import OrderPushSettingsSheet from "@/components/store/mobile/OrderPushSettingsSheet";
import { useWebPushStatus } from "@/hooks/useWebPushStatus";
import { isWebPushEnabled } from "@/lib/firebase/web-config";
import { PUSH_PROMPT_OPEN_EVENT, type PushPromptSource } from "@/lib/store/push-prompt-bus";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";

function loginPromptStorageKey(userId: string) {
  return `skynet_push_login_prompt_${userId}`;
}

/**
 * Full-screen enable sheet (user gesture → Chrome / incognito permission).
 */
export default function PushPromptHost() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const userId = useAuthStore((s) => s.user?.id);
  const [open, setOpen] = useState(false);
  const { status } = useWebPushStatus();

  useEffect(() => {
    if (!isWebPushEnabled()) return;

    const onOpen = (event: Event) => {
      const source = (event as CustomEvent<{ source?: PushPromptSource }>).detail?.source;
      if (status === "on" || status === "unconfigured") return;
      if (!isAuthenticated) return;
      setOpen(true);
      if (source === "login" && userId) {
        try {
          sessionStorage.setItem(loginPromptStorageKey(userId), "1");
        } catch {
          /* ignore */
        }
      }
    };

    window.addEventListener(PUSH_PROMPT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(PUSH_PROMPT_OPEN_EVENT, onOpen);
  }, [isAuthenticated, status, userId]);

  useEffect(() => {
    if (!isWebPushEnabled() || !isHydrated || !isAuthenticated || !userId) return;
    if (status === "on" || status === "unconfigured") return;

    let prompted = false;
    try {
      prompted = sessionStorage.getItem(loginPromptStorageKey(userId)) === "1";
    } catch {
      return;
    }
    if (prompted) return;

    const timer = window.setTimeout(() => {
      setOpen(true);
      try {
        sessionStorage.setItem(loginPromptStorageKey(userId), "1");
      } catch {
        /* ignore */
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [userId, isHydrated, isAuthenticated, status]);

  useEffect(() => {
    if (status === "on") setOpen(false);
  }, [status]);

  if (!isWebPushEnabled()) return null;

  return <OrderPushSettingsSheet open={open} onClose={() => setOpen(false)} />;
}