"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import {
  listSchemas,
  uploadImportJob,
  type SchemaSummaryDto,
} from "@/lib/api";
import { ImportStepBar, setActiveImportJobId } from "./import-step-bar";

const SAMPLE_CSV =
  "Steuer_ID,Firmenname,Ansprechpartner,E-Mail,Mitarbeiteranzahl,Gewerk,Zertifikat_Ablauf\n" +
  "SUB-104,Bauer Tiefbau GmbH,Jonas Weber,j.weber@bauertiefbau.de,42,Civil Works,2027-06-30\n" +
  "SUB-105,Nordic Steel Works,Hannah Klein,h.klein@nordicsteel.eu,18,Structural Steel,2027-09-14\n" +
  "SUB-106,Alpen Elektro AG,Lukas Meyer,office@alpenelektro.de,64,Electrical,2026-11-15\n" +
  "SUB-107,Rhein Beton GmbH,Sofia Becker,bad-email,29,Concrete,2027-03-01\n";

export function NewImportWizard() {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1>(0);
  const [isDragging, setIsDragging] = useState(false);

  const [schemas, setSchemas] = useState<SchemaSummaryDto[]>([]);
  const [loadingSchemas, setLoadingSchemas] = useState(true);
  const [schemasError, setSchemasError] = useState<string | null>(null);
  const [selectedSchemaId, setSelectedSchemaId] = useState("");
  const [importMode, setImportMode] = useState<"upsert" | "insert" | "update">("upsert");

  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listSchemas()
      .then((res) => {
        if (!active) return;
        setSchemas(res.schemas);
        setSchemasError(null);
        if (res.schemas.length > 0) setSelectedSchemaId(res.schemas[0].id);
      })
      .catch((err) => {
        if (active) {
          setSchemasError(
            err instanceof Error ? err.message : "Could not load schemas from D1."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingSchemas(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedSchema =
    schemas.find((s) => s.id === selectedSchemaId) ?? schemas[0] ?? null;

  const handleSelectFile = (next: File | null) => {
    if (!next) return;
    setFile(next);
    setError(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleSelectFile(e.dataTransfer.files?.[0] ?? null);
  };

  const handleUploadAndRedirect = async () => {
    if (!file || loadingSchemas || schemasError || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await uploadImportJob(
        file,
        importMode,
        selectedSchema?.latest_version_id ?? null
      );
      setActiveImportJobId(res.id);
      router.push(`/imports/mapping?jobId=${encodeURIComponent(res.id)}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Upload failed. Check that FastAPI is running."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            New Import
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Upload a file and choose one of your Cloudflare D1 target schemas.
          </p>
        </div>
        {step === 0 && (
          <button
            type="button"
            onClick={() =>
              handleSelectFile(
                new File([SAMPLE_CSV], "subcontractors_q4_de.csv", { type: "text/csv" })
              )
            }
            className="self-start text-xs font-medium text-signal underline underline-offset-4 hover:opacity-80 sm:self-auto"
          >
            Load sample DE subcontractors CSV
          </button>
        )}
      </div>

      <ImportStepBar activeStep={step} />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {step === 0 && (
        <section className="rounded-2xl border border-hairline bg-surface-elevated p-6">
          <input
            id="real-import-file"
            type="file"
            accept=".csv,.xlsx,.json"
            onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
            className="sr-only"
          />
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors ${
              isDragging
                ? "border-signal bg-signal-dim"
                : "border-hairline-strong bg-background"
            }`}
          >
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-signal-dim text-signal">
              {file ? (
                <FileSpreadsheet className="size-5" aria-hidden="true" />
              ) : (
                <Upload className="size-5" aria-hidden="true" />
              )}
            </span>
            {file ? (
              <>
                <p className="mt-3 font-mono text-sm font-medium text-foreground">
                  {file.name}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {(file.size / 1024).toFixed(1)} KB — ready to choose schema
                </p>
                <label
                  htmlFor="real-import-file"
                  className="mt-3 cursor-pointer text-xs font-medium text-signal underline underline-offset-4"
                >
                  Replace file
                </label>
              </>
            ) : (
              <>
                <p className="mt-3 text-sm font-medium text-foreground">
                  Drag and drop your file here, or{" "}
                  <label
                    htmlFor="real-import-file"
                    className="cursor-pointer text-signal underline underline-offset-4"
                  >
                    browse files
                  </label>
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Supported formats: CSV, XLSX, JSON (max 10 MB)
                </p>
              </>
            )}
          </div>
        </section>
      )}

      {step === 1 && (
        <div className="space-y-5">
          {loadingSchemas && <p role="status" className="text-sm text-ink-muted">Loading schemas…</p>}
          {!loadingSchemas && !schemasError && schemas.length === 0 && (
            <p className="text-sm text-ink-muted">This import will create and use the default Subcontractors schema.</p>
          )}
          {schemasError && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-2.5 text-xs text-destructive"
            >
              {schemasError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {schemas.map((schema) => {
              const active = selectedSchemaId === schema.id;
              return (
                <button
                  key={schema.id}
                  type="button"
                  onClick={() => setSelectedSchemaId(schema.id)}
                  className={`rounded-2xl border p-5 text-left transition-colors ${
                    active
                      ? "border-signal bg-signal-dim"
                      : "border-hairline bg-surface-elevated hover:border-hairline-strong"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-sm font-semibold text-foreground">
                      {schema.name}
                    </h2>
                    <span className="font-mono text-xs text-signal">
                      v{schema.version}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {schema.description}
                  </p>
                  <p className="mt-3 font-mono text-[11px] text-ink-subtle">
                    {schema.field_count} fields ·{" "}
                    {schema.record_count.toLocaleString()} records
                  </p>
                </button>
              );
            })}
          </div>

          <section className="rounded-2xl border border-hairline bg-surface-elevated p-5">
            <p className="text-sm font-semibold text-foreground">Import mode</p>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:max-w-md">
              {(["upsert", "insert", "update"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setImportMode(m)}
                  className={`h-10 rounded-xl border text-xs font-medium capitalize ${
                    importMode === m
                      ? "border-signal bg-signal-dim text-signal"
                      : "border-hairline-strong bg-background text-ink-muted"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              {importMode === "insert" && "Add new records and skip existing matches."}
              {importMode === "update" && "Update matching records and skip rows without a match."}
              {importMode === "upsert" && "Update matching records and add new ones."}
            </p>
          </section>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-hairline pt-5">
        <div className="flex items-center gap-3">
          <Link
            href="/imports"
            className="inline-flex h-10 items-center rounded-full border border-hairline-strong bg-surface-elevated px-5 text-sm font-medium text-foreground hover:bg-surface"
          >
            Cancel
          </Link>
          {step === 1 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(0)}
              className="inline-flex h-10 items-center gap-1.5 px-3 text-sm font-medium text-ink-muted hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
        </div>

        {step === 0 ? (
          <button
            type="button"
            disabled={!file}
            onClick={() => setStep(1)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-signal px-5 text-sm font-semibold text-signal-ink hover:opacity-90 disabled:opacity-45"
          >
            <span>Continue to Schema</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || loadingSchemas || Boolean(schemasError) || (selectedSchema !== null && !selectedSchema.latest_version_id)}
            onClick={() => void handleUploadAndRedirect()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-signal px-5 text-sm font-semibold text-signal-ink hover:opacity-90 disabled:opacity-45"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            <span>{busy ? "Uploading to D1…" : "Upload & Continue to Mapping"}</span>
            {!busy && <ArrowRight className="size-4" aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}
