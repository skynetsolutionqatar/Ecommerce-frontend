import type { Theme } from "@mapbox/search-js-web";
import { Colors } from "@/lib/theme";

/**
 * Search Box theme matching the store's form fields. Those stay white in both
 * appearances (dark mode only restyles the app chrome), so there is one theme.
 */
export function searchBoxTheme(): Theme {
  return {
    variables: {
      colorPrimary: Colors.base_color.slice(0, 7),
      colorText: "#111827",
      colorSecondary: "#6b7280",
      colorBackground: "#ffffff",
      colorBackgroundHover: "#f9fafb",
      border: "1px solid #e5e7eb",
      borderRadius: "0.75rem",
      boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
      fontFamily:
        'var(--font-urbanist), ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
      unit: "14px",
    },
  };
}
