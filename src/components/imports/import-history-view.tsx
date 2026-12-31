"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  ArrowUpRight,
  Download,
  FileJson,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { listImports, type ImportJobSummary } from "@/lib/api";

type SortKey =
  | "created_at"
  | "total_records"
  | "successful_records"
  | "failed_records"
  | "processing_ms";

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "text-ink-muted" },
  processing: { label: "Processing", className: "text-signal" },
  validated: { label: "Validated", className: "text-signal" },
  review: { label: "Needs review", className: "text-amber-700" },
  completed: { label: "Completed", className: "text-signal" },
  partial: { label: "Partially Completed", className: "text-amber-700" },
  failed: { label: "Failed", className: "text-destructive" },
  cancelled: { label: "Cancelled", className: "text-ink-subtle" },
};

function formatDuration(ms: number): string {
  if (!ms) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

export function ImportHistoryView() {
  const [jobs, setJobs] = useState<ImportJobSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listImports({ status: statusFilter, search });
      setJobs(res.imports);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the FastAPI imports API."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadJobs();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadJobs]);

  const sorted = useMemo(() => {
    return [...jobs].sort((a, b) => {
      const av =
        sortKey === "created_at"
          ? new Date(a.created_at).getTime() || 0
          : a[sortKey];
      const bv =
        sortKey === "created_at"
          ? new Date(b.created_at).getTime() || 0
          : b[sortKey];
      return sortDir === "asc" ? av - bv : bv - av;
    });
  }, [jobs, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const handleExportCsv = () => {
    const header =
      "id,file_name,file_type,target_schema,total_records,successful_records,failed_records,status,processing_ms,created_at\n";
    const body = sorted
      .map((j) =>
        [
          j.id,
          j.file_name,
          j.file_type,
          j.target_schema,
          j.total_records,
          j.successful_records,
          j.failed_records,
          j.status,
          j.processing_ms,
          j.created_at,
        ]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "import-history.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-340 space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Import History
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live import jobs loaded from remote Cloudflare D1 via FastAPI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sorted.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-xs font-medium text-foreground hover:bg-surface disabled:opacity-45"
          >
            <Download className="size-3.5 text-ink-muted" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <Link
            href="/imports/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New Import</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, file name, or schema…"
            className="h-9 w-full rounded-full border border-hairline-strong bg-surface-elevated pr-3.5 pl-9 text-xs text-foreground placeholder:text-ink-subtle focus:border-signal focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-full border border-hairline-strong bg-surface-elevated px-3 text-xs font-medium text-foreground focus:border-signal focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="review">Needs review</option>
          <option value="validated">Validated</option>
          <option value="completed">Completed</option>
          <option value="partial">Partially Completed</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-destructive/35 bg-destructive/5 px-6 py-14 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-foreground">
            Unable to load imports
          </h2>
          <p className="mt-1 max-w-md text-xs text-ink-muted">{error}</p>
          <button
            type="button"
            onClick={() => void loadJobs()}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
          <div className="overflow-x-auto">
            <table className="w-full min-w-220 border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-surface/80 font-medium text-ink-muted">
                  <th className="px-4 py-3 font-mono">Import ID</th>
                  <th className="px-4 py-3">File</th>
                  <th className="px-4 py-3">Target schema</th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("total_records")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Total <ArrowUpDown className="size-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("successful_records")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Valid <ArrowUpDown className="size-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("failed_records")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Failed <ArrowUpDown className="size-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("processing_ms")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Duration <ArrowUpDown className="size-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("created_at")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Created <ArrowUpDown className="size-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx}>
                      {Array.from({ length: 10 }).map((__, col) => (
                        <td key={col} className="px-4 py-3">
                          <div className="h-3.5 w-full animate-pulse rounded bg-surface" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : sorted.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-6 py-12 text-center text-sm text-ink-muted"
                    >
                      No import jobs in Cloudflare D1 yet. Start one via{" "}
                      <Link
                        href="/imports/new"
                        className="font-medium text-signal hover:underline"
                      >
                        New Import
                      </Link>
                      .
                    </td>
                  </tr>
                ) : (
                  sorted.map((job) => {
                    const st = STATUS_STYLE[job.status] ?? {
                      label: job.status,
                      className: "text-foreground",
                    };
                    return (
                      <tr key={job.id} className="hover:bg-surface/40">
                        <td className="px-4 py-2.5 font-mono font-medium text-foreground">
                          {job.id}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            {job.file_type === "JSON" ? (
                              <FileJson className="size-4 shrink-0 text-signal" aria-hidden="true" />
                            ) : (
                              <FileSpreadsheet className="size-4 shrink-0 text-signal" aria-hidden="true" />
                            )}
                            <span className="font-mono text-foreground">
                              {job.file_name}
                            </span>
                            <span className="text-[10px] text-ink-subtle">
                              {job.file_type}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-ink-muted">
                          {job.target_schema}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-foreground tabular-nums">
                          {job.total_records.toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-signal tabular-nums">
                          {job.successful_records.toLocaleString()}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                            job.failed_records > 0
                              ? "text-destructive"
                              : "text-ink-subtle"
                          }`}
                        >
                          {job.failed_records.toLocaleString()}
                        </td>
                        <td className={`px-4 py-2.5 font-medium ${st.className}`}>
                          {st.label}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-ink-muted tabular-nums">
                          {formatDuration(job.processing_ms)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-ink-subtle">
                          {job.created_at}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Link
                            href={`/imports/${job.id}`}
                            className="inline-flex items-center gap-0.5 font-medium text-foreground hover:text-signal"
                          >
                            <span>View</span>
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
