"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import {
  getImportDetail,
  saveImportMappings,
  validateImportJob,
  type ImportDetailResponse,
} from "@/lib/api";
import { ImportStepBar, useActiveImportJobId } from "./import-step-bar";

export function ColumnMappingView() {
  const router = useRouter();
  const jobId = useActiveImportJobId();
  const [detail, setDetail] = useState<ImportDetailResponse | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    let active = true;
    getImportDetail(jobId)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        const initial: Record<string, string> = {};
        for (const m of res.mappings) {
          initial[m.source_column] = m.target_field ?? "";
        }
        setMappings(initial);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load mappings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  const handleSaveAndContinue = async () => {
    if (!jobId) return;
    setBusy(true);
    setError(null);
    try {
      await saveImportMappings(jobId, mappings);
      await validateImportJob(jobId);
      router.push(`/imports/validation?jobId=${encodeURIComponent(jobId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save and validate.");
    } finally {
      setBusy(false);
    }
  };

  const isLoading = Boolean(jobId) && loading;

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Column Mapping
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Review and approve column mappings stored in remote Cloudflare D1.
        </p>
      </div>

      <ImportStepBar activeStep={2} jobId={jobId} />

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
      ) : !detail ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error ?? "Import job not found."}</span>
        </div>
      ) : (
        <>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {detail.job.completed_at && (
            <p className="text-sm text-ink-muted">This import has already been committed.</p>
          )}
          <section className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
            <div className="border-b border-hairline px-5 py-3.5 text-sm font-semibold text-foreground">
              {detail.job.file_name} ({detail.job.id}) → {detail.job.target_schema}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline bg-surface/80 text-ink-muted">
                    <th className="px-4 py-3 font-medium">Source column</th>
                    <th className="px-4 py-3 font-medium">Target field</th>
                    <th className="px-4 py-3 font-medium">Method</th>
                    <th className="px-4 py-3 text-right font-medium">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {detail.mappings.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 font-mono font-medium text-foreground">
                        {m.source_column}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Map ${m.source_column}`}
                          disabled={busy || Boolean(detail.job.completed_at)}
                          value={mappings[m.source_column] ?? ""}
                          onChange={(e) =>
                            setMappings((prev) => ({
                              ...prev,
                              [m.source_column]: e.target.value,
                            }))
                          }
                          className="h-9 w-52 rounded-lg border border-hairline-strong bg-background px-2.5 font-mono text-xs text-foreground"
                        >
                          <option value="">Ignore column</option>
                          {detail.target_fields.map((field) => (
                            <option key={field.field_name} value={field.field_name}>
                              {field.field_name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {m.matching_method ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-foreground">
                        {m.confidence !== null ? `${Math.round(m.confidence * 100)}%` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="flex items-center justify-between border-t border-hairline pt-5">
            <Link
              href="/imports/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-5 text-sm font-medium text-foreground hover:bg-surface"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back to Upload</span>
            </Link>
            <button
              type="button"
              disabled={busy || Boolean(detail.job.completed_at)}
              onClick={() => void handleSaveAndContinue()}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-signal px-5 text-sm font-semibold text-signal-ink hover:opacity-90 disabled:opacity-45"
            >
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              <span>{busy ? "Validating…" : "Save Mappings & Validate"}</span>
              {!busy && <ArrowRight className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
