"use client";

import { useEffect, useState } from "react";
import { getKeyboardInsetPx, syncStoreKeyboardInsetVar } from "@/lib/store/keyboard-inset";

/** Live keyboard overlap (px) for lifting bottom sheets above the soft keyboard. */
export function useKeyboardInsetPx(enabled = true) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setInset(0);
      return;
    }

    const sync = () => {
      syncStoreKeyboardInsetVar();
      setInset(getKeyboardInsetPx());
    };

    sync();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);

    return () => {
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [enabled]);

  return inset;
}