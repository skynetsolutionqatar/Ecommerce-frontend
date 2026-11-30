"use client";

import { useCallback, useEffect, useState } from "react";
import type { ShopViewMode } from "@/components/store/StoreProductCard";

const STORAGE_KEY = "skynet-mobile-shop-view";

function readStored(): ShopViewMode {
  if (typeof window === "undefined") return "grid";
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw === "list" ? "list" : "grid";
}

/** Mobile shop listing layout — grid (2 col) or list (1 col), persisted in localStorage. */
export function useMobileShopViewMode() {
  const [viewMode, setViewModeState] = useState<ShopViewMode>("grid");

  useEffect(() => {
    setViewModeState(readStored());
  }, []);

  const setViewMode = useCallback((next: ShopViewMode) => {
    setViewModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* quota / private mode */
    }
  }, []);

  return { viewMode, setViewMode };
}