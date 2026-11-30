"use client";

import { API_CONFIG } from "@/lib/config";
import { useAuthPageGoogle } from "@/hooks/useAuthPageGoogle";

const storeGoogleBtnClass =
  "flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-bold text-gray-800 shadow-sm transition hover:border-gray-300 disabled:cursor-not-allowed disabled:opacity-70";

const desktopAltBtnClass =
  "flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-gray-200 bg-white px-2 py-3 text-[13px] font-bold text-gray-800 shadow-sm transition hover:border-[#4285F4]/35 disabled:cursor-not-allowed disabled:opacity-70";

function GoogleGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

/**
 * Alt sign-in under the primary action (Google + optional OTP on store auth pages).
 */
export default function AuthPageAltSignIn({
  mode,
  disabled,
  redirectParam,
  storeChrome = false,
  otpActive,
  onOtp,
  variant = "mobile",
}: {
  mode: "login" | "register";
  disabled?: boolean;
  redirectParam?: string | null;
  /** Compact store login/register page buttons (mobile web). */
  storeChrome?: boolean;
  otpActive?: boolean;
  onOtp: () => void;
  variant?: "mobile" | "desktop";
}) {
  const { showGoogle, googleLoading, handleGoogleSignIn } = useAuthPageGoogle(redirectParam);
  const showOtpButton = API_CONFIG.otpLoginEnabled && !otpActive;
  if (!showGoogle && !showOtpButton) return null;

  const paired = showGoogle && showOtpButton;
  const busy = disabled || googleLoading;
  const googleLabel =
    mode === "login"
      ? paired && storeChrome
        ? "Google"
        : storeChrome
          ? "Sign in with Google"
          : paired
            ? "Google"
            : "Continue with Google"
      : paired && storeChrome
        ? "Google"
        : storeChrome
          ? "Continue with Google"
          : paired
            ? "Google"
            : "Continue with Google";

  const otpLabel =
    mode === "login"
      ? paired && storeChrome
        ? "OTP"
        : "Sign in with OTP"
      : paired && storeChrome
        ? "OTP"
        : "Continue with OTP";

  return (
    <>
      <div className="flex items-center gap-2.5 py-0">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="text-xs font-medium text-gray-400">OR</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>
      <div className={paired ? "flex gap-2" : "flex flex-col gap-2.5"}>
        {showGoogle ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleSignIn()}
            className={
              paired
                ? `${storeChrome || variant === "mobile" ? storeGoogleBtnClass : desktopAltBtnClass} min-w-0 flex-1`
                : storeChrome || variant === "mobile"
                  ? storeGoogleBtnClass
                  : `${desktopAltBtnClass} w-full`
            }
            aria-label={mode === "login" ? "Sign in with Google" : "Sign up with Google"}
          >
            {googleLoading ? (
              <span className="inline-block h-[18px] w-[18px] animate-spin rounded-full border-2 border-[#4285F4]/25 border-t-[#4285F4]" />
            ) : (
              <>
                <GoogleGlyph />
                <span className="truncate">{googleLabel}</span>
              </>
            )}
          </button>
        ) : null}
        {showOtpButton ? (
          <button
            type="button"
            disabled={busy}
            onClick={onOtp}
            aria-pressed={otpActive}
            className={`${
              paired
                ? `${storeChrome || variant === "mobile" ? storeGoogleBtnClass : desktopAltBtnClass} min-w-0 flex-1`
                : storeGoogleBtnClass
            } ${otpActive ? "border-[#0d5d45] bg-[#0d5d45]/5 text-[#0d5d45]" : ""}`}
          >
            {otpLabel}
          </button>
        ) : null}
      </div>
    </>
  );
}