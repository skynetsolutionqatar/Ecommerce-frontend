"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { AUTH_ROUTES } from "@/lib/config";
import { getAuthErrorMessage } from "@/lib/api/auth-errors";
import { getApiFieldErrors, getApiErrorMessage } from "@/lib/api/errors";
import { getResetPasswordFieldErrors } from "@/lib/auth/password-rules";
import AuthFormError from "@/components/auth/AuthFormError";
import { AuthSuccessState } from "@/components/auth/AuthShell";
import { AuthStoreFormShell } from "@/components/auth/AuthStoreFormShell";
import {
  MobileAuthPasswordField,
  MobileAuthPrimaryButton,
} from "@/components/auth/mobile-auth-ui";

type ResetField = "newPassword" | "confirmPassword";

export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { resetPassword, loading, clearError, setError } = useAuth();
  const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ResetField, string>>>({});
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    if (!token.trim()) {
      setError("Invalid or missing reset link. Request a new one.");
      return;
    }
    const resetErrors = getResetPasswordFieldErrors(form);
    if (Object.keys(resetErrors).length > 0) {
      setFieldErrors(resetErrors);
      return;
    }
    try {
      await resetPassword({
        token: token.trim(),
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      setForm({ newPassword: "", confirmPassword: "" });
      setSuccess(true);
    } catch (err) {
      const apiFieldErrors = getApiFieldErrors(err);
      const mapped: Partial<Record<ResetField, string>> = {};
      if (apiFieldErrors.newPassword) mapped.newPassword = apiFieldErrors.newPassword;
      if (apiFieldErrors.confirmPassword) mapped.confirmPassword = apiFieldErrors.confirmPassword;
      if (apiFieldErrors.password) mapped.newPassword = apiFieldErrors.password;
      if (Object.keys(mapped).length === 0) {
        const msg = getApiErrorMessage(err, "");
        if (/different from current password/i.test(msg)) {
          mapped.newPassword = "New password must be different from current password";
        }
      }
      if (Object.keys(mapped).length > 0) {
        setFieldErrors(mapped);
        clearError();
        return;
      }
      setError(getAuthErrorMessage(err, "resetPassword"));
    }
  };

  if (!token.trim()) {
    return (
      <AuthStoreFormShell
        title="Reset link invalid"
        subtitle="This password reset link is missing or invalid."
      >
        <p className="text-center text-sm text-gray-600">
          <Link href={AUTH_ROUTES.forgotPassword} className="font-bold text-[#0d5d45] hover:underline">
            Request a new reset link
          </Link>
        </p>
      </AuthStoreFormShell>
    );
  }

  if (success) {
    return (
      <AuthStoreFormShell title="Password updated" subtitle="You can sign in with your new password.">
        <AuthSuccessState title="Password updated" message="Your password has been reset successfully." />
        <button
          type="button"
          onClick={() => router.replace(AUTH_ROUTES.login)}
          className="mt-4 w-full rounded-lg bg-[#0a255d] py-2.5 text-sm font-bold text-white"
        >
          Sign in
        </button>
      </AuthStoreFormShell>
    );
  }

  return (
    <AuthStoreFormShell
      title="New password"
      subtitle="Choose a new password — it must differ from your current one."
      footer={
        <p className="text-[13px] text-gray-500">
          Remember your password?{" "}
          <Link href={AUTH_ROUTES.login} className="font-extrabold text-[#0d5d45] hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-2.5 md:gap-3">
        <AuthFormError />
        <MobileAuthPasswordField
          id="newPassword"
          label="New password"
          value={form.newPassword}
          onChange={(newPassword) => {
            setFieldErrors((prev) => {
              if (!prev.newPassword) return prev;
              const next = { ...prev };
              delete next.newPassword;
              return next;
            });
            setForm((f) => ({ ...f, newPassword }));
          }}
          placeholder="Enter new password"
          autoComplete="new-password"
          error={fieldErrors.newPassword}
        />
        <MobileAuthPasswordField
          id="confirmPassword"
          label="Confirm new password"
          value={form.confirmPassword}
          onChange={(confirmPassword) => {
            setFieldErrors((prev) => {
              if (!prev.confirmPassword) return prev;
              const next = { ...prev };
              delete next.confirmPassword;
              return next;
            });
            setForm((f) => ({ ...f, confirmPassword }));
          }}
          placeholder="Re-enter new password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
        />
        <MobileAuthPrimaryButton loading={loading} loadingLabel="Updating…" label="Update password" />
      </form>
    </AuthStoreFormShell>
  );
}