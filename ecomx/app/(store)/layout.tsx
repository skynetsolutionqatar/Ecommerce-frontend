import { Suspense } from "react";
import Script from "next/script";
import { MOBILE_APPEARANCE_BOOTSTRAP_SCRIPT } from "@/lib/store/mobile-appearance-bootstrap";
import AppToaster from "@/components/AppToaster";
import StoreProvider from "@/components/StoreProvider";
import StoreShell from "@/components/store/StoreShell";
import StoreThemeGuard from "@/components/store/StoreThemeGuard";
import GuestActivityTracker from "@/components/store/GuestActivityTracker";
import CookieConsentHost from "@/components/store/CookieConsentHost";
import MobileBrowserChrome from "@/components/store/MobileBrowserChrome";
import PushRegistration from "@/components/store/PushRegistration";
import PushPromptHost from "@/components/store/PushPromptHost";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Script id="mobile-appearance-bootstrap" strategy="beforeInteractive">
        {MOBILE_APPEARANCE_BOOTSTRAP_SCRIPT}
      </Script>
      <StoreProvider>
        <StoreThemeGuard />
        <MobileBrowserChrome />
        <GuestActivityTracker />
        <PushRegistration />
        <PushPromptHost />
        <StoreShell>{children}</StoreShell>
        <CookieConsentHost />
        <AppToaster />
      </StoreProvider>
    </Suspense>
  );
}
