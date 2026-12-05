"use client";

import type { CSSProperties } from "react";

function cn(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/** Theme-aware block — uses `--mobile-skeleton-*` from globals (light + dark). */
export function MobileSkeleton({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <span aria-hidden className={cn("mobile-skeleton block animate-pulse", className)} style={style} />;
}

export function MobileProductGridCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <article key={i} className="mobile-glass-panel flex flex-col overflow-hidden rounded-xl p-0">
          <MobileSkeleton className="aspect-[3/4] w-full rounded-none" />
          <div className="space-y-2 p-2.5">
            <MobileSkeleton className="h-2.5 w-16 rounded" />
            <MobileSkeleton className="h-3 w-full rounded" />
            <MobileSkeleton className="h-3 w-4/5 rounded" />
            <MobileSkeleton className="mt-1 h-4 w-24 rounded" />
          </div>
        </article>
      ))}
    </>
  );
}

/** Horizontal rail card (empty cart suggestions). */
export function MobileProductRailCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="mobile-glass-panel w-[132px] shrink-0 overflow-hidden rounded-lg">
          <MobileSkeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-2 px-2 pb-3 pt-2">
            <MobileSkeleton className="h-3 w-full rounded" />
            <MobileSkeleton className="h-3 w-3/4 rounded" />
            <MobileSkeleton className="h-4 w-20 rounded" />
            <MobileSkeleton className="h-7 w-full rounded-md" />
          </div>
        </div>
      ))}
    </>
  );
}

/** Mobile product detail — gallery, title, price, CTAs (per-section, not full-page blank). */
export function MobileSearchSuggestionRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3 px-4 pt-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <MobileSkeleton className="h-12 w-12 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 space-y-2">
            <MobileSkeleton className="h-3 w-[80%] rounded" />
            <MobileSkeleton className="h-2.5 w-[40%] rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Cart line + bill block placeholders (sync cart UI shape while related APIs load). */
export function MobileCartLineItemSkeleton({ count = 1 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <article key={i} className="mobile-glass-panel flex flex-col gap-3 rounded-xl p-3.5">
          <div className="flex gap-3">
            <MobileSkeleton className="h-[84px] w-[84px] shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <MobileSkeleton className="h-3.5 w-full rounded" />
              <MobileSkeleton className="h-3.5 w-[75%] rounded" />
              <MobileSkeleton className="h-4 w-20 rounded" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <MobileSkeleton className="h-[42px] flex-1 rounded-lg" />
            <MobileSkeleton className="h-[42px] flex-[1.2] rounded-lg" />
            <MobileSkeleton className="h-[42px] w-[42px] shrink-0 rounded-lg" />
          </div>
        </article>
      ))}
    </>
  );
}

export function MobileCartBillDetailsSkeleton() {
  return (
    <section className="mobile-glass-panel space-y-2.5 rounded-xl p-4">
      <MobileSkeleton className="h-4 w-28 rounded" />
      <div className="flex justify-between gap-4">
        <MobileSkeleton className="h-3 w-20 rounded" />
        <MobileSkeleton className="h-3 w-16 rounded" />
      </div>
      <div className="flex justify-between gap-4">
        <MobileSkeleton className="h-3 w-16 rounded" />
        <MobileSkeleton className="h-3 w-20 rounded" />
      </div>
      <div className="flex justify-between gap-4 border-t border-dashed border-[color:var(--mobile-chrome-header-border)] pt-2.5">
        <MobileSkeleton className="h-4 w-14 rounded" />
        <MobileSkeleton className="h-4 w-20 rounded" />
      </div>
    </section>
  );
}

export function MobileProductDetailSkeleton() {
  return (
    <div className="mobile-canvas-bg pb-8 md:hidden">
      <div
        className="flex items-center gap-2 border-b px-2 pb-3"
        style={{ paddingTop: "max(10px, env(safe-area-inset-top))" }}
      >
        <MobileSkeleton className="h-10 w-10 shrink-0 rounded-full" />
        <MobileSkeleton className="h-4 w-28 rounded" />
        <MobileSkeleton className="ml-auto h-10 w-10 shrink-0 rounded-full" />
      </div>
      <MobileSkeleton className="aspect-square w-full max-h-[min(72vw,420px)] rounded-none" />
      <div className="mobile-glass-panel mx-3 mt-3 space-y-3 rounded-2xl p-4">
        <MobileSkeleton className="h-3 w-24 rounded" />
        <MobileSkeleton className="h-6 w-full rounded" />
        <MobileSkeleton className="h-6 w-[88%] rounded" />
        <MobileSkeleton className="h-5 w-32 rounded" />
        <MobileSkeleton className="h-4 w-40 rounded" />
        <MobileSkeleton className="mt-2 h-12 w-full rounded-lg" />
        <MobileSkeleton className="h-12 w-full rounded-lg" />
      </div>
      <div className="mx-3 mt-4 space-y-2">
        <MobileSkeleton className="h-4 w-36 rounded" />
        <MobileSkeleton className="h-3 w-full rounded" />
        <MobileSkeleton className="h-3 w-full rounded" />
        <MobileSkeleton className="h-3 w-2/3 rounded" />
      </div>
      <div className="mx-3 mt-6">
        <MobileSkeleton className="mb-3 h-4 w-44 rounded" />
        <div className="flex gap-2.5 overflow-hidden pb-2">
          <MobileProductRailCardSkeleton count={3} />
        </div>
      </div>
    </div>
  );
}