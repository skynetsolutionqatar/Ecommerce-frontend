import { Suspense } from "react";
import MobileViewportFix from "@/components/store/MobileViewportFix";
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
      <StoreProvider>
        <MobileViewportFix />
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
