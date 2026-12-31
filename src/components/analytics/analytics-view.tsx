"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAnalytics, type AnalyticsDto } from "@/lib/api";
import { ImportActivityChart } from "@/components/dashboard/import-activity-chart";

type Range = "7d" | "30d" | "90d";

const RANGES: { id: Range; label: string }[] = [
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
];

const TOOLTIP_STYLE = {
  backgroundColor: "#ffffff",
  borderColor: "rgba(10, 8, 23, 0.14)",
  borderRadius: "10px",
  fontSize: "12px",
  color: "#0a0817",
};

function BarSection({
  title,
  data,
  color,
}: {
  title: string;
  data: { label: string; count: number }[];
  color: string;
}) {
  return (
    <section className="rounded-2xl border border-hairline bg-surface-elevated p-5">
      <h2 className="mb-4 text-sm font-semibold text-foreground">{title}</h2>
      {data.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-hairline text-xs text-ink-muted">
          No data recorded yet.
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="rgba(10, 8, 23, 0.08)" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6e6c7b" }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6e6c7b" }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" fill={color} radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function AnalyticsView() {
  const [range, setRange] = useState<Range>("30d");
  const [data, setData] = useState<AnalyticsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getAnalytics(range));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live import efficiency and mapping breakdown from remote Cloudflare D1.
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Date range"
          className="inline-flex self-start rounded-full border border-hairline-strong bg-surface p-0.5 sm:self-auto"
        >
          {RANGES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={range === item.id}
              onClick={() => setRange(item.id)}
              className={`rounded-full px-3 py-1 font-mono text-xs font-medium ${
                range === item.id
                  ? "bg-surface-elevated text-foreground shadow-xs"
                  : "text-ink-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-destructive/35 bg-destructive/5 px-6 py-14 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-foreground">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : loading || !data ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-hairline bg-surface-elevated"
            />
          ))}
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface-elevated sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              { label: "Total imports", value: data.metrics.total_imports.toLocaleString() },
              { label: "Records processed", value: data.metrics.records_processed.toLocaleString() },
              { label: "Success rate", value: `${data.metrics.success_rate.toFixed(1)}%` },
              { label: "Avg. duration", value: `${data.metrics.avg_processing_ms}ms` },
            ].map((s) => (
              <div key={s.label} className="px-5 py-4">
                <p className="text-xs text-ink-muted">{s.label}</p>
                <p className="mt-1 font-mono text-xl font-medium text-foreground tabular-nums">
                  {s.value}
                </p>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-hairline bg-surface-elevated p-5">
              <h2 className="mb-4 text-sm font-semibold text-foreground">
                Successful vs. failed imports
              </h2>
              <ImportActivityChart data={data.activity} />
            </section>
            <BarSection title="Imports by file type" data={data.by_file_type} color="#1508ee" />
            <BarSection title="Imports by schema" data={data.by_schema} color="#0a0817" />
            <BarSection title="Column mapping methods" data={data.mapping_methods} color="#1508ee" />
          </div>
        </>
      )}
    </div>
  );
}
