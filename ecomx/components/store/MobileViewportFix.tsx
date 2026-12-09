"use client";

import { useLayoutEffect } from "react";
import { isPhoneViewport } from "@/lib/store/mobile-chrome";
import {
  enableVirtualKeyboardOverlayTracking,
  subscribeKeyboardInset,
  syncStoreKeyboardInsetVar,
} from "@/lib/store/keyboard-inset";

/** Keeps document width + keyboard inset in sync with visual viewport after hydration. */
export default function MobileViewportFix() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    enableVirtualKeyboardOverlayTracking();

    const syncSize = () => {
      if (!isPhoneViewport()) {
        root.style.setProperty("--store-keyboard-inset", "0px");
        return;
      }
      root.classList.add("store-mobile-web-doc");
      const vv = window.visualViewport;
      const w = vv?.width ?? window.innerWidth;
      const h = vv?.height ?? window.innerHeight;
      if (w > 0) {
        root.style.setProperty("--store-vw", `${Math.round(w)}px`);
        root.style.setProperty("--store-vh", `${Math.round(h)}px`);
      }
      syncStoreKeyboardInsetVar(root);
    };

    syncSize();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", syncSize);
    vv?.addEventListener("scroll", syncSize);
    window.addEventListener("resize", syncSize);
    const unsubKb = subscribeKeyboardInset(() => syncSize());
    window.addEventListener("orientationchange", () => window.setTimeout(syncSize, 120));

    return () => {
      vv?.removeEventListener("resize", syncSize);
      vv?.removeEventListener("scroll", syncSize);
      window.removeEventListener("resize", syncSize);
      unsubKb();
    };
  }, []);

  return null;
}