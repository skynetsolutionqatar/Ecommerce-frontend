import AppToaster from "@/components/AppToaster";

/** Store + customer auth — full white canvas, compact vertical rhythm (mobile + desktop). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-mobile-root">
      <main className="flex min-h-0 flex-1 flex-col items-stretch overflow-x-hidden overflow-y-auto overscroll-y-contain bg-white [-webkit-overflow-scrolling:touch] md:items-center md:justify-start md:pb-6 md:pt-2">
        <div className="relative w-full flex-1 bg-white md:max-w-[440px]">{children}</div>
      </main>
      <AppToaster />
    </div>
  );
}