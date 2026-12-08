"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { ADMIN_ROUTES, AUTH_ROUTES, canAccessAdminPanel, getPostAuthRedirect, sanitizeRedirectPath } from "@/lib/config";
import { API_CONFIG } from "@/lib/config";
import { useAuthStore, selectIsAuthenticated } from "@/store/auth.store";
import { getSessionExpiredMessage, isAuthSessionReason } from "@/lib/api/auth-errors";
import { ROUTE_PREFIX } from "@/lib/Constant";
import AuthFormError from "@/components/auth/AuthFormError";
import AuthPageAltSignIn from "@/components/auth/AuthPageAltSignIn";
import { AuthPageModeSwitch } from "@/components/auth/AuthPageModeSwitch";
import { AuthStoreFormShell } from "@/components/auth/AuthStoreFormShell";
import EmailOtpForm from "@/components/auth/EmailOtpForm";
import OtpChannelPicker, { type OtpChannel } from "@/components/auth/OtpChannelPicker";
import PhoneOtpForm from "@/components/auth/PhoneOtpForm";
import WhatsAppOtpForm from "@/components/auth/WhatsAppOtpForm";
import {
  MobileAuthField,
  MobileAuthPasswordField,
  MobileAuthPrimaryButton,
  mobileAuthInputClass,
} from "@/components/auth/mobile-auth-ui";
import type { StoreUser } from "@/lib/types";

const authTextActionClass =
  "text-center text-sm font-bold text-[#0d5d45] hover:underline disabled:opacity-60";

type LoginMethod = "email" | "otp";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect");
  const redirectParam = rawRedirect ? sanitizeRedirectPath(rawRedirect) : null;
  const { login, loading, setError, clearError } = useAuth();
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const role = useAuthStore((s) => s.user?.role);
  const showDashboardLink = isAuthenticated && canAccessAdminPanel(role);
  const [form, setForm] = useState({ email: "", password: "" });
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("email");
  const [otpChannel, setOtpChannel] = useState<OtpChannel | null>(null);

  useEffect(() => {
    if (!isAuthSessionReason(searchParams.get("reason"))) return;
    if (redirectParam && !redirectParam.startsWith(ROUTE_PREFIX.ADMIN)) return;
    setError(getSessionExpiredMessage());
  }, [searchParams, redirectParam, setError]);

  useEffect(() => {
    if (searchParams.get("method") !== "otp" || !API_CONFIG.otpLoginEnabled) return;
    setLoginMethod("otp");
  }, [searchParams]);

  const registerHref = redirectParam
    ? `${AUTH_ROUTES.register}?redirect=${encodeURIComponent(redirectParam)}`
    : AUTH_ROUTES.register;
  const loginHref = redirectParam
    ? `${AUTH_ROUTES.login}?redirect=${encodeURIComponent(redirectParam)}`
    : AUTH_ROUTES.login;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    try {
      await login(form, redirectParam ?? undefined);
    } catch {
      // Shown via AuthFormError
    }
  };

  const completeOtpSignIn = useCallback(
    (_user: StoreUser) => {
      const nextRole = useAuthStore.getState().user?.role;
      const destination = getPostAuthRedirect(nextRole, redirectParam);
      if (destination) {
        router.replace(destination);
      }
    },
    [redirectParam, router]
  );

  const otpPanel = API_CONFIG.otpLoginEnabled && loginMethod === "otp";

  const otpBody = (
    <div className="flex flex-col gap-2.5">
      <AuthFormError />
      {otpChannel === "sms" ? (
        <PhoneOtpForm onSignedIn={completeOtpSignIn} />
      ) : otpChannel === "email" ? (
        <EmailOtpForm
          onSignedIn={completeOtpSignIn}
          onChangeMethod={() => {
            clearError();
            setOtpChannel(null);
          }}
        />
      ) : otpChannel === "whatsapp" ? (
        <WhatsAppOtpForm
          onSignedIn={completeOtpSignIn}
          onChangeMethod={() => {
            clearError();
            setOtpChannel(null);
          }}
        />
      ) : (
        <OtpChannelPicker
          onSelect={(channel) => {
            clearError();
            setOtpChannel(channel);
          }}
        />
      )}
      {otpChannel ? (
        <button
          type="button"
          onClick={() => {
            clearError();
            setOtpChannel(null);
          }}
          className={authTextActionClass}
        >
          Choose another method
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => {
          clearError();
          setOtpChannel(null);
          setLoginMethod("email");
        }}
        className={authTextActionClass}
      >
        Use password instead
      </button>
      <AuthPageAltSignIn
        mode="login"
        storeChrome
        otpActive
        disabled={loading}
        redirectParam={redirectParam}
        onOtp={() => {
          clearError();
          setOtpChannel(null);
          setLoginMethod("otp");
        }}
      />
    </div>
  );

  const emailBody = (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-2.5">
      {showDashboardLink && redirectParam?.startsWith(ROUTE_PREFIX.ADMIN) ? (
        <Link
          href={redirectParam ?? ADMIN_ROUTES.dashboard}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#0d5d45]/20 bg-[#0d5d45]/5 px-4 py-2.5 text-sm font-bold text-[#0d5d45] transition hover:bg-[#0d5d45]/10"
        >
          Go to dashboard
        </Link>
      ) : null}
      <AuthFormError />
      <MobileAuthField label="Email address">
        <input
          id="email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className={mobileAuthInputClass}
          placeholder="you@company.com"
          autoComplete="email"
        />
      </MobileAuthField>
      <MobileAuthPasswordField
        id="password"
        label="Password"
        value={form.password}
        onChange={(password) => setForm((f) => ({ ...f, password }))}
        placeholder="Enter your password"
        autoComplete="current-password"
      />
      <div className="text-right">
        <Link href={AUTH_ROUTES.forgotPassword} className="text-sm font-extrabold text-[#0d5d45]">
          Forgot password?
        </Link>
      </div>
      <MobileAuthPrimaryButton loading={loading} loadingLabel="Signing in…" label="Sign in" />
      <AuthPageAltSignIn
        mode="login"
        storeChrome
        disabled={loading}
        redirectParam={redirectParam}
        onOtp={() => {
          clearError();
          setOtpChannel(null);
          setLoginMethod("otp");
        }}
      />
    </form>
  );

  return (
    <AuthStoreFormShell
      title="Sign in to your account"
      subtitle="Sign in to track orders, keep your wishlist and check out faster."
      footer={
        <AuthPageModeSwitch loginHref={loginHref} registerHref={registerHref} active="login" />
      }
    >
      {otpPanel ? otpBody : emailBody}
    </AuthStoreFormShell>
  );
}