"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";

export type SlidingRect = { x: number; y: number; w: number; h: number };

/**
 * Measures a target element relative to its offsetParent so one indicator can
 * slide under it. Uses offsetLeft (physical, so RTL-correct). `animate` stays
 * false until after the first painted position, so the indicator never glides
 * in from 0 on mount. Re-measures when `dep` changes and when sizes change.
 */
export function useSlidingRect(getTarget: () => HTMLElement | null, dep: unknown) {
  const [rect, setRect] = useState<SlidingRect | null>(null);
  const [animate, setAnimate] = useState(false);

  const measure = useCallback(() => {
    const el = getTarget();
    if (!el) return;
    const next = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    setRect((prev) =>
      prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h
        ? prev
        : next,
    );
  }, [getTarget]);

  useLayoutEffect(() => {
    // Measuring the DOM after layout is the point of this effect; setState here is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    measure();
  }, [measure, dep]);

  useEffect(() => {
    if (!rect || animate) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [rect, animate]);

  useEffect(() => {
    const el = getTarget();
    const parent = el?.offsetParent;
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && parent) ro.observe(parent);
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [getTarget, measure, dep]);

  return { rect, animate };
}
