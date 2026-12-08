"use client";

import { memo } from "react";
import { pieSliceGradientId, pieSliceGradientStops } from "@/lib/admin/chart-utils";

type PieSliceGradientsProps = {
  prefix: string;
  colors: string[];
};

function PieSliceGradients({ prefix, colors }: PieSliceGradientsProps) {
  return (
    <defs>
      {colors.map((color, index) => {
        const stops = pieSliceGradientStops(color);
        const id = pieSliceGradientId(prefix, index);
        return (
          <linearGradient key={id} id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops.start} stopOpacity={1} />
            <stop offset="45%" stopColor={stops.mid} stopOpacity={1} />
            <stop offset="100%" stopColor={stops.end} stopOpacity={1} />
          </linearGradient>
        );
      })}
    </defs>
  );
}

export default memo(PieSliceGradients);