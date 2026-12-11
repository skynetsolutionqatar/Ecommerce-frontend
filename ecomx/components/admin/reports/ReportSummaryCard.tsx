"use client";

import { Hash, type LucideIcon } from "lucide-react";
import {
  adminPanelCard,
  adminPanelCardPadding,
  adminStatIconWrap,
} from "@/lib/admin/card-styles";
import { cn } from "@/lib/utils";
import type { ReportSummaryItem } from "@/types/reports.types";

interface ReportSummaryCardProps {
  items: ReportSummaryItem[];
  loading?: boolean;
}

function ReportSummaryCard({ items, loading }: ReportSummaryCardProps) {
  if (!items.length) return null;

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
        loading && "pointer-events-none opacity-60"
      )}
    >
      {items.map((item, index) => {
        const highlight = /total|revenue|sales|grand/i.test(item.label) && index === items.length - 1;
        const Icon: LucideIcon = Hash;

        return (
          <SummaryStatTile
            key={item.label}
            highlight={highlight}
            label={item.label}
            value={item.value}
            Icon={Icon}
          />
        );
      })}
    </div>
  );
}

function SummaryStatTile({
  highlight,
  label,
  value,
  Icon,
}: {
  highlight: boolean;
  label: string;
  value: string;
  Icon: LucideIcon;
}) {
  return (
    <article
      className={cn(
        adminPanelCard,
        adminPanelCardPadding,
        highlight && "ring-1 ring-indigo-500/25 dark:ring-indigo-400/30"
      )}
    >
      <div className="relative z-[1] flex items-start gap-2.5">
        <div
          className={cn(
            adminStatIconWrap,
            highlight && "border-indigo-500/30 bg-indigo-500/10 dark:bg-indigo-500/15"
          )}
        >
          <Icon
            className={cn(
              "h-4 w-4",
              highlight ? "text-indigo-600 dark:text-indigo-400" : "text-muted-foreground"
            )}
            strokeWidth={2.2}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">{label}</p>
          <p
            className={cn(
              "mt-2 truncate font-bold tracking-tight text-foreground",
              highlight ? "text-xl" : "text-lg"
            )}
          >
            {value}
          </p>
        </div>
      </div>
    </article>
  );
}

export default ReportSummaryCard;