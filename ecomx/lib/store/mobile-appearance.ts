export const MOBILE_APPEARANCE_KEY = "skynet_mobile_appearance";

export type MobileAppearancePreference = "light" | "dark" | "system";
export type MobileAppearanceEffective = "light" | "dark";

export function isMobileAppearancePreference(
  value: string | null | undefined
): value is MobileAppearancePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function readMobileAppearancePreference(): MobileAppearancePreference {
  if (typeof window === "undefined") return "system";
  try {
    const raw = localStorage.getItem(MOBILE_APPEARANCE_KEY);
    if (isMobileAppearancePreference(raw)) return raw;
  } catch {
    /* ignore */
  }
  return "system";
}

export function writeMobileAppearancePreference(preference: MobileAppearancePreference): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MOBILE_APPEARANCE_KEY, preference);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("skynet-mobile-appearance"));
}

export function resolveMobileAppearance(
  preference: MobileAppearancePreference
): MobileAppearanceEffective {
  if (preference === "light") return "light";
  if (preference === "dark") return "dark";
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function mobileAppearanceLabel(preference: MobileAppearancePreference): string {
  switch (preference) {
    case "light":
      return "Light";
    case "dark":
      return "Dark";
    default:
      return "System";
  }
}

export const MOBILE_APPEARANCE_EVENT = "skynet-mobile-appearance";