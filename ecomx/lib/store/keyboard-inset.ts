/** Soft-keyboard overlap helpers (`viewport.interactiveWidget: overlays-content`). */

type VirtualKeyboardLike = {
  overlaysContent: boolean;
  boundingRect: DOMRect;
  addEventListener: (type: "geometrychange", listener: () => void) => void;
  removeEventListener: (type: "geometrychange", listener: () => void) => void;
};

function getVirtualKeyboard(): VirtualKeyboardLike | null {
  if (typeof navigator === "undefined") return null;
  const kb = (navigator as Navigator & { virtualKeyboard?: VirtualKeyboardLike }).virtualKeyboard;
  return kb ?? null;
}

/** Opt into geometry events (Chromium). Safe no-op elsewhere. */
export function enableVirtualKeyboardOverlayTracking() {
  const kb = getVirtualKeyboard();
  if (!kb) return;
  try {
    kb.overlaysContent = true;
  } catch {
    /* ignore */
  }
}

function visualViewportInset(): number {
  const vv = window.visualViewport;
  if (!vv) return 0;
  return Math.round(window.innerHeight - vv.height - vv.offsetTop);
}

function virtualKeyboardInset(): number {
  const kb = getVirtualKeyboard();
  if (!kb) return 0;
  return Math.round(kb.boundingRect?.height ?? 0);
}

function cssEnvKeyboardInset(): number {
  try {
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;left:0;bottom:0;height:env(keyboard-inset-height,0px);visibility:hidden;pointer-events:none;";
    document.documentElement.appendChild(probe);
    const h = Math.round(probe.getBoundingClientRect().height);
    probe.remove();
    return h;
  } catch {
    return 0;
  }
}

/** Fallback when APIs report 0 but an input is focused (common on Android overlays-content). */
export function estimatedKeyboardInsetPx(): number {
  if (typeof window === "undefined") return 0;
  const h = window.innerHeight || 0;
  if (h <= 0) return 280;
  return Math.min(420, Math.max(240, Math.round(h * 0.42)));
}

export function getKeyboardInsetPx(opts?: { assumeOpen?: boolean }): number {
  if (typeof window === "undefined") return 0;
  const measured = Math.max(visualViewportInset(), virtualKeyboardInset(), cssEnvKeyboardInset());
  if (measured > 40) return measured;
  if (opts?.assumeOpen) return estimatedKeyboardInsetPx();
  return 0;
}

export function syncStoreKeyboardInsetVar(
  root: HTMLElement = document.documentElement,
  opts?: { assumeOpen?: boolean }
): number {
  const inset = getKeyboardInsetPx(opts);
  root.style.setProperty("--store-keyboard-inset", `${inset}px`);
  return inset;
}

export function subscribeKeyboardInset(onChange: (inset: number) => void, opts?: { assumeOpen?: boolean }) {
  enableVirtualKeyboardOverlayTracking();

  const sync = () => {
    const inset = syncStoreKeyboardInsetVar(document.documentElement, opts);
    onChange(inset);
  };

  sync();
  const vv = window.visualViewport;
  vv?.addEventListener("resize", sync);
  vv?.addEventListener("scroll", sync);
  window.addEventListener("resize", sync);
  const kb = getVirtualKeyboard();
  kb?.addEventListener("geometrychange", sync);

  return () => {
    vv?.removeEventListener("resize", sync);
    vv?.removeEventListener("scroll", sync);
    window.removeEventListener("resize", sync);
    kb?.removeEventListener("geometrychange", sync);
  };
}

export function ensureFocusedFieldVisible(el: HTMLElement | null) {
  if (!el || typeof window === "undefined") return;
  syncStoreKeyboardInsetVar(document.documentElement, { assumeOpen: true });
  const run = () => {
    try {
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    } catch {
      el.scrollIntoView(true);
    }
  };
  window.requestAnimationFrame(() => {
    run();
    window.setTimeout(run, 80);
    window.setTimeout(run, 280);
    window.setTimeout(run, 500);
  });
}