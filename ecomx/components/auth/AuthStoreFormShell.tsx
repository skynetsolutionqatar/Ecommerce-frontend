"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { backOrHome } from "@/lib/store/store-navigation";

const FORM_CARD =
  "mt-2 rounded-2xl border border-gray-200 bg-white p-3 shadow-[0_1px_3px_rgba(0,0,0,0.06)] md:mt-3 md:rounded-xl md:border-gray-100 md:bg-slate-50/35 md:p-4 md:shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_12px_rgba(15,23,42,0.05)]";

const AUTH_LOGO_WIDTH_PX = 152;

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
    <div className="auth-page-shell auth-store-form-shell w-full bg-white">
      <div className="w-full px-3.5 pb-[max(calc(12px+env(safe-area-inset-bottom,0px)),16px)] pt-[max(8px,env(safe-area-inset-top,0px))] md:px-0 md:pb-0 md:pt-0">
        {/* The logo PNG has ~35px of transparent padding top and bottom; pull it in so the form starts higher on phones. */}
        <div className="-mb-4 -mt-6 flex flex-col items-center px-3 pb-2 text-center md:hidden">
          <BrandLogo
            preferredWidth={AUTH_LOGO_WIDTH_PX}
            variant="auth"
            priority
            alt="Skynet Solution"
            className="w-full max-w-[152px]"
            imgClassName="mx-auto"
          />
        </div>

        <header className="mb-1 flex items-start gap-1 pb-2 md:mb-2 md:gap-2 md:pb-3">
          {showBack ? (
            <button
              type="button"
              onClick={() => backOrHome(router)}
              aria-label="Back"
              className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-0 bg-transparent text-gray-900 hover:bg-gray-100 md:mt-1.5"
            >
              <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={2.25} />
            </button>
          ) : (
            <span className="hidden w-9 shrink-0 md:block" aria-hidden />
          )}
          <div className="min-w-0 flex-1 py-0.5 text-center md:text-left md:pr-2">
            <h1 className="text-[24px] font-extrabold leading-[1.2] tracking-tight text-[#0a255d] md:text-[30px] md:leading-[1.15]">
              {title}
            </h1>
            <p className="mt-2 max-w-[28rem] text-[12px] leading-snug text-gray-500 md:mt-2.5 md:text-[14px] md:leading-relaxed">
              {subtitle}
            </p>
          </div>
          {showBack ? <span className="w-9 shrink-0 md:hidden" aria-hidden /> : null}
        </header>

        <div className={`${FORM_CARD} auth-store-form-shell__fields`}>{children}</div>

        {footer ? <div className="mt-3 md:mt-4">{footer}</div> : null}
      </div>
    </div>
  );
}