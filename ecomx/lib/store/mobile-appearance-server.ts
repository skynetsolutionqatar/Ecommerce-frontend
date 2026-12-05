import type { CSSProperties } from "react";
import type { MobileAppearanceEffective, MobileAppearancePreference } from "@/lib/store/mobile-appearance";
import { isMobileAppearancePreference } from "@/lib/store/mobile-appearance";

export function readAppearancePreferenceFromCookie(
  value: string | undefined
): MobileAppearancePreference {
  if (isMobileAppearancePreference(value)) return value;
  return "system";
}

/** SSR effective theme; `system` uses `Sec-CH-Prefers-Color-Scheme` when the browser sends it. */
export function resolveAppearanceForRequest(
  preference: MobileAppearancePreference,
  prefersColorScheme: string | null
): MobileAppearanceEffective {
  if (preference === "light") return "light";
  if (preference === "dark") return "dark";
  return prefersColorScheme === "dark" ? "dark" : "light";
}

export function mobileAppearanceHtmlStyle(effective: MobileAppearanceEffective): CSSProperties {
  const canvas = effective === "dark" ? "#0b1224" : "#eef1f7";
  return {
    colorScheme: effective,
    "--store-body-canvas": canvas,
    "--mobile-canvas": canvas,
  } as CSSProperties;
}