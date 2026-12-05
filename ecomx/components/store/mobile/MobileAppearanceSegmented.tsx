"use client";

import { mobileAppearanceLabel, type MobileAppearancePreference } from "@/lib/store/mobile-appearance";

const OPTIONS: readonly MobileAppearancePreference[] = ["system", "light", "dark"];

/** Inline System / Light / Dark control (matches native account settings). */
export default function MobileAppearanceSegmented({
  value,
  onChange,
}: {
  value: MobileAppearancePreference;
  onChange: (next: MobileAppearancePreference) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="mobile-appearance-segmented flex flex-row rounded-full p-[3px]"
    >
      {OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={mobileAppearanceLabel(option)}
            onClick={() => onChange(option)}
            className={`mobile-appearance-segmented__btn h-8 min-w-[52px] rounded-full border-0 px-2.5 text-xs sm:min-w-[56px] sm:px-3 ${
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