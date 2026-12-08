"use client";

import { Moon, Sun } from "lucide-react";
import { useAdminTheme } from "@/hooks/useAdminTheme";
import { runAdminThemeTransition } from "@/lib/admin/theme-transition";
import { cn } from "@/lib/utils";

export default function AdminThemeToggle({ tone = "default" }: { tone?: "default" | "primary" }) {
  const { theme, toggleTheme } = useAdminTheme();
  const isDark = theme === "dark";

  const handleToggle = () => {
    runAdminThemeTransition(toggleTheme);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode" : "Dark mode"}
      className={cn(
        "admin-theme-toggle relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
        tone === "primary"
          ? "border-white/20 bg-white/10 text-white hover:bg-white/15"
          : "border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      {isDark ? <Sun size={18} className="shrink-0" aria-hidden /> : <Moon size={18} className="shrink-0" aria-hidden />}
    </button>
  );
}