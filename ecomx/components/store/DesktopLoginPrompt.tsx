"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useStore } from "@/components/StoreProvider";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import {
  desktopLoginPromptFireAtMs,
  dismissDesktopLoginPrompt,
  isDesktopLoginPromptDismissed,
  isDesktopLoginPromptShown,
  markDesktopLoginPromptShown,
  shouldSuppressDesktopLoginPrompt,
} from "@/lib/store/desktop-login-prompt";

const LoginModal = dynamic(() => import("@/components/LoginModal"), { ssr: false });

function isDesktopViewport(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches;
}

/** Desktop only: optional sign-in modal after 5–7s (dismissible per tab). */
export default function DesktopLoginPrompt() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isLoggedIn = useAuthStore(selectIsAuthenticated);
  const { user, logout } = useStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isHydrated || isLoggedIn) return;
    if (!isDesktopViewport()) return;
    if (isDesktopLoginPromptDismissed() || isDesktopLoginPromptShown()) return;

    const fireAt = desktopLoginPromptFireAtMs();
    const delay = Math.max(0, fireAt - Date.now());

    const timer = window.setTimeout(() => {
      const path = window.location.pathname || "/";
      if (shouldSuppressDesktopLoginPrompt(path)) return;
      if (isDesktopLoginPromptDismissed() || isDesktopLoginPromptShown()) return;
      if (useAuthStore.getState().accessToken) return;
      if (!isDesktopViewport()) return;
      markDesktopLoginPromptShown();
      setOpen(true);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isHydrated, isLoggedIn]);

  if (!open) return null;

  return (
    <LoginModal
      open={open}
      onClose={() => {
        dismissDesktopLoginPrompt();
        setOpen(false);
      }}
      onSuccess={() => {
        dismissDesktopLoginPrompt();
        setOpen(false);
      }}
      user={user}
      onLogout={logout}
    />
  );
}