"use client";

import { memo } from "react";

export type ChartLegendItem = {
  label: string;
  color: string;
  variant?: "line" | "dashed";
};

function ChartSeriesLegend({ items }: { items: ChartLegendItem[] }) {
  if (items.length === 0) return null;

  return (
    <ul className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          {item.variant === "dashed" ? (
            <span
              className="inline-block h-0 w-5 border-t-2 border-dashed"
              style={{ borderColor: item.color }}
              aria-hidden
            />
          ) : (
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
              aria-hidden
            />
          )}
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export default memo(ChartSeriesLegend);