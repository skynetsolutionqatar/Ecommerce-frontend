/** Keyboard overlap with `viewport.interactiveWidget: overlays-content`. */

export function getKeyboardInsetPx(): number {
  if (typeof window === "undefined") return 0;
  const vv = window.visualViewport;
  if (!vv) return 0;
  const inset = Math.round(window.innerHeight - vv.height - vv.offsetTop);
  return inset > 48 ? inset : 0;
}

/** Sync CSS var used by bottom sheets / keyboard-safe scroll pads. */
export function syncStoreKeyboardInsetVar(root: HTMLElement = document.documentElement): number {
  const inset = getKeyboardInsetPx();
  root.style.setProperty("--store-keyboard-inset", `${inset}px`);
  return inset;
}

export function ensureFocusedFieldVisible(el: HTMLElement | null) {
  if (!el || typeof window === "undefined") return;
  const run = () => {
    try {
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    } catch {
      el.scrollIntoView(true);
    }
  };
  window.requestAnimationFrame(() => {
    run();
    window.setTimeout(run, 120);
    window.setTimeout(run, 320);
  });
}