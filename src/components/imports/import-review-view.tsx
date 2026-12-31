"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Check, Loader2 } from "lucide-react";
import {
  commitImportJob,
  getImportDetail,
  type CommitImportResponse,
  type ImportDetailResponse,
} from "@/lib/api";
import { ImportStepBar, useActiveImportJobId } from "./import-step-bar";

export function ImportReviewView() {
  const jobId = useActiveImportJobId();
  const [detail, setDetail] = useState<ImportDetailResponse | null>(null);
  const [excludeInvalid, setExcludeInvalid] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [savedResult, setSavedResult] = useState<CommitImportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    let active = true;
    getImportDetail(jobId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load review.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  const job = detail?.job;
  const commitResult = savedResult ?? (job?.completed_at ? {
    status: job.status,
    inserted_records: job.inserted_records,
    updated_records: job.updated_records,
    skipped_records: job.total_records - job.inserted_records - job.updated_records,
    processing_ms: job.processing_ms,
  } : null);
  const canCommit =
    Boolean(job && ["review", "validated"].includes(job.status)
      && job.successful_records > 0
      && job.successful_records + job.failed_records === job.total_records
      && (excludeInvalid || job.failed_records === 0));

  const handleCommit = async () => {
    if (!jobId || !confirmed || !canCommit || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await commitImportJob(jobId, excludeInvalid);
      setSavedResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Commit failed.");
    } finally {
      setBusy(false);
    }
  };

  const isLoading = Boolean(jobId) && loading;

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Import Review
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Confirm details and commit records directly to remote Cloudflare D1.
        </p>
      </div>

      <ImportStepBar activeStep={commitResult ? 5 : 4} jobId={jobId} />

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
      ) : error && !detail ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : commitResult && detail ? (
        <section className="rounded-2xl border border-signal/35 bg-signal-dim p-6">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-signal text-signal-ink">
              <Check className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Import saved to Cloudflare D1 ({commitResult.status})
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Job <span className="font-mono text-foreground">{detail.job.id}</span>:{" "}
                {commitResult.inserted_records} inserted,{" "}
                {commitResult.updated_records} updated,{" "}
                {commitResult.skipped_records} skipped in {commitResult.processing_ms}ms.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href="/records"
                  className="inline-flex h-9 items-center rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
                >
                  View imported records
                </Link>
                <Link
                  href={`/imports/${detail.job.id}`}
                  className="inline-flex h-9 items-center rounded-full border border-hairline-strong bg-surface-elevated px-4 text-xs font-medium text-foreground hover:bg-surface"
                >
                  View import details
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex h-9 items-center rounded-full border border-hairline-strong bg-surface-elevated px-4 text-xs font-medium text-foreground hover:bg-surface"
                >
                  Go to Dashboard
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : detail ? (
        <>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive"
            >
              {error}
            </div>
          )}

          <section className="space-y-4 rounded-2xl border border-hairline bg-surface-elevated p-6">
            <dl className="divide-y divide-hairline text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Job ID</dt>
                <dd className="font-mono text-foreground">{detail.job.id}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">File</dt>
                <dd className="font-mono text-foreground">{detail.job.file_name}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Target schema</dt>
                <dd className="font-medium text-foreground">{detail.job.target_schema}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Import mode</dt>
                <dd className="capitalize text-foreground">{detail.job.import_mode}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Valid / Invalid</dt>
                <dd className="font-mono">
                  <span className="text-signal">{detail.job.successful_records} valid</span> ·{" "}
                  <span className="text-destructive">{detail.job.failed_records} invalid</span>
                </dd>
              </div>
            </dl>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={excludeInvalid}
                onChange={(e) => setExcludeInvalid(e.target.checked)}
                className="accent-signal"
              />
              <span>Exclude invalid rows and commit valid records</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="accent-signal"
              />
              <span>I confirm committing these records to remote Cloudflare D1.</span>
            </label>
          </section>

          <div className="flex items-center justify-between border-t border-hairline pt-5">
            <Link
              href={`/imports/validation?jobId=${encodeURIComponent(jobId)}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-5 text-sm font-medium text-foreground hover:bg-surface"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back to Validation</span>
            </Link>
            <button
              type="button"
              disabled={!confirmed || busy || !canCommit}
              onClick={() => void handleCommit()}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-signal px-6 text-sm font-semibold text-signal-ink hover:opacity-90 disabled:opacity-45"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              <span>{busy ? "Committing to D1…" : "Confirm Import"}</span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
