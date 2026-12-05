"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  MOBILE_APPEARANCE_EVENT,
  type MobileAppearanceEffective,
  type MobileAppearancePreference,
  readMobileAppearancePreference,
  resolveMobileAppearance,
  writeMobileAppearancePreference,
} from "@/lib/store/mobile-appearance";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(MOBILE_APPEARANCE_EVENT, onStoreChange);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onMq = () => onStoreChange();
  mq.addEventListener("change", onMq);
  return () => {
    window.removeEventListener(MOBILE_APPEARANCE_EVENT, onStoreChange);
    mq.removeEventListener("change", onMq);
  };
}

function getPreferenceSnapshot(): MobileAppearancePreference {
  return readMobileAppearancePreference();
}

function getEffectiveSnapshot(): MobileAppearanceEffective {
  return resolveMobileAppearance(readMobileAppearancePreference());
}

export function useMobileAppearance() {
  const preference = useSyncExternalStore(subscribe, getPreferenceSnapshot, () => "system" as const);
  const effective = useSyncExternalStore(subscribe, getEffectiveSnapshot, () => "light" as const);

  const setPreference = useCallback((next: MobileAppearancePreference) => {
    writeMobileAppearancePreference(next);
  }, []);

  return { preference, effective, setPreference };
}