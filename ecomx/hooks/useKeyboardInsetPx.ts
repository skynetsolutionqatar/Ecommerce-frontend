"use client";

import { useEffect, useState } from "react";
import {
  enableVirtualKeyboardOverlayTracking,
  getKeyboardInsetPx,
  subscribeKeyboardInset,
  syncStoreKeyboardInsetVar,
} from "@/lib/store/keyboard-inset";

/**
 * Live keyboard overlap (px). With `assumeOpenWhenFocused`, Android
 * overlays-content still lifts UI when visualViewport does not shrink.
 */
export function useKeyboardInsetPx(
  enabled = true,
  options?: { assumeOpenWhenFocused?: boolean }
) {
  const assumeFocused = options?.assumeOpenWhenFocused ?? false;
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setInset(0);
      syncStoreKeyboardInsetVar(document.documentElement, { assumeOpen: false });
      return;
    }

    enableVirtualKeyboardOverlayTracking();
    let focused = false;

    const apply = () => {
      const next = getKeyboardInsetPx({ assumeOpen: assumeFocused && focused });
      syncStoreKeyboardInsetVar(document.documentElement, {
        assumeOpen: assumeFocused && focused,
      });
      setInset(next);
    };

    const onFocusIn = (e: FocusEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) {
        focused = true;
        apply();
        [80, 200, 400, 650].forEach((ms) => window.setTimeout(apply, ms));
      }
    };

    const onFocusOut = () => {
      window.setTimeout(() => {
        const active = document.activeElement;
        const still =
          active instanceof HTMLElement &&
          (active.tagName === "INPUT" ||
            active.tagName === "TEXTAREA" ||
            active.isContentEditable);
        focused = still;
        apply();
      }, 0);
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    const unsub = subscribeKeyboardInset(() => apply());

    apply();

    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      unsub();
      syncStoreKeyboardInsetVar(document.documentElement, { assumeOpen: false });
    };
  }, [enabled, assumeFocused]);

  return inset;
}