"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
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

export function useMobileAppearance() {
  const preference = useSyncExternalStore(subscribe, getPreferenceSnapshot, () => "system" as const);
  const [effective, setEffective] = useState<MobileAppearanceEffective>("light");

  useEffect(() => {
    setEffective(resolveMobileAppearance(preference));
  }, [preference]);

  const setPreference = useCallback((next: MobileAppearancePreference) => {
    writeMobileAppearancePreference(next);
    setEffective(resolveMobileAppearance(next));
  }, []);

  return { preference, effective, setPreference };
}