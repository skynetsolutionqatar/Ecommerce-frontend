"use client";

import { useEffect, useRef, useState } from "react";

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

function scrollKey(target: EventTarget | null): EventTarget {
  if (!target || target === document) return document.documentElement;
  if (target instanceof Element && (target === document.body || target === document.documentElement)) {
    return document.documentElement;
  }
  return target;
}

/**
 * Reveal the bottom tab bar when the user is active; hide on scroll-down (window + nested panes).
 * Per-scroller deltas avoid iOS/Android bugs when mixing page scroll with category pane scroll.
 */
export function useMobileTabBarReveal(forceVisible = false) {
  const [visible, setVisible] = useState(true);
  const lastYByScroller = useRef(new WeakMap<EventTarget, number>());
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollingRef = useRef(false);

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
      const key = scrollKey(e.target);
      const scrollTop = readScrollTop(e.target);
      if (scrollTop == null) return;

      const map = lastYByScroller.current;
      const last = map.get(key) ?? scrollTop;
      const delta = scrollTop - last;
      map.set(key, scrollTop);

      if (Math.abs(delta) < SCROLL_DELTA_PX) return;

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
      setVisible(document.visibilityState === "visible");
    };

    const onUserActive = () => {
      if (!scrollingRef.current) setVisible(true);
    };

    const onViewportResize = () => {
      setVisible(true);
    };

    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("touchstart", onUserActive, { passive: true });
    document.addEventListener("pointerdown", onUserActive, { passive: true });
    window.visualViewport?.addEventListener("resize", onViewportResize);

    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("touchstart", onUserActive);
      document.removeEventListener("pointerdown", onUserActive);
      window.visualViewport?.removeEventListener("resize", onViewportResize);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [forceVisible]);

  return { visible: forceVisible || visible };
}