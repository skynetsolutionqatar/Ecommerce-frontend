import { Suspense } from "react";
import MobileViewportFix from "@/components/store/MobileViewportFix";
import AppToaster from "@/components/AppToaster";
import StoreProvider from "@/components/StoreProvider";
import StoreShell from "@/components/store/StoreShell";
import StoreThemeGuard from "@/components/store/StoreThemeGuard";
import MobileBrowserChrome from "@/components/store/MobileBrowserChrome";
import StoreDeferredHosts from "@/components/store/StoreDeferredHosts";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <StoreProvider>
        <MobileViewportFix />
        <StoreThemeGuard />
        <MobileBrowserChrome />
        <StoreShell>{children}</StoreShell>
        <StoreDeferredHosts />
        <AppToaster />
      </StoreProvider>
    </Suspense>
  );
}