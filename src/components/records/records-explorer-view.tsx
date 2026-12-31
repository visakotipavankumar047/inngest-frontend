"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  bulkDeleteRecords,
  createRecord,
  listRecords,
  listSchemas,
  updateRecord,
  type ImportedRecordDto,
  type SchemaSummaryDto,
} from "@/lib/api";

export function RecordsExplorerView() {
  const [schemas, setSchemas] = useState<SchemaSummaryDto[]>([]);
  const [records, setRecords] = useState<ImportedRecordDto[]>([]);
  const [schemaFilter, setSchemaFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerRecord, setDrawerRecord] = useState<ImportedRecordDto | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ImportedRecordDto | null>(null);
  const [formExternalId, setFormExternalId] = useState("");
  const [formJson, setFormJson] = useState("{}");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [recRes, schRes] = await Promise.all([
        listRecords({ schemaId: schemaFilter, search }),
        listSchemas(),
      ]);
      setRecords(recRes.records);
      setSchemas(schRes.schemas);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the FastAPI records API."
      );
    } finally {
      setLoading(false);
    }
  }, [schemaFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  // Dynamically discover columns from loaded JSON records
  const dynamicColumns = useMemo(() => {
    const keys = new Set<string>();
    for (const r of records) {
      for (const k of Object.keys(r.data)) {
        if (k !== "external_id") keys.add(k);
      }
    }
    return Array.from(keys).slice(0, 6);
  }, [records]);

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    setError(null);
    try {
      await bulkDeleteRecords(Array.from(selectedIds));
      setSelectedIds(new Set());
      if (drawerRecord && selectedIds.has(drawerRecord.id)) setDrawerRecord(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete records.");
    }
  };

  const exportCsv = () => {
    const cols = ["external_id", "schema_name", ...dynamicColumns];
    const header = cols.join(",");
    const body = records
      .map((r) =>
        [r.external_id, r.schema_name, ...dynamicColumns.map((k) => String(r.data[k] ?? ""))]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "imported-records.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const openCreate = () => {
    setEditing(null);
    setFormExternalId("");
    setFormJson('{\n  "company_name": "",\n  "email": ""\n}');
    setModalOpen(true);
  };

  const openEdit = (rec: ImportedRecordDto) => {
    setEditing(rec);
    setFormExternalId(rec.external_id);
    setFormJson(JSON.stringify(rec.data, null, 2));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(formJson) as Record<string, unknown>;
    } catch {
      setError("Record data must be valid JSON.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const updated = await updateRecord(editing.id, parsed);
        if (drawerRecord?.id === editing.id) setDrawerRecord(updated);
      } else {
        await createRecord(formExternalId.trim(), parsed, schemaFilter);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-340 space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Data Explorer
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live imported records stored in remote Cloudflare D1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by schema"
            value={schemaFilter}
            onChange={(e) => setSchemaFilter(e.target.value)}
            className="h-9 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-xs font-medium text-foreground focus:border-signal focus:outline-none"
          >
            <option value="all">All schemas</option>
            {schemas.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportCsv}
            disabled={records.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-xs font-medium text-foreground hover:bg-surface disabled:opacity-45"
          >
            <Download className="size-3.5 text-ink-muted" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Add record</span>
          </button>
        </div>
      </div>

      <div className="relative w-full sm:max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search external ID or JSON values…"
          className="h-9 w-full rounded-full border border-hairline-strong bg-surface-elevated pr-3.5 pl-9 text-xs text-foreground placeholder:text-ink-subtle focus:border-signal focus:outline-none"
        />
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-signal/35 bg-signal-dim px-4 py-2.5 text-xs">
          <span className="font-medium text-foreground">
            {selectedIds.size} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleBulkDelete()}
              className="inline-flex items-center gap-1 rounded-full bg-destructive px-3 py-1 font-medium text-white hover:opacity-90"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="px-2 text-ink-muted hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-destructive/35 bg-destructive/5 px-6 py-14 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-foreground">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-surface/80 font-medium text-ink-muted">
                  <th className="w-10 px-4 py-3" />
                  <th className="px-4 py-3 font-mono">External ID</th>
                  <th className="px-4 py-3">Schema</th>
                  {dynamicColumns.map((col) => (
                    <th key={col} className="px-4 py-3 font-mono whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={4 + dynamicColumns.length} className="px-4 py-3">
                        <div className="h-3.5 w-full animate-pulse rounded bg-surface" />
                      </td>
                    </tr>
                  ))
                ) : records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4 + dynamicColumns.length}
                      className="px-6 py-12 text-center text-sm text-ink-muted"
                    >
                      No imported records in Cloudflare D1 yet.
                    </td>
                  </tr>
                ) : (
                  records.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setDrawerRecord(row)}
                      className="cursor-pointer hover:bg-surface/40"
                    >
                      <td
                        className="px-4 py-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.has(row.id)}
                          onChange={() => toggleRow(row.id)}
                          className="accent-signal"
                        />
                      </td>
                      <td className="px-4 py-2.5 font-mono font-medium text-foreground">
                        {row.external_id}
                      </td>
                      <td className="px-4 py-2.5 text-ink-muted">{row.schema_name}</td>
                      {dynamicColumns.map((col) => (
                        <td
                          key={col}
                          className="px-4 py-2.5 whitespace-nowrap text-foreground"
                        >
                          {String(row.data[col] ?? "—")}
                        </td>
                      ))}
                      <td
                        className="px-4 py-2.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-foreground"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {drawerRecord && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setDrawerRecord(null)}
            className="absolute inset-0 bg-foreground/25 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-hairline bg-surface-elevated p-6 shadow-xl">
            <div>
              <div className="flex items-start justify-between border-b border-hairline pb-4">
                <div>
                  <p className="font-mono text-xs text-signal">
                    {drawerRecord.schema_name}
                  </p>
                  <h2 className="mt-0.5 font-mono text-lg font-semibold text-foreground">
                    {drawerRecord.external_id}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerRecord(null)}
                  className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <pre className="mt-4 overflow-x-auto rounded-xl bg-foreground p-4 font-mono text-xs leading-relaxed text-background">
                <code>{JSON.stringify(drawerRecord.data, null, 2)}</code>
              </pre>
            </div>
            <button
              type="button"
              onClick={() => openEdit(drawerRecord)}
              className="mt-6 h-10 w-full rounded-full bg-signal text-xs font-semibold text-signal-ink hover:opacity-90"
            >
              Edit record
            </button>
          </aside>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-hairline-strong bg-surface-elevated p-6 shadow-xl"
          >
            <h2 className="text-lg font-semibold text-foreground">
              {editing ? "Edit record" : "Add record"}
            </h2>
            {!editing && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  External ID
                </label>
                <input
                  type="text"
                  required
                  value={formExternalId}
                  onChange={(e) => setFormExternalId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 font-mono text-sm text-foreground focus:border-signal focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Record data (JSON)
              </label>
              <textarea
                rows={8}
                value={formJson}
                onChange={(e) => setFormJson(e.target.value)}
                className="w-full rounded-xl border border-hairline-strong bg-background px-3 py-2 font-mono text-xs text-foreground focus:border-signal focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-full border border-hairline-strong px-4 text-xs font-medium text-foreground hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90 disabled:opacity-60"
              >
                {saving ? "Saving…" : editing ? "Save changes" : "Add record"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
