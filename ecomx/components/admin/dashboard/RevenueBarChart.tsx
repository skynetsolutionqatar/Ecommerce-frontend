"use client";

import { memo, useId, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from "recharts";
import type { RevenueTrendPoint } from "@/types/dashboard.types";
import {
  BAR_FILL_CYCLE,
  CHART_COLORS,
  axisTickStyle,
  chartMargin,
  formatChartAxis,
  tooltipStyle,
} from "@/lib/admin/chart-utils";
import { formatPrice } from "@/lib/utils";
import ChartContainer from "./ChartContainer";
import { ChartExpandDialog } from "./ChartExpandDialog";
import DashboardCard from "./DashboardCard";

interface RevenueBarChartProps {
  title: string;
  description?: string;
  points: RevenueTrendPoint[];
}

interface RevenueBarBodyProps {
  chartData: { month: string; revenue: number; fill: string }[];
  gradientId: string;
  height: number;
}

function RevenueBarBody({ chartData, gradientId, height }: RevenueBarBodyProps) {
  return (
    <ChartContainer height={height}>
      <BarChart data={chartData} margin={{ ...chartMargin, left: 4, bottom: 28, right: 8 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.barTop} stopOpacity={1} />
            <stop offset="100%" stopColor={CHART_COLORS.barBottom} stopOpacity={0.9} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ ...axisTickStyle, fontSize: 11 }}
          interval={0}
          angle={-24}
          textAnchor="end"
          height={56}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={axisTickStyle}
          tickFormatter={formatChartAxis}
          width={44}
        />
        <Tooltip
          formatter={(value) => [formatPrice(Number(value)), "Revenue"]}
          labelFormatter={(label) => `Month: ${label}`}
          {...tooltipStyle}
        />
        <Bar dataKey="revenue" radius={[10, 10, 4, 4]} maxBarSize={36}>
          {chartData.map((entry, index) => (
            <Cell
              key={`bar-${entry.month}`}
              fill={
                chartData.length <= 5
                  ? BAR_FILL_CYCLE[index % BAR_FILL_CYCLE.length]
                  : `url(#${gradientId})`
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function RevenueBarChart({ title, description, points }: RevenueBarChartProps) {
  const [expanded, setExpanded] = useState(false);
  const gradientId = useId().replace(/:/g, "");
  const expandedGradientId = useId().replace(/:/g, "");

  const chartData = useMemo(
    () =>
      points.map((p, index) => ({
        month: p.month,
        revenue: p.value,
        fill: BAR_FILL_CYCLE[index % BAR_FILL_CYCLE.length],
      })),
    [points]
  );

  return (
    <>
      <DashboardCard
        title={title}
        description={description}
        onExpand={() => setExpanded(true)}
        className="h-full"
      >
        <RevenueBarBody chartData={chartData} gradientId={gradientId} height={260} />
      </DashboardCard>

      <ChartExpandDialog
        open={expanded}
        onOpenChange={setExpanded}
        title={title}
        description={description}
      >
        <RevenueBarBody chartData={chartData} gradientId={expandedGradientId} height={420} />
      </ChartExpandDialog>
    </>
  );
}

export default memo(RevenueBarChart);