"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type ActivityPoint = {
  label: string;
  successful: number;
  failed: number;
};

export function ImportActivityChart({ data }: { data: ActivityPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-hairline text-xs text-ink-muted">
        No import activity recorded in this window yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="2 3"
            vertical={false}
            stroke="rgba(10, 8, 23, 0.08)"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#6e6c7b" }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#6e6c7b" }}
          />
          <Tooltip
            cursor={{ fill: "rgba(21, 8, 238, 0.05)" }}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderColor: "rgba(10, 8, 23, 0.14)",
              borderRadius: "10px",
              fontSize: "12px",
              color: "#0a0817",
            }}
          />
          <Bar
            dataKey="successful"
            name="Successful"
            fill="#1508ee"
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
          <Bar
            dataKey="failed"
            name="Failed"
            fill="#dc2626"
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
