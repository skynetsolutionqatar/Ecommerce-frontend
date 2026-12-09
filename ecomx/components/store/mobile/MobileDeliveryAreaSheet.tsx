"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import DeliveryCheckPanel from "@/components/store/DeliveryCheckPanel";

/** Full-screen (phone) / centered (md+) modal for delivery area — not a bottom sheet. */
export default function MobileDeliveryAreaSheet({
  open,
  onClose,
  aboveStoreTabBar = false,
}: {
  open: boolean;
  onClose: () => void;
  /** Kept for call-site compatibility; modal is full-viewport so tabs sit underneath. */
  aboveStoreTabBar?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  void aboveStoreTabBar;

  return createPortal(
    <div
      className="fixed inset-0 z-[500] flex items-stretch justify-center bg-black/50 p-0 md:items-center md:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="mobile-glass-sheet flex h-[var(--store-vh,100dvh)] w-full max-w-none flex-col overflow-hidden bg-white shadow-xl md:h-auto md:max-h-[min(90dvh,720px)] md:max-w-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-delivery-area-title"
      >
        <div className="mobile-glass-sheet__header flex shrink-0 items-center justify-between gap-2 border-b border-black/5 px-4 py-3 pt-[max(12px,env(safe-area-inset-top))]">
          <h2
            id="mobile-delivery-area-title"
            className="mobile-glass-sheet__title text-base font-extrabold"
          >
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
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(16px,env(safe-area-inset-bottom))]">
          <DeliveryCheckPanel onVerified={onClose} />
        </div>
      </div>
    </div>,
    document.body
  );
}