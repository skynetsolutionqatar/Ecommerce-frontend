/** Matches ecommerce-mobile-app `STORAGE_KEYS.THEME`. */
export const MOBILE_APPEARANCE_KEY = "skynet_theme";
const LEGACY_MOBILE_APPEARANCE_KEY = "skynet_mobile_appearance";

export const MOBILE_APPEARANCE_OPTIONS: readonly MobileAppearancePreference[] = [
  "system",
  "light",
  "dark",
];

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
    for (const key of [MOBILE_APPEARANCE_KEY, LEGACY_MOBILE_APPEARANCE_KEY]) {
      const raw = localStorage.getItem(key);
      if (isMobileAppearancePreference(raw)) return raw;
    }
  } catch {
    /* ignore */
  }
  return "system";
}

export function writeMobileAppearancePreference(preference: MobileAppearancePreference): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MOBILE_APPEARANCE_KEY, preference);
    localStorage.setItem(LEGACY_MOBILE_APPEARANCE_KEY, preference);
  } catch {
    /* ignore */
  }
  try {
    const maxAge = 60 * 60 * 24 * 365;
    document.cookie = `${MOBILE_APPEARANCE_KEY}=${encodeURIComponent(preference)};path=/;max-age=${maxAge};SameSite=Lax`;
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