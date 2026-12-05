"use client";

import { Search, Store } from "lucide-react";
import { Colors } from "@/lib/theme";

const HEADER_BG = "#0a255d";

export default function MobileSearchTrigger({
  onClick,
  label,
  hint,
  hintVisible = true,
  variant = "shop",
  ariaLabel,
}: {
  onClick: () => void;
  /** Primary text (home: prefix before animated hint). */
  label: string;
  hint?: string;
  hintVisible?: boolean;
  variant?: "home" | "shop";
  ariaLabel?: string;
}) {
  if (variant === "home") {
    return (
      <button
        type="button"
        onClick={onClick}
        className="mobile-home-search-bar flex h-[46px] w-full items-center gap-2 rounded-full border-0 bg-white px-3.5 text-left shadow-sm"
        aria-label={ariaLabel ?? "Search products"}
      >
        <Store
          className="mobile-home-search-store-icon h-[22px] w-[22px] shrink-0"
          style={{ color: HEADER_BG }}
          strokeWidth={1.8}
        />
        <span className="min-w-0 flex-1 truncate text-left text-[15px] leading-snug">
          <span className="mobile-home-search-prefix font-semibold text-gray-800">{label}</span>
          {hint ? (
            <span
              className="mobile-home-search-hint font-bold transition-opacity duration-300"
              style={{ color: HEADER_BG, opacity: hintVisible ? 1 : 0.35 }}
            >
              {hint}
            </span>
          ) : null}
        </span>
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
          style={{ background: Colors.base_color }}
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      className="mobile-search-field mobile-shop-search-trigger flex h-12 w-full items-center gap-2.5 rounded-full border px-4 text-left shadow-sm"
    >
      <Search className="mobile-chrome-field-icon h-5 w-5 shrink-0" strokeWidth={2} aria-hidden />
      <span className="mobile-chrome-muted min-w-0 flex-1 truncate text-base font-medium">{label}</span>
    </button>
  );
}