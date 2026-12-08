import AppToaster from "@/components/AppToaster";
import Link from "next/link";
import { ROUTES } from "@/lib/routes";
import { type } from "@/lib/theme";

/** Centered split card on desktop; full-width form on mobile. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-mobile-root auth-split-layout flex min-h-dvh w-full flex-col">
      <div className="auth-split-layout__frame flex min-h-dvh w-full flex-1 flex-col md:min-h-0 md:flex-none md:items-stretch md:justify-center">
        <div className="auth-split-card flex min-h-dvh w-full flex-1 flex-col overflow-hidden bg-white md:max-h-[min(700px,94dvh)] md:max-w-[56rem] md:grid md:h-auto md:min-h-[36rem] md:grid-cols-[42%_1fr] md:rounded-2xl md:shadow-[0_18px_50px_rgba(15,23,42,0.12)]">
          <aside className="auth-split-card__brand relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0a255d] via-[#0d3278] to-[#1a4a9e] px-6 py-7 text-white md:flex md:px-7 md:py-8">
            <AuthAsideDecor />
            <div className="relative z-[1] flex flex-1 flex-col items-center justify-center px-3 text-center">
              <p className="text-sm font-medium text-white/80">Welcome to</p>
              <AuthAsideBrand />
              <p className="mt-5 max-w-[240px] text-[13px] leading-relaxed text-white/80">
                Your hub for orders, wishlists, and faster checkout across web and mobile.
              </p>
            </div>
            <Link
              href={ROUTES.shop}
              className="relative z-[1] text-center text-xs font-semibold text-white/70 hover:text-white hover:underline"
            >
              Continue shopping →
            </Link>
          </aside>

          <main className="auth-split-card__main flex min-h-0 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] md:items-center md:overflow-y-hidden md:justify-center md:px-5 md:py-5 lg:px-6">
            <div className="auth-split-card__form mx-auto w-full max-w-[400px] md:max-w-[22.5rem]">{children}</div>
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
        className="pointer-events-none absolute -left-10 top-8 h-40 w-40 rounded-full bg-white/[0.06]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -right-8 h-48 w-48 rounded-full border border-white/10"
      />
    </>
  );
}

function AuthAsideBrand() {
  return (
    <Link
      href={ROUTES.home}
      className="group relative z-[1] mt-3 inline-block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/45"
      aria-label="SKYNET — back to store home"
    >
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/95 shadow-lg ring-4 ring-white/20">
        <span className={`${type.display} text-2xl font-extrabold tracking-tight text-[#0a255d]`}>S</span>
      </span>
      <p className={`${type.display} mt-4 text-[1.75rem] font-extrabold leading-none tracking-tight`}>
        <span className="text-white">SKY</span>
        <span className="bg-gradient-to-br from-cyan-200 to-white bg-clip-text text-transparent">NET</span>
      </p>
      <span className={`${type.label} mt-2 block text-[10px] font-semibold tracking-wide text-white/65`}>
        Shop smarter, track faster
      </span>
    </Link>
  );
}