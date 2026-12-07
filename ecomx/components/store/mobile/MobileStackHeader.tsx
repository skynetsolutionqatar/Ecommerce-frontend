"use client";

import { MOBILE_SAFE_TOP } from "@/lib/store/mobile-chrome";
import MobileBackHomeButtons from "@/components/store/mobile/MobileBackHomeButtons";

/** Sticky back + home chrome for mobile stack screens (product-adjacent routes). */
export default function MobileStackHeader({
  onBack,
  onHome,
  title,
  subtitle,
}: {
  onBack: () => void;
  onHome: () => void;
  title?: string;
  subtitle?: string;
}) {
  return (
    <header
      className={`mobile-chrome-header sticky top-0 z-40 flex items-center gap-3 border-b px-3 pb-3 md:hidden ${MOBILE_SAFE_TOP}`}
    >
      <MobileBackHomeButtons onBack={onBack} onHome={onHome} variant="bar" />
      {title ? (
        <div className="min-w-0 flex-1">
          <h1 className="mobile-chrome-title truncate text-base font-bold">{title}</h1>
          {subtitle ? <p className="mobile-chrome-muted truncate text-xs">{subtitle}</p> : null}
        </div>
      ) : (
        <span className="flex-1" aria-hidden />
      )}
    </header>
  );
}