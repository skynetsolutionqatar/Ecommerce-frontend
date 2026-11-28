"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isPhoneViewport } from "@/lib/store/mobile-chrome";

const HTML_CLASS = "store-mobile-browser-chrome";

/**
 * Collapses the mobile browser URL bar on scroll (no PWA). Renders nothing — safe for SSR/hydration.
 */
export default function MobileBrowserChrome() {
  const pathname = usePathname() ?? "/";

  useEffect(() => {
    const root = document.documentElement;

    if (!isPhoneViewport()) {
      root.classList.remove(HTML_CLASS);
      return;
    }

    root.classList.add(HTML_CLASS);

    const collapseAddressBar = () => {
      if (window.scrollY < 2) {
        window.scrollTo(0, 1);
      }
    };

    collapseAddressBar();
    const t1 = window.setTimeout(collapseAddressBar, 50);
    const t2 = window.setTimeout(collapseAddressBar, 300);

    const onViewportResize = () => {
      const layoutHeight = window.innerHeight;
      const visualHeight = window.visualViewport?.height;
      if (visualHeight != null && layoutHeight > visualHeight + 40) {
        collapseAddressBar();
      }
    };

    window.visualViewport?.addEventListener("resize", onViewportResize);
    window.addEventListener("orientationchange", collapseAddressBar);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.visualViewport?.removeEventListener("resize", onViewportResize);
      window.removeEventListener("orientationchange", collapseAddressBar);
      root.classList.remove(HTML_CLASS);
    };
  }, [pathname]);

  return null;
}