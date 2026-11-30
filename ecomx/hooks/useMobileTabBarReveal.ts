"use client";

import { useEffect, useRef, useState } from "react";

const SCROLL_DELTA_PX = 8;
const TOP_ALWAYS_SHOW_PX = 48;
const IDLE_REVEAL_MS = 400;
const SCROLLABLE_SELECTOR =
  ".mobile-scroll-pane, .mobile-categories-tab, .mobile-shop-listing, .store-mobile-main";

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
  return window.scrollY;
}

function scrollKey(target: EventTarget | null): EventTarget {
  if (!target || target === document) return document.documentElement;
  if (target instanceof Element && (target === document.body || target === document.documentElement)) {
    return document.documentElement;
  }
  return target;
}

function findScrollParentFromTouch(target: EventTarget | null): HTMLElement | null {
  let node = target instanceof Element ? target : null;
  while (node) {
    if (node instanceof HTMLElement) {
      const { overflowY } = getComputedStyle(node);
      if (
        (overflowY === "auto" || overflowY === "scroll" || node.classList.contains("mobile-scroll-pane")) &&
        node.scrollHeight > node.clientHeight + 1
      ) {
        return node;
      }
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Reveal the bottom tab bar on scroll-up; hide on scroll-down (window + nested panes + iOS touch).
 */
export function useMobileTabBarReveal(forceVisible = false) {
  const [visible, setVisible] = useState(true);
  const lastYByScroller = useRef(new WeakMap<EventTarget, number>());
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollingRef = useRef(false);
  const touchScrollerRef = useRef<HTMLElement | null>(null);
  const touchLastYRef = useRef(0);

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

    const applyDelta = (scrollTop: number, delta: number) => {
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

    const onScrollLike = (key: EventTarget, scrollTop: number) => {
      const map = lastYByScroller.current;
      const last = map.get(key) ?? scrollTop;
      const delta = scrollTop - last;
      map.set(key, scrollTop);
      applyDelta(scrollTop, delta);
    };

    const onScroll = (e: Event) => {
      const key = scrollKey(e.target);
      const scrollTop = readScrollTop(e.target);
      if (scrollTop == null) return;
      onScrollLike(key, scrollTop);
    };

    const onTouchStart = (e: TouchEvent) => {
      touchScrollerRef.current = findScrollParentFromTouch(e.target);
      touchLastYRef.current = e.touches[0]?.clientY ?? 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      const scroller = touchScrollerRef.current ?? findScrollParentFromTouch(e.target);
      const y = e.touches[0]?.clientY ?? 0;
      const fingerDelta = touchLastYRef.current - y;
      touchLastYRef.current = y;

      const scrollTop = scroller?.scrollTop ?? window.scrollY;
      const key = scroller ?? document.documentElement;
      if (Math.abs(fingerDelta) >= SCROLL_DELTA_PX) {
        applyDelta(scrollTop, fingerDelta);
      }
      onScrollLike(key, scrollTop);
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

    const boundPanes = new Set<Element>();
    const bindScrollPanes = () => {
      document.querySelectorAll(SCROLLABLE_SELECTOR).forEach((el) => {
        if (boundPanes.has(el)) return;
        boundPanes.add(el);
        el.addEventListener("scroll", onScroll, { passive: true });
      });
    };

    bindScrollPanes();
    const paneTimer = window.setInterval(bindScrollPanes, 800);

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
    document.addEventListener("touchmove", onTouchMove, { passive: true, capture: true });
    document.addEventListener("pointerdown", onUserActive, { passive: true });
    window.visualViewport?.addEventListener("resize", onViewportResize);

    return () => {
      window.clearInterval(paneTimer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("touchstart", onTouchStart, { capture: true });
      document.removeEventListener("touchmove", onTouchMove, { capture: true });
      document.removeEventListener("pointerdown", onUserActive);
      window.visualViewport?.removeEventListener("resize", onViewportResize);
      boundPanes.forEach((el) => el.removeEventListener("scroll", onScroll));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [forceVisible]);

  return { visible: forceVisible || visible };
}