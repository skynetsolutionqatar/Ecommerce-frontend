"use client";

import { useLayoutEffect } from "react";
import { useMobileAppearance } from "@/hooks/useMobileAppearance";

/** Applies mobile light/dark tokens to the store shell (phone tab UI). */
export default function MobileAppearanceSync() {
  const { effective } = useMobileAppearance();

  useLayoutEffect(() => {
    const shell = document.querySelector(".store-shell--mobile-web");
    const root = document.documentElement;
    const canvas = effective === "dark" ? "#0b1224" : "#eef1f7";
    if (shell) shell.setAttribute("data-appearance", effective);
    root.setAttribute("data-store-appearance", effective);
    root.style.setProperty("--store-body-canvas", canvas);
    root.style.setProperty("--mobile-canvas", canvas);
    return () => {
      shell?.removeAttribute("data-appearance");
      root.removeAttribute("data-store-appearance");
      root.style.removeProperty("--store-body-canvas");
      root.style.removeProperty("--mobile-canvas");
    };
  }, [effective]);

  return null;
}