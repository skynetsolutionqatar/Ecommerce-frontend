"use client";

import { memo } from "react";
import { lazyClient } from "@/lib/lazy";
import type { DashboardStat } from "@/types/dashboard.types";
import { formatTrend } from "@/lib/admin/chart-utils";
import {
  adminPanelCard,
  adminPanelCardPadding,
  adminStatIconWrap,
  adminTrendPillDown,
  adminTrendPillUp,
} from "@/lib/admin/card-styles";
import { cn } from "@/lib/utils";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

const Sparkline = lazyClient(() => import("./Sparkline"), { ssr: false });
const ProgressRing = lazyClient(() => import("./ProgressRing"), { ssr: false });

interface StatCardProps {
  stat: DashboardStat;
}

function resolveStatIcon(id: string): LucideIcon {
  const key = id.toLowerCase();
  if (key.includes("revenue") || key.includes("sales") || key.includes("amount")) return DollarSign;
  if (key.includes("order")) return ShoppingCart;
  if (key.includes("customer") || key.includes("user") || key.includes("guest")) return Users;
  if (key.includes("product") || key.includes("stock") || key.includes("inventory")) return Package;
  if (key.includes("growth") || key.includes("trend")) return TrendingUp;
  return Activity;
}

function StatCard({ stat }: StatCardProps) {
  const isUp = stat.trend.direction === "up";
  const TrendIcon = isUp ? ArrowUpRight : ArrowDownRight;
  const StatIcon = resolveStatIcon(stat.id);

  return (
    <article className={cn(adminPanelCard, adminPanelCardPadding)}>
      <div className="relative z-[1] flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className={adminStatIconWrap}>
            <StatIcon className="h-5 w-5 opacity-90" strokeWidth={1.9} />
          </div>
          <p className="truncate text-sm font-medium text-slate-600 dark:text-slate-300">{stat.label}</p>
        </div>
        <span className={cn(isUp ? adminTrendPillUp : adminTrendPillDown)}>
          <TrendIcon size={12} strokeWidth={2.5} />
          {formatTrend(stat.trend.value, stat.trend.direction)}
        </span>
      </div>

      <div className="relative z-[1] mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.65rem]">
            {stat.value}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">vs previous period</p>
        </div>
        <div className="shrink-0 pb-0.5">
          {stat.ringPercent != null ? (
            <ProgressRing percent={stat.ringPercent} />
          ) : (
            <Sparkline
              data={stat.sparkline}
              type={stat.sparklineType}
              color={stat.sparklineColor}
            />
          )}
        </div>
      </div>
    </article>
  );
}

export default memo(StatCard);