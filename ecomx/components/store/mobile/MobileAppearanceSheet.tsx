"use client";

import { useEffect } from "react";
import { Check, Monitor, Moon, Sun, X } from "lucide-react";
import type { MobileAppearancePreference } from "@/lib/store/mobile-appearance";
import { mobileAppearanceLabel } from "@/lib/store/mobile-appearance";

const OPTIONS: {
  id: MobileAppearancePreference;
  icon: React.ReactNode;
  description: string;
}[] = [
  {
    id: "light",
    icon: <Sun className="h-5 w-5" strokeWidth={1.75} />,
    description: "Bright background with navy accents",
  },
  {
    id: "dark",
    icon: <Moon className="h-5 w-5" strokeWidth={1.75} />,
    description: "Comfortable low-light contrast",
  },
  {
    id: "system",
    icon: <Monitor className="h-5 w-5" strokeWidth={1.75} />,
    description: "Follow your device setting",
  },
];

export default function MobileAppearanceSheet({
  open,
  preference,
  onSelect,
  onClose,
}: {
  open: boolean;
  preference: MobileAppearancePreference;
  onSelect: (value: MobileAppearancePreference) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[400] flex items-end justify-center bg-black/45 md:items-center md:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="mobile-glass-sheet flex max-h-[min(88dvh,520px)] w-full flex-col overflow-hidden rounded-t-2xl md:max-w-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-appearance-title"
      >
        <div className="mobile-glass-sheet__header flex shrink-0 items-center justify-between gap-2 px-4 py-3">
          <h2 id="mobile-appearance-title" className="text-base font-extrabold mobile-glass-sheet__title">
            Appearance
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
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-1">
          <p className="mb-3 text-xs leading-relaxed mobile-glass-sheet__subtitle">
            Applies to the mobile store layout on this device ({mobileAppearanceLabel(preference)}).
          </p>
          <ul className="space-y-2">
            {OPTIONS.map((opt) => {
              const selected = preference === opt.id;
              return (
                <li key={opt.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(opt.id);
                      onClose();
                    }}
                    className={`mobile-glass-option flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors ${
                      selected ? "mobile-glass-option--active" : ""
                    }`}
                  >
                    <span className="mobile-glass-option__icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                      {opt.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold mobile-glass-option__label">
                        {mobileAppearanceLabel(opt.id)}
                      </span>
                      <span className="mt-0.5 block text-xs mobile-glass-option__hint">{opt.description}</span>
                    </span>
                    {selected ? (
                      <Check className="mobile-glass-option__check h-5 w-5 shrink-0" strokeWidth={2.2} />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}