"use client";

import { useEffect, useMemo, useState } from "react";
import ResetPasswordForm from "./ResetPasswordForm";

const APP_SCHEME = "skynetstore";

function isMobileUserAgent(ua: string): boolean {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

function ResetPasswordGate() {
  const [showWebForm, setShowWebForm] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("token") ?? "";
    setToken(t);

    if (!t.trim()) {
      setShowWebForm(true);
      return;
    }

    const appHref = `${APP_SCHEME}://reset-password?token=${encodeURIComponent(t.trim())}`;
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    if (!isMobileUserAgent(ua)) {
      setShowWebForm(true);
      return;
    }

    const started = Date.now();
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = appHref;
    document.body.appendChild(iframe);

    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible" && Date.now() - started >= 900) {
        setShowWebForm(true);
      } else {
        setShowWebForm(true);
      }
      iframe.remove();
    }, 1200);

    try {
      window.location.href = appHref;
    } catch {
      setShowWebForm(true);
    }

    return () => {
      window.clearTimeout(timer);
      iframe.remove();
    };
  }, []);

  const appHref = useMemo(() => {
    if (!token.trim()) return null;
    return `${APP_SCHEME}://reset-password?token=${encodeURIComponent(token.trim())}`;
  }, [token]);

  if (!showWebForm) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <p className="text-lg font-bold text-gray-900">Opening SKYNET Store…</p>
        <p className="max-w-md text-sm text-gray-500">
          If the app does not open, you can continue resetting your password on the website.
        </p>
        {appHref ? (
          <a href={appHref} className="text-sm font-bold text-[#0a255d] underline underline-offset-4">
            Open in SKYNET Store app
          </a>
        ) : null}
        <button
          type="button"
          className="rounded-xl bg-[#0a255d] px-5 py-2.5 text-sm font-bold text-white"
          onClick={() => setShowWebForm(true)}
        >
          Continue on website
        </button>
      </div>
    );
  }

  return <ResetPasswordForm />;
}

export default function ResetPasswordPageClient() {
  return <ResetPasswordGate />;
}