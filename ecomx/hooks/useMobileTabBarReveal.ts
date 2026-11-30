"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SCROLL_DELTA_PX = 10;
const TOP_ALWAYS_SHOW_PX = 40;
const IDLE_REVEAL_MS = 400;

function readScrollTop(target: EventTarget | null): number | null {
  if (!target) return null;
  if (target === document) return window.scrollY;
  if (!(target instanceof Element)) return null;
  if (target === document.documentElement || target === document.body) {
    return window.scrollY;
  }
  if (target.scrollHeight > target.clientHeight + 1) {
    return target.scrollTop;
  }
  return null;
}

/**
 * Reveal the bottom tab bar when the user is "active" (scroll up, at top, idle after scroll, tap).
 * Hide while scrolling down in nested or window scroll containers.
 */
export function useMobileTabBarReveal(forceVisible = false) {
  const [visible, setVisible] = useState(true);
  const lastYRef = useRef(0);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollingRef = useRef(false);

  const reveal = useCallback(() => {
    setVisible(true);
  }, []);

  useEffect(() => {
    if (forceVisible) {
      setVisible(true);
      return;
    }

    const scheduleIdleReveal = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        scrollingRef.current = false;
        setVisible(true);
      }, IDLE_REVEAL_MS);
    };

    const onScroll = (e: Event) => {
      const scrollTop = readScrollTop(e.target);
      if (scrollTop == null) return;

      const last = lastYRef.current;
      const delta = scrollTop - last;
      if (Math.abs(delta) < SCROLL_DELTA_PX) return;

      lastYRef.current = scrollTop;
      scrollingRef.current = true;

      if (scrollTop <= TOP_ALWAYS_SHOW_PX) {
        setVisible(true);
      } else if (delta > 0) {
        setVisible(false);
      } else {
        setVisible(true);
      }

      scheduleIdleReveal();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        setVisible(true);
      } else {
        setVisible(false);
      }
    };

    const onUserActive = () => {
      if (!scrollingRef.current) setVisible(true);
    };

    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("touchstart", onUserActive, { passive: true });
    document.addEventListener("pointerdown", onUserActive, { passive: true });

    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("touchstart", onUserActive);
      document.removeEventListener("pointerdown", onUserActive);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [forceVisible]);

  return { visible: forceVisible || visible, reveal };
}