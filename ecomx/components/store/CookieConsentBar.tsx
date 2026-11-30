"use client";

import Link from "next/link";
import { Cookie } from "lucide-react";
import { ROUTES } from "@/lib/routes";

const outlineBtn =
  "inline-flex h-8 max-[420px]:h-7 items-center justify-center rounded-md border border-white/35 bg-white/10 px-2.5 text-[10px] font-extrabold uppercase tracking-wide text-white transition hover:border-white/55 hover:bg-white/15 sm:h-10 sm:rounded-lg sm:px-4 sm:text-xs sm:min-w-[108px]";
const primaryBtn =
  "inline-flex h-8 max-[420px]:h-7 items-center justify-center rounded-md border-0 bg-white px-2.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0a255d] shadow-sm transition hover:bg-slate-100 sm:h-10 sm:rounded-lg sm:px-4 sm:text-xs sm:min-w-[108px]";

export default function CookieConsentBar({
  onAccept,
  onReject,
  onCustomize,
  onLearnMore,
}: {
  onAccept: () => void;
  onReject: () => void;
  onCustomize: () => void;
  onLearnMore?: () => void;
}) {
  return (
    <section
      role="region"
      aria-label="Cookie consent"
      className="cookie-consent-bar pointer-events-auto fixed inset-x-0 bottom-0 z-[600] flex justify-center px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 md:px-4 md:pb-4 md:pt-2"
    >
      <div className="cookie-consent-panel flex w-full max-w-5xl flex-col gap-2 rounded-xl border border-[#0c3070] bg-[#0a255d] p-3 shadow-[0_8px_28px_rgba(10,37,93,0.4)] sm:flex-row sm:items-center sm:gap-4 sm:rounded-2xl sm:p-5">
        <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center sm:gap-3">
          <span
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-900 ring-1 ring-amber-200/80 min-[380px]:flex sm:h-10 sm:w-10"
            aria-hidden
          >
            <Cookie className="h-4 w-4 shrink-0 text-amber-900 sm:h-5 sm:w-5" strokeWidth={2.25} aria-hidden />
          </span>
          <p className="text-[12px] leading-[1.35] text-white/90 sm:text-sm sm:leading-5">
            We use cookies to improve your experience.{" "}
            <Link
              href={ROUTES.cookiePolicy}
              className="font-semibold text-white underline decoration-white/50 underline-offset-2 hover:decoration-white"
              onClick={() => onLearnMore?.()}
            >
              Learn more
            </Link>
          </p>
        </div>
        <div className="flex flex-nowrap gap-1.5 sm:shrink-0 sm:justify-end sm:gap-2 sm:flex-wrap">
          <button type="button" onClick={onReject} className={outlineBtn}>
            Reject
          </button>
          <button type="button" onClick={onCustomize} className={outlineBtn}>
            Customize
          </button>
          <button type="button" onClick={onAccept} className={primaryBtn}>
            Accept
          </button>
        </div>
      </div>
    </section>
  );
}