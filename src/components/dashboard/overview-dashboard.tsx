"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Database,
  Plus,
  RotateCcw,
} from "lucide-react";
import { getDashboardOverview, type DashboardOverviewDto } from "@/lib/api";
import { ImportActivityChart } from "./import-activity-chart";

type DateRange = "7d" | "30d" | "90d";

const RANGES: { id: DateRange; label: string }[] = [
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
];

function formatDuration(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

export function OverviewDashboard() {
  const [range, setRange] = useState<DateRange>("7d");
  const [data, setData] = useState<DashboardOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getDashboardOverview(range));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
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
            Overview
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live import health from remote Cloudflare D1 &amp; R2.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/imports/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-sm font-medium text-signal-ink hover:opacity-90"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New Import</span>
          </Link>
          <Link
            href="/schemas"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-sm font-medium text-foreground hover:bg-surface"
          >
            <Database className="size-3.5 text-ink-muted" aria-hidden="true" />
            <span>Schemas</span>
          </Link>
          <Link
            href="/imports/validation"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-sm font-medium text-foreground hover:bg-surface"
          >
            <AlertTriangle className="size-3.5 text-destructive" aria-hidden="true" />
            <span>Review Errors</span>
          </Link>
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
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-hairline bg-surface-elevated"
            />
          ))}
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface-elevated sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
            {[
              { label: "Total imports", value: data.metrics.total_imports.toLocaleString() },
              { label: "Records processed", value: data.metrics.records_processed.toLocaleString() },
              { label: "Success rate", value: `${data.metrics.success_rate.toFixed(1)}%` },
              { label: "Requiring review", value: data.metrics.records_needing_review.toLocaleString() },
              { label: "Avg. processing", value: formatDuration(data.metrics.avg_processing_ms) },
            ].map((item) => (
              <div key={item.label} className="px-5 py-4">
                <p className="text-xs text-ink-muted">{item.label}</p>
                <p className="mt-1.5 font-mono text-2xl font-medium tracking-tight text-foreground tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 lg:col-span-8">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Import activity
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    <span className="font-mono text-signal">
                      {data.metrics.successful_imports}
                    </span>{" "}
                    successful,{" "}
                    <span className="font-mono text-destructive">
                      {data.metrics.failed_imports}
                    </span>{" "}
                    failed · R2 bucket{" "}
                    <span className="font-mono text-foreground">
                      {data.storage.bucket}
                    </span>{" "}
                    ({data.storage.object_count} files)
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
              <ImportActivityChart data={data.activity} />
            </section>

            <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 lg:col-span-4">
              <h2 className="text-base font-semibold text-foreground">
                Data quality
              </h2>
              <p className="mt-0.5 mb-5 text-xs text-ink-muted">
                Live validation checks from D1
              </p>
              <div className="space-y-4">
                {data.quality.map((item) => {
                  const barColor =
                    item.tone === "signal"
                      ? "bg-signal"
                      : item.tone === "danger"
                        ? "bg-destructive"
                        : "bg-foreground/45";
                  return (
                    <div key={item.label}>
                      <div className="mb-1.5 flex items-baseline justify-between text-xs">
                        <span className="text-foreground">{item.label}</span>
                        <span className="font-mono text-ink-muted tabular-nums">
                          {item.count.toLocaleString()} ({item.share}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${Math.max(item.share, item.count > 0 ? 2 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated lg:col-span-8">
              <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                <h2 className="text-base font-semibold text-foreground">
                  Recent imports
                </h2>
                <Link href="/imports" className="text-xs font-medium text-ink-muted hover:text-signal">
                  View all
                </Link>
              </div>
              {data.recent_imports.length === 0 ? (
                <p className="px-5 py-10 text-center text-xs text-ink-muted">
                  No imports yet. Start your first import to see live history here.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-160 border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-hairline bg-surface/70 font-medium text-ink-muted">
                        <th className="px-5 py-3">File</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Schema</th>
                        <th className="px-4 py-3 text-right">Records</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {data.recent_imports.map((job) => (
                        <tr key={job.id} className="hover:bg-surface/40">
                          <td className="px-5 py-3 font-mono font-medium text-foreground">
                            {job.file_name}
                          </td>
                          <td className="px-4 py-3 font-mono text-ink-muted">{job.file_type}</td>
                          <td className="px-4 py-3 text-ink-muted">{job.target_schema}</td>
                          <td className="px-4 py-3 text-right font-mono text-foreground">
                            {job.total_records.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 capitalize text-foreground">{job.status}</td>
                          <td className="px-5 py-3 text-right">
                            <Link
                              href={`/imports/${job.id}`}
                              className="inline-flex items-center gap-0.5 font-medium text-foreground hover:text-signal"
                            >
                              <span>View</span>
                              <ArrowUpRight className="size-3.5" aria-hidden="true" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 lg:col-span-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">
                  Recent activity
                </h2>
                <Link href="/activity" className="text-xs font-medium text-ink-muted hover:text-signal">
                  Audit log
                </Link>
              </div>
              {data.events.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No activity recorded yet.
                </p>
              ) : (
                <ol className="divide-y divide-hairline">
                  {data.events.map((event) => (
                    <li key={event.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xs font-medium text-foreground">{event.action}</p>
                        <span className="shrink-0 font-mono text-[10px] text-ink-subtle">
                          {event.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-muted">{event.detail}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
