"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { API_CONFIG, AUTH_ROUTES, getPostAuthRedirect, sanitizeRedirectPath } from "@/lib/config";
import { useAuthStore } from "@/store/auth.store";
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
  MobileAuthPhoneField,
  MobileAuthPrimaryButton,
  mobileAuthInputClass,
} from "@/components/auth/mobile-auth-ui";
import { AuthSuccessState } from "@/components/auth/AuthShell";
import { getApiFieldErrors } from "@/lib/api/errors";
import { getAuthErrorMessage } from "@/lib/api/auth-errors";
import { defaultOtpCountry, type OtpPhoneCountry } from "@/lib/phone-otp";
import { getRegisterFieldError, normalizeRegisterPhone } from "@/lib/utils";
import type { StoreUser } from "@/lib/types";

const authTextActionClass =
  "text-center text-sm font-bold text-[#0d5d45] hover:underline disabled:opacity-60";

type RegisterField = "name" | "email" | "phone" | "password";
type RegisterMethod = "email" | "otp";

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect");
  const redirectParam = rawRedirect ? sanitizeRedirectPath(rawRedirect) : null;
  const { register, loading, clearError, setError } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RegisterField, string>>>({});
  const [registerMethod, setRegisterMethod] = useState<RegisterMethod>("email");
  const [otpChannel, setOtpChannel] = useState<OtpChannel | null>(null);
  const [phoneCountry, setPhoneCountry] = useState<OtpPhoneCountry>(defaultOtpCountry);

  const clearFieldError = (field: RegisterField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const loginHref = redirectParam
    ? `${AUTH_ROUTES.login}?redirect=${encodeURIComponent(redirectParam)}`
    : AUTH_ROUTES.login;
  const registerHref = redirectParam
    ? `${AUTH_ROUTES.register}?redirect=${encodeURIComponent(redirectParam)}`
    : AUTH_ROUTES.register;

  useEffect(() => {
    if (searchParams.get("method") !== "otp" || !API_CONFIG.otpLoginEnabled) return;
    setRegisterMethod("otp");
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setFieldErrors({});
    setSuccess(false);

    const validationError = getRegisterFieldError(form, phoneCountry);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      await register(
        {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: normalizeRegisterPhone(form.phone, phoneCountry),
        },
        redirectParam ?? undefined
      );
      setSuccess(true);
    } catch (err) {
      const apiFieldErrors = getApiFieldErrors(err);
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors);
        clearError();
        return;
      }
      setError(getAuthErrorMessage(err, "register"));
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

  const otpPanel = API_CONFIG.otpLoginEnabled && registerMethod === "otp";

  const registerFields = (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-2.5">
      <AuthFormError />
      <MobileAuthField label="Full name" error={fieldErrors.name}>
        <input
          id="name"
          type="text"
          required
          value={form.name}
          onChange={(e) => {
            clearFieldError("name");
            setForm((f) => ({ ...f, name: e.target.value }));
          }}
          className={`${mobileAuthInputClass} ${fieldErrors.name ? "border-red-400" : ""}`}
          placeholder="Your full name"
          autoComplete="name"
        />
      </MobileAuthField>
      <MobileAuthField label="Email address" error={fieldErrors.email}>
        <input
          id="email"
          type="email"
          required
          value={form.email}
          onChange={(e) => {
            clearFieldError("email");
            setForm((f) => ({ ...f, email: e.target.value }));
          }}
          className={`${mobileAuthInputClass} ${fieldErrors.email ? "border-red-400" : ""}`}
          placeholder="you@company.com"
          autoComplete="email"
        />
      </MobileAuthField>
      <MobileAuthPhoneField
        value={form.phone}
        country={phoneCountry}
        onCountryChange={setPhoneCountry}
        error={fieldErrors.phone}
        onChange={(phone) => {
          clearFieldError("phone");
          setForm((f) => ({ ...f, phone }));
        }}
      />
      <MobileAuthPasswordField
        id="password"
        label="Password"
        value={form.password}
        error={fieldErrors.password}
        onChange={(password) => {
          clearFieldError("password");
          setForm((f) => ({ ...f, password }));
        }}
        placeholder="Create a strong password"
        autoComplete="new-password"
      />
      <MobileAuthPrimaryButton loading={loading} loadingLabel="Creating account…" label="Create account" />
      <AuthPageAltSignIn
        mode="register"
        storeChrome
        disabled={loading}
        redirectParam={redirectParam}
        onOtp={() => {
          clearError();
          setOtpChannel(null);
          setRegisterMethod("otp");
        }}
      />
    </form>
  );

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
          setRegisterMethod("email");
        }}
        className={authTextActionClass}
      >
        Use email registration instead
      </button>
      <AuthPageAltSignIn
        mode="register"
        storeChrome
        otpActive
        disabled={loading}
        redirectParam={redirectParam}
        onOtp={() => {
          clearError();
          setOtpChannel(null);
          setRegisterMethod("otp");
        }}
      />
    </div>
  );

  if (success) {
    return (
      <AuthStoreFormShell
        title="You're all set!"
        subtitle="Your account has been created successfully."
        showBack={false}
        footer={
          <Link href="/" className="text-sm font-extrabold text-[#0d5d45] hover:underline">
            Continue shopping
          </Link>
        }
      >
        <AuthSuccessState title="Account created" message="Redirecting you…" />
      </AuthStoreFormShell>
    );
  }

  return (
    <AuthStoreFormShell
      title="Create your account"
      subtitle={
        API_CONFIG.registerAllowIndiaPhone
          ? "Use your email and a Qatar or India mobile number (testing)."
          : "Use your email and Qatar mobile number."
      }
      footer={
        <AuthPageModeSwitch loginHref={loginHref} registerHref={registerHref} active="register" />
      }
    >
      {otpPanel ? otpBody : registerFields}
    </AuthStoreFormShell>
  );
}