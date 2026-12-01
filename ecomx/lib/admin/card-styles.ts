import { cn } from "@/lib/utils";

/** atReport-style glass panel — shared across dashboard, lists, forms, reports. */
export const adminPanelCard = cn(
  "admin-panel-card relative overflow-hidden rounded-2xl border border-border/70 bg-card/95 shadow-[0_10px_40px_rgba(15,23,42,0.06)] backdrop-blur-sm",
  "dark:border-white/10 dark:bg-card/75 dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
);

export const adminPanelCardPadding = "p-4 sm:p-5";
export const adminPanelCardPaddingLg = "p-5 sm:p-6";

export const adminStatIconWrap = cn(
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted/60",
  "text-foreground dark:border-white/10 dark:bg-white/[0.06]"
);

export const adminTrendPillBase =
  "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none";

export const adminTrendPillUp = cn(
  adminTrendPillBase,
  "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
);

export const adminTrendPillDown = cn(
  adminTrendPillBase,
  "bg-red-500/12 text-red-600 dark:bg-red-500/18 dark:text-red-400"
);

export const adminCardSubtitle = "mt-1 text-xs text-muted-foreground";