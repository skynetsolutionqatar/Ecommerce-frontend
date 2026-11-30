"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_CONFIG } from "@/lib/config";
import {
  initializeGoogleSignIn,
  isGoogleOAuthConfigured,
  loadGoogleIdentityScript,
  promptGoogleSignIn,
} from "@/lib/google-oauth";
import { useAuth } from "@/hooks/useAuth";

/** Google One Tap for standalone login/register pages (mobile web shell). */
export function useAuthPageGoogle(redirectParam?: string | null) {
  const googleClientId = API_CONFIG.googleClientId.trim();
  const showGoogle = isGoogleOAuthConfigured(googleClientId);
  const { loginWithGoogle, setError } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const handlerRef = useRef<(credential: string) => void>(() => {});

  useEffect(() => {
    handlerRef.current = (credential: string) => {
      void (async () => {
        setGoogleLoading(true);
        try {
          await loginWithGoogle(credential, redirectParam ?? undefined);
        } catch {
          // useAuth sets error
        } finally {
          setGoogleLoading(false);
        }
      })();
    };
  }, [loginWithGoogle, redirectParam]);

  useEffect(() => {
    if (!showGoogle) return;
    void loadGoogleIdentityScript()
      .then(() => {
        initializeGoogleSignIn(googleClientId, (token) => {
          void handlerRef.current(token);
        });
      })
      .catch(() => {});
    return () => {
      if (typeof window !== "undefined") {
        window.google?.accounts?.id?.cancel();
      }
    };
  }, [googleClientId, showGoogle]);

  const handleGoogleSignIn = useCallback(async () => {
    if (!showGoogle) {
      setError(
        "Google sign-in is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID for this storefront deployment."
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await loadGoogleIdentityScript();
      initializeGoogleSignIn(googleClientId, (token) => {
        void handlerRef.current(token);
      });
      promptGoogleSignIn((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setGoogleLoading(false);
        }
      });
    } catch {
      setError("Could not load Google sign-in. Please try again.");
      setGoogleLoading(false);
    }
  }, [googleClientId, setError, showGoogle]);

  return { showGoogle, googleLoading, handleGoogleSignIn };
}