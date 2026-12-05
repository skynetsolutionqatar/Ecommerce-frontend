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
    shell?.setAttribute("data-appearance", effective);
    root.setAttribute("data-store-appearance", effective);
    root.style.colorScheme = effective;
    root.style.setProperty("--store-body-canvas", canvas);
    root.style.setProperty("--mobile-canvas", canvas);
  }, [effective]);

  return null;
}