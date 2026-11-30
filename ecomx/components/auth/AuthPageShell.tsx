"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { backOrHome } from "@/lib/store/store-navigation";

/** Unified login / register chrome — compact on mobile, elevated card on md+. */
export function AuthPageShell({
  title,
  subtitle,
  children,
  footer,
  topSlot,
  showBack = true,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  topSlot?: ReactNode;
  showBack?: boolean;
}) {
  const router = useRouter();

  return (
    <div className="auth-page-shell auth-store-form-shell w-full bg-white">
      <div className="relative mx-auto w-full max-w-[460px] px-4 pb-[max(calc(12px+env(safe-area-inset-bottom,0px)),20px)] pt-[max(0px,env(safe-area-inset-top,0px))] md:px-6 md:pb-8 md:pt-2">
        {showBack ? (
          <button
            type="button"
            onClick={() => backOrHome(router)}
            aria-label="Back"
            className="absolute left-3 top-[max(0px,env(safe-area-inset-top,0px))] z-10 flex h-9 w-9 items-center justify-center border-0 bg-transparent text-gray-900 md:sr-only"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={2} />
          </button>
        ) : null}

        <div className="flex flex-col items-center px-6 pt-0 text-center md:px-2">
          <BrandLogo
            preferredWidth={152}
            variant="auth"
            priority
            alt="Skynet Solution"
            className="w-full max-w-[152px]"
            imgClassName="mx-auto"
          />
          <h1 className="mt-1 text-[22px] font-extrabold leading-[26px] tracking-tight text-gray-900 md:text-[28px] md:leading-8">
            {title}
          </h1>
          <p className="mt-0.5 max-w-[340px] text-[13px] leading-[18px] text-gray-500 md:text-sm md:leading-5">
            {subtitle}
          </p>
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.03] md:mt-4 md:rounded-3xl md:p-5 md:shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
          {topSlot ? <div className="mb-3.5">{topSlot}</div> : null}
          <div className="flex flex-col gap-3.5">{children}</div>
        </div>

        {footer ? <div className="mt-3 flex justify-center px-2 md:mt-4">{footer}</div> : null}

        {showBack ? (
          <button
            type="button"
            onClick={() => backOrHome(router)}
            className="mx-auto mt-4 hidden text-sm font-semibold text-gray-500 transition hover:text-[#0d5d45] md:block"
          >
            ← Back to store
          </button>
        ) : null}
      </div>
    </div>
  );
}