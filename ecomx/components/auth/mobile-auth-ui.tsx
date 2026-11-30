"use client";

import { useState } from "react";
import * as Icons from "@/components/Icons";

/** Mobile store auth — matches native / WhatsApp reference screens. */
export const MOBILE_AUTH_ACCENT = "#0d5d45";
export const MOBILE_AUTH_ACCENT_HOVER = "#0a4a38";

export const mobileAuthLinkClass = "font-extrabold text-[#0d5d45] hover:underline";

/** text-base (16px) prevents iOS Safari from zooming on input focus. */
export const mobileAuthInputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-base text-gray-900 outline-none transition placeholder:text-base placeholder:text-gray-400 focus:border-[#0d5d45] focus:ring-2 focus:ring-[#0d5d45]/10";

export function MobileAuthField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-[12px] font-bold text-gray-900 md:text-[13px]">{label}</label>
      {children}
      {error ? <p className="mt-1 text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  );
}

export function MobileAuthPrimaryButton({
  loading,
  loadingLabel,
  label,
}: {
  loading: boolean;
  loadingLabel: string;
  label: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex h-[46px] w-full items-center justify-center rounded-lg bg-[#0d5d45] text-base font-bold text-white transition hover:bg-[#0a4a38] disabled:cursor-not-allowed disabled:opacity-60 md:h-[48px]"
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          {loadingLabel}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

export function MobileAuthPasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  error,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <MobileAuthField label={label} error={error}>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${mobileAuthInputClass} pr-11`}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center border-0 bg-transparent text-gray-500"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <Icons.EyeOff /> : <Icons.Eye />}
        </button>
      </div>
    </MobileAuthField>
  );
}

export function MobileAuthPhoneField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (digits: string) => void;
  error?: string;
}) {
  return (
    <MobileAuthField label="Mobile number" error={error}>
      <div className="flex overflow-hidden rounded-lg border border-gray-200 bg-white focus-within:border-[#0d5d45] focus-within:ring-2 focus-within:ring-[#0d5d45]/10">
        <span className="flex items-center border-r border-gray-200 bg-gray-50 px-3 text-sm font-semibold text-gray-800">
          +974
        </span>
        <input
          id="mobile-phone"
          type="tel"
          inputMode="numeric"
          required
          maxLength={8}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="w-full border-0 bg-transparent px-3 py-3 text-base text-gray-900 outline-none placeholder:text-base placeholder:text-gray-400"
          placeholder="5555 1234"
          autoComplete="tel-national"
        />
      </div>
    </MobileAuthField>
  );
}