"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { backOrHome } from "@/lib/store/store-navigation";

const FORM_CARD =
  "mt-1.5 rounded-2xl border border-gray-200 bg-white p-3 shadow-[0_1px_3px_rgba(0,0,0,0.06)] md:mt-2.5 md:p-4";

/** Wordmark width — keep short viewports (e.g. 375×~690) scroll-free for OR + Google + footer. */
const AUTH_LOGO_WIDTH_PX = 152;

/** Login / register — pixel match to store mobile reference screens. */
export function AuthStoreFormShell({
  title,
  subtitle,
  children,
  footer,
  showBack = true,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  showBack?: boolean;
}) {
  const router = useRouter();

  return (
    <div className="auth-page-shell auth-store-form-shell min-h-full w-full bg-white">
      <div className="relative mx-auto w-full max-w-[440px] px-3.5 pb-[max(calc(8px+env(safe-area-inset-bottom,0px)),16px)] pt-[max(0px,env(safe-area-inset-top,0px))] md:px-4 md:pb-5 md:pt-2">
        {showBack ? (
          <button
            type="button"
            onClick={() => backOrHome(router)}
            aria-label="Back"
            className="absolute left-1 top-[max(0px,env(safe-area-inset-top,0px))] z-10 flex h-8 w-8 items-center justify-center border-0 bg-transparent text-gray-900"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2} />
          </button>
        ) : null}

        <div className="flex flex-col items-center px-7 pt-0 text-center md:px-2">
          <BrandLogo
            preferredWidth={AUTH_LOGO_WIDTH_PX}
            variant="auth"
            priority
            alt="Skynet Solution"
            className="w-full max-w-[152px]"
            imgClassName="mx-auto"
          />
          <h1 className="mt-1 text-[22px] font-extrabold leading-[26px] text-gray-900 md:text-[25px] md:leading-[30px]">
            {title}
          </h1>
          <p className="mt-0.5 max-w-[320px] text-[12px] leading-[16px] text-gray-500 md:text-[13px] md:leading-[18px]">
            {subtitle}
          </p>
        </div>

        <div className={FORM_CARD}>{children}</div>

        {footer ? <div className="mt-2 flex justify-center px-1 pb-0.5">{footer}</div> : null}
      </div>
    </div>
  );
}