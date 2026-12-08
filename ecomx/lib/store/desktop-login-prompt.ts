export const DESKTOP_LOGIN_PROMPT_DISMISSED_KEY = "skynet_desktop_login_prompt_dismissed";
export const DESKTOP_LOGIN_PROMPT_SHOWN_KEY = "skynet_desktop_login_prompt_shown";
export const DESKTOP_LOGIN_PROMPT_FIRE_AT_KEY = "skynet_desktop_login_prompt_fire_at";

export const DESKTOP_LOGIN_PROMPT_DELAY_MS_MIN = 5000;
export const DESKTOP_LOGIN_PROMPT_DELAY_MS_MAX = 7000;

export function desktopLoginPromptDelayMs(): number {
  const span = DESKTOP_LOGIN_PROMPT_DELAY_MS_MAX - DESKTOP_LOGIN_PROMPT_DELAY_MS_MIN;
  return DESKTOP_LOGIN_PROMPT_DELAY_MS_MIN + Math.floor(Math.random() * (span + 1));
}

export function isDesktopLoginPromptDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return sessionStorage.getItem(DESKTOP_LOGIN_PROMPT_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function isDesktopLoginPromptShown(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return sessionStorage.getItem(DESKTOP_LOGIN_PROMPT_SHOWN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markDesktopLoginPromptShown(): void {
  try {
    sessionStorage.setItem(DESKTOP_LOGIN_PROMPT_SHOWN_KEY, "1");
  } catch {
    /* ignore */
  }
}

/** One fire time per tab — survives route changes and shell remounts. */
export function desktopLoginPromptFireAtMs(): number {
  if (typeof window === "undefined") return Date.now() + DESKTOP_LOGIN_PROMPT_DELAY_MS_MIN;
  try {
    const raw = sessionStorage.getItem(DESKTOP_LOGIN_PROMPT_FIRE_AT_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) return parsed;
    }
    const fireAt = Date.now() + desktopLoginPromptDelayMs();
    sessionStorage.setItem(DESKTOP_LOGIN_PROMPT_FIRE_AT_KEY, String(fireAt));
    return fireAt;
  } catch {
    return Date.now() + desktopLoginPromptDelayMs();
  }
}

export function dismissDesktopLoginPrompt(): void {
  try {
    sessionStorage.setItem(DESKTOP_LOGIN_PROMPT_DISMISSED_KEY, "1");
    sessionStorage.setItem(DESKTOP_LOGIN_PROMPT_SHOWN_KEY, "1");
  } catch {
    /* ignore */
  }
}

const SUPPRESS_PATH_PREFIXES = [
  "/login",
  "/register",
  "/checkout",
  "/admin",
  "/forgot-password",
  "/reset-password",
];

export function shouldSuppressDesktopLoginPrompt(pathname: string): boolean {
  return SUPPRESS_PATH_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}