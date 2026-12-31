"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  checkHealth,
  getApiBaseUrl,
  parseFile,
  suggestMappings,
  validateRows,
  type MappingSuggestion,
  type ParseResponse,
  type SchemaFieldDef,
  type ValidateResponse,
} from "@/lib/api";

const DEFAULT_SUBCONTRACTOR_SCHEMA: SchemaFieldDef[] = [
  {
    field_name: "company_name",
    data_type: "string",
    is_required: true,
    is_unique: false,
  },
  {
    field_name: "contact_person",
    data_type: "string",
    is_required: true,
    is_unique: false,
  },
  {
    field_name: "email",
    data_type: "email",
    is_required: true,
    is_unique: true,
  },
  {
    field_name: "employee_count",
    data_type: "integer",
    is_required: false,
    is_unique: false,
  },
  {
    field_name: "trade_category",
    data_type: "string",
    is_required: false,
    is_unique: false,
  },
  {
    field_name: "certification_expiry",
    data_type: "date",
    is_required: false,
    is_unique: false,
  },
];

function downloadErrorCsv(result: ValidateResponse, fileName: string) {
  const header = "row_number,field_name,error_code,error_message,original_value\n";
  const body = result.errors
    .map((e) =>
      [e.row_number, e.field_name ?? "", e.error_code, e.error_message, e.original_value]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");
  const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileName.replace(/\.[^.]+$/, "")}-errors.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function ImportWorkbench() {
  const [health, setHealth] = useState<"checking" | "online" | "offline">("checking");
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParseResponse | null>(null);
  const [suggestions, setSuggestions] = useState<MappingSuggestion[]>([]);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [validation, setValidation] = useState<ValidateResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const probeHealth = async () => {
    setHealth("checking");
    try {
      await checkHealth();
      setHealth("online");
    } catch {
      setHealth("offline");
    }
  };

  useEffect(() => {
    let active = true;
    checkHealth()
      .then(() => {
        if (active) setHealth("online");
      })
      .catch(() => {
        if (active) setHealth("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFileChange = async (nextFile: File | null, sheetName?: string) => {
    if (!nextFile) return;
    setFile(nextFile);
    setError(null);
    setValidation(null);
    setBusy(true);
    try {
      const parseRes = await parseFile(nextFile, sheetName);
      setParsed(parseRes);
      const mapRes = await suggestMappings(
        parseRes.headers,
        DEFAULT_SUBCONTRACTOR_SCHEMA
      );
      setSuggestions(mapRes.suggestions);
      const initialMap: Record<string, string> = {};
      for (const s of mapRes.suggestions) {
        if (s.target_field) initialMap[s.source_column] = s.target_field;
      }
      setMappings(initialMap);
      setHealth("online");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the FastAPI backend."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleValidate = async () => {
    if (!parsed) return;
    setError(null);
    setBusy(true);
    try {
      const res = await validateRows(
        parsed.rows,
        mappings,
        DEFAULT_SUBCONTRACTOR_SCHEMA
      );
      setValidation(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Validation request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-hairline bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-340 items-center justify-between px-6 md:px-10">
          <Link href="/" aria-label="IngestOS home" className="flex items-center">
            <Image
              src="/ingustlogo.png"
              alt="IngestOS"
              width={220}
              height={72}
              priority
              className="h-11 w-auto object-contain md:h-12"
            />
          </Link>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={probeHealth}
              className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 py-1.5 font-mono text-xs text-foreground transition-colors hover:bg-surface"
            >
              <span>
                {health === "online"
                  ? "API connected"
                  : health === "offline"
                    ? "API offline"
                    : "Checking API"}
              </span>
              <RefreshCw className="size-3 text-ink-muted" aria-hidden="true" />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-340 space-y-10 px-6 py-12 md:px-10">
        <div className="max-w-[60ch]">
          <p className="mb-3 font-mono text-xs text-signal">
            Live FastAPI connection · {getApiBaseUrl()}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            Import workbench
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted md:text-base">
            Upload a CSV, XLSX, or JSON spreadsheet to parse columns, review
            hybrid German/English mapping suggestions, and validate rows against
            the subcontractor schema.
          </p>
        </div>

        {health === "offline" && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            <div>
              <p className="font-medium">FastAPI backend is not reachable.</p>
              <p className="mt-0.5 font-mono text-xs text-ink-muted">
                Start it with: cd backend && uv run uvicorn app.main:app --reload
              </p>
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground"
          >
            {error}
          </p>
        )}

        {/* Step 1: Upload */}
        <section className="rounded-2xl border border-hairline-strong bg-surface-elevated p-6 md:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                1. Upload source file
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Supported formats: CSV, XLSX, JSON (max 10 MB).
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-signal px-5 py-2.5 text-sm font-semibold text-signal-ink transition-opacity hover:opacity-90">
              <Upload className="size-4" aria-hidden="true" />
              <span>{busy ? "Processing…" : parsed ? "Replace file" : "Choose file"}</span>
              <input
                type="file"
                accept=".csv,.xlsx,.json"
                className="sr-only"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {parsed && (
            <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-hairline pt-5 text-xs text-ink-muted">
              <span>
                File: <strong className="text-foreground">{parsed.file_name}</strong>
              </span>
              <span>
                Rows: <strong className="text-foreground">{parsed.total_rows}</strong>
              </span>
              <span>
                Columns: <strong className="text-foreground">{parsed.headers.length}</strong>
              </span>
              {parsed.sheets.length > 1 && (
                <label className="inline-flex items-center gap-2">
                  <span>Sheet:</span>
                  <select
                    value={parsed.active_sheet ?? parsed.sheets[0]}
                    onChange={(e) => handleFileChange(file, e.target.value)}
                    className="rounded-lg border border-hairline-strong bg-background px-2.5 py-1 text-xs text-foreground"
                  >
                    {parsed.sheets.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
        </section>

        {/* Step 2: Column Mapping */}
        {parsed && (
          <section className="rounded-2xl border border-hairline-strong bg-surface-elevated p-6 md:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  2. Review column mappings
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Hybrid matches from exact, normalized, alias, and RapidFuzz rules.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleValidate}
                className="inline-flex items-center justify-center rounded-full bg-signal px-5 py-2.5 text-sm font-semibold text-signal-ink transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {busy ? "Validating…" : "Run validation"}
              </button>
            </div>

            <div className="mt-6 overflow-x-auto rounded-xl border border-hairline">
              <table className="w-full min-w-170 border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-surface text-xs font-medium text-ink-muted">
                    <th className="px-4 py-3">Source header</th>
                    <th className="px-4 py-3">Target field</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Confidence</th>
                    <th className="px-4 py-3">Sample</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {suggestions.map((s) => {
                    const profile = parsed.columns.find(
                      (c) => c.column === s.source_column
                    );
                    return (
                      <tr key={s.source_column}>
                        <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                          {s.source_column}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Map ${s.source_column}`}
                            value={mappings[s.source_column] ?? ""}
                            onChange={(e) =>
                              setMappings((prev) => ({
                                ...prev,
                                [s.source_column]: e.target.value,
                              }))
                            }
                            className="h-9 w-full max-w-52 rounded-lg border border-hairline-strong bg-background px-2.5 font-mono text-xs text-foreground"
                          >
                            <option value="">Ignore column</option>
                            {DEFAULT_SUBCONTRACTOR_SCHEMA.map((f) => (
                              <option key={f.field_name} value={f.field_name}>
                                {f.field_name}
                                {f.is_required ? " *" : ""}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-muted">
                          {s.matching_method}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-foreground">
                          {Math.round(s.confidence * 100)}%
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-subtle">
                          {profile?.samples[0] ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Step 3: Validation Results */}
        {validation && parsed && (
          <section className="rounded-2xl border border-hairline-strong bg-surface-elevated p-6 md:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  3. Validation summary
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {validation.valid_rows} valid · {validation.failed_rows} invalid of{" "}
                  {validation.total_rows} rows
                </p>
              </div>
              {validation.errors.length > 0 && (
                <button
                  type="button"
                  onClick={() => downloadErrorCsv(validation, parsed.file_name)}
                  className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface"
                >
                  <Download className="size-4" aria-hidden="true" />
                  <span>Download error report</span>
                </button>
              )}
            </div>

            <div className="mt-6 overflow-x-auto rounded-xl border border-hairline">
              <table className="w-full min-w-170 border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-surface text-xs font-medium text-ink-muted">
                    <th className="px-4 py-3">Row</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Transformed preview</th>
                    <th className="px-4 py-3">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {validation.records.slice(0, 50).map((rec) => (
                    <tr key={rec.row_number}>
                      <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                        #{rec.row_number}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {rec.status === "valid" ? (
                          <span className="inline-flex items-center gap-1 text-signal">
                            <Check className="size-3.5" aria-hidden="true" />
                            <span>Valid</span>
                          </span>
                        ) : (
                          <span className="text-destructive">Invalid</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">
                        {JSON.stringify(rec.transformed_data)}
                      </td>
                      <td className="px-4 py-3 text-xs text-destructive">
                        {rec.errors.length === 0
                          ? "—"
                          : rec.errors.map((e) => e.error_message).join(" ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
