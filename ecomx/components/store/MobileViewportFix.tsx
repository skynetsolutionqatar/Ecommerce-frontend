"use client";

import { useLayoutEffect } from "react";
import { isPhoneViewport } from "@/lib/store/mobile-chrome";

/** Keeps document width in sync with iOS visual viewport after hydration / orientation. */
export default function MobileViewportFix() {
  useLayoutEffect(() => {
    const root = document.documentElement;

    const sync = () => {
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
      const inset = vv ? Math.round(window.innerHeight - vv.height - vv.offsetTop) : 0;
      root.style.setProperty("--store-keyboard-inset", `${inset > 48 ? inset : 0}px`);
    };

    sync();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", () => window.setTimeout(sync, 120));

    return () => {
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  return null;
}