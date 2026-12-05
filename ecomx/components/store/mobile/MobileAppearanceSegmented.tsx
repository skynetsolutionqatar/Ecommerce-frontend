"use client";

import { useCallback, useRef } from "react";
import { useSlidingRect } from "@/hooks/useSlidingRect";
import { mobileAppearanceLabel, type MobileAppearancePreference } from "@/lib/store/mobile-appearance";

const OPTIONS: readonly MobileAppearancePreference[] = ["system", "light", "dark"];

/** Inline System / Light / Dark control with one sliding pill indicator. */
export default function MobileAppearanceSegmented({
  value,
  onChange,
}: {
  value: MobileAppearancePreference;
  onChange: (next: MobileAppearancePreference) => void;
}) {
  const btnRefs = useRef<Partial<Record<MobileAppearancePreference, HTMLButtonElement | null>>>({});
  const getTarget = useCallback(() => btnRefs.current[value] ?? null, [value]);
  const { rect, animate } = useSlidingRect(getTarget, value);

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="mobile-appearance-segmented relative flex flex-row rounded-full p-[3px]"
    >
      <span
        aria-hidden
        className="mobile-appearance-segmented__indicator"
        data-animate={animate ? "true" : "false"}
        style={
          rect
            ? { width: rect.w, transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`, opacity: 1 }
            : { opacity: 0 }
        }
      />
      {OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <button
            key={option}
            ref={(el) => {
              btnRefs.current[option] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={mobileAppearanceLabel(option)}
            onClick={() => onChange(option)}
            className={`mobile-appearance-segmented__btn relative z-10 h-8 min-w-[52px] rounded-full border-0 px-2.5 text-xs sm:min-w-[56px] sm:px-3 ${
              selected ? "mobile-appearance-segmented__btn--active" : ""
            }`}
          >
            {mobileAppearanceLabel(option)}
          </button>
        );
      })}
    </div>
  );
}
