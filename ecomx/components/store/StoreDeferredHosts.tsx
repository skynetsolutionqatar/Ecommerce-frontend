"use client";

import dynamic from "next/dynamic";

const GuestActivityTracker = dynamic(
  () => import("@/components/store/GuestActivityTracker"),
  { ssr: false, loading: () => null }
);
const CookieConsentHost = dynamic(
  () => import("@/components/store/CookieConsentHost"),
  { ssr: false, loading: () => null }
);
const PushRegistration = dynamic(
  () => import("@/components/store/PushRegistration"),
  { ssr: false, loading: () => null }
);
const PushPromptHost = dynamic(
  () => import("@/components/store/PushPromptHost"),
  { ssr: false, loading: () => null }
);

/** Non-critical store chunks — loaded after shell (smaller initial JS). */
export default function StoreDeferredHosts() {
  return (
    <>
      <GuestActivityTracker />
      <PushRegistration />
      <PushPromptHost />
      <CookieConsentHost />
    </>
  );
}