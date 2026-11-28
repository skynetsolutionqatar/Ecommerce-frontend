"use client";

import { ChevronLeft, Home } from "lucide-react";

const photoBtn =
  "flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/95 text-gray-900 shadow-sm backdrop-blur-sm";

const barBtn =
  "flex h-11 w-11 items-center justify-center rounded-full border-0 bg-transparent text-gray-900";

type Variant = "photo" | "bar";

export default function MobileBackHomeButtons({
  onBack,
  onHome,
  variant = "photo",
  className = "",
}: {
  onBack: () => void;
  onHome: () => void;
  variant?: Variant;
  className?: string;
}) {
  const btn = variant === "photo" ? photoBtn : barBtn;
  const iconClass = variant === "photo" ? "h-5 w-5" : "h-6 w-6";

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button type="button" onClick={onBack} className={btn} aria-label="Back">
        <ChevronLeft className={iconClass} strokeWidth={2.2} aria-hidden />
      </button>
      <button type="button" onClick={onHome} className={btn} aria-label="Go to home">
        <Home className={iconClass} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}