"use client";

import { tw } from "@/lib/theme";

/** Guest empty states — sign in vs create account (store navigation callbacks). */
export default function GuestAuthButtonPair({
  onSignIn,
  onCreateAccount,
  layout = "stack",
  className = "",
  signInClassName,
  registerClassName,
}: {
  onSignIn: () => void;
  onCreateAccount: () => void;
  layout?: "stack" | "row";
  className?: string;
  signInClassName?: string;
  registerClassName?: string;
}) {
  const stack = layout === "stack";
  return (
    <div
      className={
        stack
          ? `flex flex-col items-center gap-2 ${className}`
          : `flex flex-wrap items-center justify-center gap-2 ${className}`
      }
    >
      <button
        type="button"
        onClick={onSignIn}
        className={signInClassName ?? `${tw.btnPrimary} ${stack ? "w-full max-w-sm" : ""}`}
      >
        Sign in
      </button>
      <button
        type="button"
        onClick={onCreateAccount}
        className={registerClassName ?? `${tw.btnOutline} ${stack ? "w-full max-w-sm" : ""}`}
      >
        Create account
      </button>
    </div>
  );
}