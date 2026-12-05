/** UA helpers for push UI copy only — does not block registration (FCM `isSupported()` decides). */

export function isIosWebDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

export function isMacSafariBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  if (isIosWebDevice()) return false;
  const ua = navigator.userAgent;
  return /Macintosh|Mac OS X/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
}

export function webPushUnsupportedHint(): string | undefined {
  if (isIosWebDevice()) {
    return "On iPhone or iPad, use Safari → Share → Add to Home Screen, open the store from that icon, then turn notifications on. (Required by Apple for web alerts.)";
  }
  if (isMacSafariBrowser()) {
    return "In Safari on Mac: use Safari 16 or later and allow notifications for this site under Safari → Settings → Websites → Notifications.";
  }
  return undefined;
}