"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Download } from "lucide-react";
import {
  getImportDetail,
  getImportErrorsUrl,
  type ImportDetailResponse,
} from "@/lib/api";
import { ImportStepBar, useActiveImportJobId } from "./import-step-bar";

export function DataValidationView() {
  const jobId = useActiveImportJobId();
  const [detail, setDetail] = useState<ImportDetailResponse | null>(null);
  const [filter, setFilter] = useState<"all" | "invalid" | "valid">("all");
  const [approved, setApproved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    let active = true;
    getImportDetail(jobId)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        if (res.job.failed_records > 0) {
          setFilter("invalid");
          setApproved(false);
        } else {
          setFilter("all");
          setApproved(true);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load validation.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  const errorsByRow = new Map<number, string[]>();
  for (const err of detail?.errors ?? []) {
    const list = errorsByRow.get(err.row_number) ?? [];
    list.push(err.error_message);
    errorsByRow.set(err.row_number, list);
  }

  const isLoading = Boolean(jobId) && loading;
  const canReview = Boolean(detail && (detail.job.completed_at || (
    approved && detail.job.successful_records > 0 &&
    detail.job.successful_records + detail.job.failed_records === detail.job.total_records
  )));
  const preview = detail?.records.filter((row) => filter === "all" || row.status === filter) ?? [];

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Data Validation
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Live validation results persisted in remote Cloudflare D1.
        </p>
      </div>

      <ImportStepBar activeStep={3} jobId={jobId} />

      {!jobId && !isLoading ? (
        <section className="rounded-2xl border border-hairline bg-surface-elevated p-8 text-center">
          <p className="text-sm text-ink-muted">
            No active import job selected. Start by uploading a file.
          </p>
          <Link
            href="/imports/new"
            className="mt-4 inline-flex h-9 items-center rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            Go to Upload
          </Link>
        </section>
      ) : isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />
      ) : error || !detail ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error ?? "Import job not found."}</span>
        </div>
      ) : (
        <>
          {!detail.job.completed_at && detail.job.successful_records + detail.job.failed_records !== detail.job.total_records && (
            <p role="status" className="text-sm text-ink-muted">Return to Mapping and validate all rows before continuing.</p>
          )}
          {!detail.job.completed_at && detail.job.failed_records > 0 && detail.job.successful_records === 0 && (
            <p role="status" className="text-sm text-destructive">No rows passed validation. Update the mappings or upload a corrected file.</p>
          )}
          {detail.job.failed_records > 0 && (
            <div
              role="alert"
              className="flex flex-col justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 px-5 py-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-semibold text-destructive">
                  {detail.job.failed_records} invalid row
                  {detail.job.failed_records === 1 ? "" : "s"} saved to Cloudflare D1
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Review the errors below and approve skipping invalid rows to proceed.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={getImportErrorsUrl(detail.job.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3 text-xs font-medium text-foreground hover:bg-surface"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>Export errors CSV</span>
                </a>
                <button
                  type="button"
                  onClick={() => setApproved(true)}
                  className={`inline-flex h-8 items-center rounded-full px-3.5 text-xs font-semibold ${
                    approved
                      ? "bg-foreground text-background"
                      : "bg-signal text-signal-ink hover:opacity-90"
                  }`}
                >
                  {approved ? "Approved to skip invalid" : "Approve & skip invalid"}
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="grid flex-1 grid-cols-3 divide-x divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
              <div className="px-5 py-3">
                <p className="text-xs text-ink-muted">Total</p>
                <p className="mt-0.5 font-mono text-lg font-medium text-foreground">
                  {detail.job.total_records}
                </p>
              </div>
              <div className="px-5 py-3">
                <p className="text-xs text-ink-muted">Valid</p>
                <p className="mt-0.5 font-mono text-lg font-medium text-signal">
                  {detail.job.successful_records}
                </p>
              </div>
              <div className="px-5 py-3">
                <p className="text-xs text-ink-muted">Invalid</p>
                <p className="mt-0.5 font-mono text-lg font-medium text-destructive">
                  {detail.job.failed_records}
                </p>
              </div>
            </div>
            <div className="inline-flex rounded-full border border-hairline-strong bg-surface p-0.5">
              {(["all", "invalid", "valid"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                    filter === f
                      ? "bg-surface-elevated text-foreground shadow-xs"
                      : "text-ink-muted hover:text-foreground"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <section className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
            {detail.job.total_records > detail.records.length && (
              <p className="px-4 py-3 text-xs text-ink-muted">
                Previewing the first {detail.records.length} rows. The error CSV covers the entire file.
              </p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline bg-surface/80 text-ink-muted">
                    <th className="px-4 py-3 font-mono">Row</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Normalized preview</th>
                    <th className="px-4 py-3">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {preview.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-3 text-ink-muted">No matching rows in this preview.</td></tr>
                  )}
                  {preview.map((r) => (
                      <tr
                        key={r.id}
                        className={r.status === "invalid" ? "bg-destructive/5" : ""}
                      >
                        <td className="px-4 py-2.5 font-mono text-ink-subtle">
                          #{r.row_number}
                        </td>
                        <td
                          className={`px-4 py-2.5 font-medium capitalize ${
                            r.status === "valid" ? "text-signal" : "text-destructive"
                          }`}
                        >
                          {r.status}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-foreground">
                          {JSON.stringify(
                            Object.keys(r.transformed_data).length > 0
                              ? r.transformed_data
                              : r.raw_data
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-destructive">
                          {(errorsByRow.get(r.row_number) ?? []).join(" ") || "—"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="flex items-center justify-between border-t border-hairline pt-5">
            <Link
              href={`/imports/mapping?jobId=${encodeURIComponent(jobId)}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-5 text-sm font-medium text-foreground hover:bg-surface"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back to Mapping</span>
            </Link>
            <Link
              href={`/imports/review?jobId=${encodeURIComponent(jobId)}`}
              aria-disabled={!canReview}
              onClick={(e) => {
                if (!canReview) e.preventDefault();
              }}
              className={`inline-flex h-10 items-center gap-2 rounded-full bg-signal px-5 text-sm font-semibold text-signal-ink transition-opacity ${
                canReview ? "hover:opacity-90" : "pointer-events-none opacity-45"
              }`}
            >
              <span>Continue to Review</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
