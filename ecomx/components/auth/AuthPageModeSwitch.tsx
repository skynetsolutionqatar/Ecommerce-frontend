"use client";

import Link from "next/link";

const pillBase =
  "inline-flex min-w-[7.5rem] flex-1 items-center justify-center rounded-full px-5 py-2.5 text-sm font-bold transition sm:min-w-[8.5rem] sm:flex-none";

/** Reference-style Sign up / Sign in toggles (separate routes, shared redirect). */
export function AuthPageModeSwitch({
  loginHref,
  registerHref,
  active,
}: {
  loginHref: string;
  registerHref: string;
  active: "login" | "register";
}) {
  return (
    <div className="flex w-full gap-3 pt-1 sm:justify-center">
      <Link
        href={registerHref}
        className={`${pillBase} ${
          active === "register"
            ? "border-0 bg-[#0a255d] text-white shadow-sm hover:bg-[#081f47]"
            : "border border-gray-300 bg-white text-gray-600 hover:border-[#0a255d]/35 hover:text-gray-900"
        }`}
      >
        Sign up
      </Link>
      <Link
        href={loginHref}
        className={`${pillBase} ${
          active === "login"
            ? "border-0 bg-[#0a255d] text-white shadow-sm hover:bg-[#081f47]"
            : "border border-gray-300 bg-white text-gray-600 hover:border-[#0a255d]/35 hover:text-gray-900"
        }`}
      >
        Sign in
      </Link>
    </div>
  );
}