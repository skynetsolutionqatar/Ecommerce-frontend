/** Dashboard chart helpers — formatting & data shaping for Recharts. */

export function formatChartAxis(value: number): string {
  const n = Number(value);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}k`;
  return String(n);
}
export function formatTrend(value: number, direction: "up" | "down"): string {
  const sign = direction === "up" ? "+" : "-";
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}

export function toSeriesData(values: number[], labelKey = "i", valueKey = "value") {
  return values.map((value, i) => ({ [labelKey]: i, [valueKey]: value }));
}

/** atReport-inspired accent palette (demo.atreport.online). */
export const CHART_COLORS = {
  primary: "#2DD4BF",
  secondary: "#38BDF8",
  tertiary: "#14B8A6",
  quaternary: "#A78BFA",
  quinary: "#FBBF24",
  accent: "#F87171",
  compare: "#94A3B8",
  barTop: "#5EEAD4",
  barBottom: "#0F766E",
  grid: "var(--chart-grid)",
  axis: "var(--chart-axis)",
  track: "var(--chart-track)",
} as const;

export const PIE_PALETTE = [
  "#FBBF24",
  "#2DD4BF",
  "#38BDF8",
  "#A78BFA",
  "#F87171",
  "#FB923C",
  "#34D399",
  "#64748B",
] as const;

export const BAR_FILL_CYCLE = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary,
  CHART_COLORS.quinary,
  CHART_COLORS.quaternary,
  CHART_COLORS.tertiary,
] as const;

function clampByte(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/** Lighten/darken a hex color for pie-slice gradients. */
export function shiftHex(hex: string, amount: number): string {
  const raw = hex.replace("#", "").trim();
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw.slice(0, 6);
  if (full.length !== 6 || Number.isNaN(Number.parseInt(full, 16))) return hex;
  const r = clampByte(Number.parseInt(full.slice(0, 2), 16) + amount);
  const g = clampByte(Number.parseInt(full.slice(2, 4), 16) + amount);
  const b = clampByte(Number.parseInt(full.slice(4, 6), 16) + amount);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function pieSliceGradientId(prefix: string, index: number) {
  return `${prefix}-pie-${index}`;
}

/** Soft radial-style linear gradient stops for a pie segment. */
export function pieSliceGradientStops(color: string) {
  return {
    start: shiftHex(color, 48),
    mid: color,
    end: shiftHex(color, -36),
  };
}

export const chartMargin = { top: 8, right: 8, left: 0, bottom: 0 };

export const axisTickStyle = {
  fontSize: 12,
  fill: CHART_COLORS.axis,
};

export const tooltipStyle = {
  contentStyle: {
    borderRadius: 8,
    border: "1px solid var(--border)",
    backgroundColor: "var(--popover)",
    color: "var(--popover-foreground)",
    fontSize: 12,
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  },
  labelStyle: {
    color: "var(--popover-foreground)",
  },
  itemStyle: {
    color: "var(--popover-foreground)",
  },
};
