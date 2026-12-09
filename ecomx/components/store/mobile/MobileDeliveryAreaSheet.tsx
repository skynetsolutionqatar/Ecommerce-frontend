"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import DeliveryCheckPanel from "@/components/store/DeliveryCheckPanel";
import { useKeyboardInsetPx } from "@/hooks/useKeyboardInsetPx";

export default function MobileDeliveryAreaSheet({
  open,
  onClose,
  aboveStoreTabBar = false,
}: {
  open: boolean;
  onClose: () => void;
  /** Keep bottom tab bar visible (cart / account on mobile web). */
  aboveStoreTabBar?: boolean;
}) {
  const keyboardInset = useKeyboardInsetPx(open);
  const handleVerified = () => {
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const insetClass = aboveStoreTabBar
    ? "mobile-delivery-sheet--above-tabs fixed inset-x-0 top-0 z-[160] flex items-end justify-center bg-black/45 md:inset-0 md:items-center md:p-4"
    : "fixed inset-x-0 top-0 z-[400] flex items-end justify-center bg-black/45 md:inset-0 md:items-center md:p-4";

  /** Keyboard open → lift above keypad; closed + tabs → CSS footprint; else bottom 0. */
  const bottomStyle =
    keyboardInset > 0 ? keyboardInset : aboveStoreTabBar ? undefined : 0;

  return (
    <div
      className={insetClass}
      style={{ bottom: bottomStyle }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="mobile-glass-sheet flex max-h-[min(85dvh,560px)] w-full flex-col overflow-hidden rounded-t-2xl md:max-h-[min(92dvh,640px)] md:max-w-lg md:rounded-2xl"
        style={
          keyboardInset > 0
            ? { maxHeight: `min(560px, calc(var(--store-vh, 100dvh) - 12px))` }
            : undefined
        }
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-delivery-area-title"
      >
        <div className="mobile-glass-sheet__header flex shrink-0 items-center justify-between gap-2 px-4 py-3">
          <h2 id="mobile-delivery-area-title" className="mobile-glass-sheet__title text-base font-extrabold">
            Delivery area
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="mobile-glass-sheet__close flex h-9 w-9 items-center justify-center rounded-full border-0"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="keyboard-safe-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-[max(12px,env(safe-area-inset-bottom))]">
          <DeliveryCheckPanel onVerified={handleVerified} />
        </div>
      </div>
    </div>
  );
}