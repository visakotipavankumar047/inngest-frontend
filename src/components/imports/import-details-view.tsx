"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  FileJson,
  FileSpreadsheet,
} from "lucide-react";
import {
  getImportDetail,
  getImportErrorsUrl,
  type ImportDetailResponse,
} from "@/lib/api";

type DetailTab = "overview" | "mappings" | "records" | "errors" | "logs";

const TABS: { id: DetailTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "mappings", label: "Column mappings" },
  { id: "records", label: "Imported records" },
  { id: "errors", label: "Validation errors" },
  { id: "logs", label: "Processing logs" },
];

const TIMELINE_STEPS = ["Upload", "Parse", "Map", "Validate", "Import", "Complete"];

function formatDuration(ms: number): string {
  if (!ms) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

export function ImportDetailsView() {
  const params = useParams<{ id: string }>();
  const jobId = params?.id ?? "";
  const [detail, setDetail] = useState<ImportDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>("overview");

  useEffect(() => {
    if (!jobId) return;
    let active = true;
    getImportDetail(jobId)
      .then((res) => {
        if (active) {
          setError(null);
          setDetail(res);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load import job.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-340 space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-surface" />
        <div className="h-24 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />
        <div className="h-64 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-340">
        <Link
          href="/imports"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Import History</span>
        </Link>
        <div
          role="alert"
          className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-destructive/35 bg-destructive/5 px-6 py-14 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {error ?? "Import job not found."}
          </p>
        </div>
      </div>
    );
  }

  const { job, mappings, records, errors, logs } = detail;
  const qualityRate =
    job.total_records > 0
      ? ((job.successful_records / job.total_records) * 100).toFixed(1)
      : "0.0";
  const completedIndex =
    job.status === "completed" || job.status === "partial"
      ? 5
      : job.status === "failed"
        ? 4
        : job.status === "validated" || job.status === "review"
          ? 3
          : 1;

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link
            href="/imports"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Import History</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {job.file_type === "JSON" ? (
              <FileJson className="size-5 text-signal" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="size-5 text-signal" aria-hidden="true" />
            )}
            <h1 className="font-mono text-2xl font-semibold tracking-tight text-foreground">
              {job.id}
            </h1>
            <span className="text-sm font-medium capitalize text-signal">
              {job.status}
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-ink-muted">
            {job.file_name} · {job.file_type} · {job.target_schema}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={getImportErrorsUrl(job.id)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-xs font-medium text-foreground hover:bg-surface"
          >
            <Download className="size-3.5 text-ink-muted" aria-hidden="true" />
            <span>Export errors CSV</span>
          </a>
          <Link
            href={job.completed_at
              ? "/records"
              : `/imports/${["validated", "review"].includes(job.status) ? "validation" : "mapping"}?jobId=${encodeURIComponent(job.id)}`}
            className="inline-flex h-9 items-center rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            {job.completed_at ? "Review records" : "Resume import"}
          </Link>
        </div>
      </div>

      <section className="grid grid-cols-2 divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface-elevated sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
        {[
          { label: "Total records", value: job.total_records.toLocaleString(), cls: "text-foreground" },
          { label: "Valid", value: job.successful_records.toLocaleString(), cls: "text-signal" },
          { label: "Failed", value: job.failed_records.toLocaleString(), cls: job.failed_records > 0 ? "text-destructive" : "text-ink-subtle" },
          { label: "Quality rate", value: `${qualityRate}%`, cls: "text-foreground" },
          { label: "Processing time", value: formatDuration(job.processing_ms), cls: "text-foreground" },
          { label: "Schema version", value: job.target_schema, cls: "text-foreground" },
        ].map((item) => (
          <div key={item.label} className="px-4 py-3.5">
            <p className="text-xs text-ink-muted">{item.label}</p>
            <p className={`mt-1 truncate font-mono text-base font-medium tabular-nums ${item.cls}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="overflow-x-auto rounded-2xl border border-hairline bg-surface-elevated px-5 py-4">
        <p className="mb-3 text-xs font-semibold text-foreground">
          Processing timeline
        </p>
        <ol className="flex min-w-160 items-center justify-between gap-2">
          {TIMELINE_STEPS.map((step, idx) => {
            const isDone = idx <= completedIndex && job.status !== "failed";
            return (
              <li key={step} className="flex flex-1 items-center gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-medium ${
                      isDone
                        ? "bg-signal text-signal-ink"
                        : "border border-hairline-strong text-ink-subtle"
                    }`}
                  >
                    {isDone ? <Check className="size-3.5" aria-hidden="true" /> : idx + 1}
                  </span>
                  <span className="whitespace-nowrap text-xs font-medium text-foreground">
                    {step}
                  </span>
                </div>
                {idx < TIMELINE_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`h-px flex-1 ${isDone ? "bg-signal" : "bg-hairline-strong"}`}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div
        role="tablist"
        aria-label="Import details sections"
        className="flex flex-wrap gap-1 border-b border-hairline"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === item.id
                ? "border-signal text-signal"
                : "border-transparent text-ink-muted hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 md:p-6">
        {tab === "overview" && (
          <dl className="divide-y divide-hairline text-sm">
            {[
              ["Import ID", job.id],
              ["Source file", job.file_name],
              ["Format", job.file_type],
              ["Target schema", job.target_schema],
              ["Import mode", job.import_mode],
              ["Storage key (R2)", job.storage_key ?? "—"],
              ["Inserted", String(job.inserted_records)],
              ["Updated", String(job.updated_records)],
              ["Created at", job.created_at],
            ].map(([label, val]) => (
              <div key={label} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                <dt className="text-xs text-ink-muted sm:col-span-4">{label}</dt>
                <dd className="font-mono text-xs text-foreground sm:col-span-8">{val}</dd>
              </div>
            ))}
          </dl>
        )}

        {tab === "mappings" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-140 border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-ink-muted">
                  <th className="pb-3 font-medium">Source column</th>
                  <th className="pb-3 font-medium">Target field</th>
                  <th className="pb-3 font-medium">Method</th>
                  <th className="pb-3 text-right font-medium">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {mappings.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 font-mono text-foreground">{m.source_column}</td>
                    <td className="py-3 font-mono text-signal">
                      {m.target_field ?? "Unmapped"}
                    </td>
                    <td className="py-3 text-ink-muted">{m.matching_method ?? "—"}</td>
                    <td className="py-3 text-right font-mono text-foreground">
                      {m.confidence !== null ? `${Math.round(m.confidence * 100)}%` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "records" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-ink-muted">
                  <th className="pb-3 font-mono font-medium">Row</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 font-mono text-ink-subtle">#{r.row_number}</td>
                    <td className="py-3 capitalize text-foreground">{r.status}</td>
                    <td className="py-3 font-mono text-ink-muted">
                      {JSON.stringify(
                        Object.keys(r.transformed_data).length > 0
                          ? r.transformed_data
                          : r.raw_data
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "errors" &&
          (errors.length === 0 ? (
            <p className="text-xs text-ink-muted">No validation errors recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline text-ink-muted">
                    <th className="pb-3 font-mono font-medium">Row</th>
                    <th className="pb-3 font-mono font-medium">Field</th>
                    <th className="pb-3 font-mono font-medium">Code</th>
                    <th className="pb-3 font-medium">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {errors.map((e) => (
                    <tr key={e.id}>
                      <td className="py-3 font-mono text-ink-subtle">#{e.row_number}</td>
                      <td className="py-3 font-mono text-foreground">{e.field_name ?? "—"}</td>
                      <td className="py-3 font-mono text-destructive">{e.error_code}</td>
                      <td className="py-3 text-foreground">{e.error_message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {tab === "logs" && (
          <ol className="space-y-2.5 font-mono text-xs">
            {logs.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap gap-3 border-b border-hairline pb-2.5 last:border-b-0 last:pb-0"
              >
                <span className="text-ink-subtle">{entry.created_at}</span>
                <span className="font-medium text-signal">{entry.action}</span>
                <span className="text-foreground">{entry.metadata}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
