import AppToaster from "@/components/AppToaster";
import Link from "next/link";
import { ROUTES } from "@/lib/routes";
import { type } from "@/lib/theme";

/** Store + customer auth — full page on mobile; split card on desktop (md+). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-mobile-root flex min-h-dvh items-center justify-center bg-[#f3f4f6] px-4 py-4">
      <div className="flex w-full max-w-[min(100%,820px)] items-center justify-center">
        <div className="flex max-h-[min(760px,94dvh)] min-h-[min(520px,88dvh)] w-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)] md:min-h-[min(640px,90dvh)] md:flex-row">
          <aside className="relative hidden shrink-0 overflow-hidden bg-[#0a255d] p-6 text-white md:flex md:w-[min(42%,340px)] md:items-center md:justify-center md:p-7">
            <AuthAsideDecor />
            <div className="relative z-[1] flex w-full flex-col gap-4">
              <AuthAsideBrand />
              <div>
                <h2 className="text-lg font-extrabold leading-snug">Your account</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-white/85">
                  Sign in to track orders, save your wishlist, and check out faster across web and mobile.
                </p>
              </div>
              <Link
                href={ROUTES.shop}
                className="text-sm font-semibold text-white/90 underline-offset-2 hover:underline"
              >
                Continue shopping →
              </Link>
            </div>
          </aside>
          <main className="flex min-h-0 min-w-0 flex-1 flex-col justify-center overflow-x-hidden overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] py-4 md:py-7">
            <div className="relative flex w-full justify-center px-3 md:px-4">{children}</div>
          </main>
        </div>
      </div>
      <AppToaster />
    </div>
  );
}

function AuthAsideDecor() {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full border border-white/10"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full border border-white/[0.07]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute right-10 top-[42%] h-1.5 w-1.5 rounded-full bg-cyan-200/50 shadow-[0_0_12px_rgba(165,243,252,0.45)]"
      />
    </>
  );
}

function AuthAsideBrand() {
  return (
    <Link
      href={ROUTES.home}
      className="group relative z-[1] inline-block max-w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/45"
      aria-label="SKYNET — back to store home"
    >
      <p className={`${type.eyebrow} text-[9px] text-white/50`}>Skynet solution</p>
      <p className={`${type.display} mt-1 text-[2.15rem] font-extrabold leading-[0.95] tracking-tight`}>
        <span className="text-white">SKY</span>
        <span className="bg-gradient-to-br from-cyan-200 via-sky-100 to-white bg-clip-text text-transparent">
          NET
        </span>
      </p>
      <span
        className="mt-2 block h-0.5 w-11 rounded-full bg-gradient-to-r from-cyan-300/90 via-white/50 to-transparent transition-[width] duration-300 group-hover:w-14"
        aria-hidden
      />
      <span className={`${type.label} mt-1 block text-[10px] font-semibold tracking-wide text-white/65`}>
        Shop smarter, track faster
      </span>
    </Link>
  );
}