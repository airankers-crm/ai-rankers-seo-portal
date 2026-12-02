"use client";

import { memo } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
} from "recharts";

export type SparklinePoint = { value: number };

export const Sparkline = memo(function Sparkline({
  data,
  color = "#f26b38",
  height = 40,
  width = 120,
}: {
  data: SparklinePoint[];
  color?: string;
  height?: number;
  width?: number;
}) {
  if (data.length < 2) return null;

  const gradientId = `spark-${color.replace("#", "")}`;

  return (
    <div
      className="sparkline-wrap"
      style={{ width, height }}
      role="img"
      aria-label="Trend sparkline"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.2} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});
