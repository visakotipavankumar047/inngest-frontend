"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Copy,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  createSchema,
  duplicateSchema,
  listSchemas,
  type SchemaSummaryDto,
} from "@/lib/api";

export function SchemasManagementView() {
  const [schemas, setSchemas] = useState<SchemaSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSchemas = useCallback(async () => {
    setError(null);
    try {
      const res = await listSchemas(search);
      setSchemas(res.schemas);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the FastAPI schemas API."
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSchemas();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadSchemas]);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setSaving(true);
    setError(null);
    try {
      const created = await createSchema(name, newDesc.trim());
      setNewName("");
      setNewDesc("");
      setCreateOpen(false);
      setNotice(`Created schema "${created.name}" (v${created.version}) in Cloudflare D1.`);
      await loadSchemas();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create schema.");
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (schema: SchemaSummaryDto) => {
    setError(null);
    try {
      const copy = await duplicateSchema(schema.id);
      setNotice(`Duplicated "${schema.name}" as "${copy.name}" (v1).`);
      await loadSchemas();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to duplicate schema.");
    }
  };

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Schema Management
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live reusable schemas stored in remote Cloudflare D1.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setCreateOpen(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90 sm:self-auto"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Create Schema</span>
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-signal/35 bg-signal-dim px-4 py-2 text-xs text-foreground"
        >
          {notice}
        </p>
      )}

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
            placeholder="Search schemas…"
            className="h-9 w-full rounded-full border border-hairline-strong bg-surface-elevated pr-3.5 pl-9 text-xs text-foreground placeholder:text-ink-subtle focus:border-signal focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-full border border-hairline-strong bg-surface p-0.5">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={`inline-flex size-8 items-center justify-center rounded-full transition-colors ${
              viewMode === "grid"
                ? "bg-surface-elevated text-foreground shadow-xs"
                : "text-ink-muted hover:text-foreground"
            }`}
          >
            <LayoutGrid className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Table view"
            aria-pressed={viewMode === "table"}
            onClick={() => setViewMode("table")}
            className={`inline-flex size-8 items-center justify-center rounded-full transition-colors ${
              viewMode === "table"
                ? "bg-surface-elevated text-foreground shadow-xs"
                : "text-ink-muted hover:text-foreground"
            }`}
          >
            <List className="size-3.5" aria-hidden="true" />
          </button>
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
            onClick={() => void loadSchemas()}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-hairline bg-surface-elevated"
            />
          ))}
        </div>
      ) : schemas.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-surface-elevated px-6 py-14 text-center text-sm text-ink-muted">
          No schemas found in Cloudflare D1 yet. Click{" "}
          <strong className="text-foreground">Create Schema</strong> to add your first one.
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {schemas.map((schema) => (
            <article
              key={schema.id}
              className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface-elevated p-5 transition-colors hover:border-hairline-strong"
            >
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  {schema.name}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {schema.description || "Custom reusable data definition."}
                </p>
              </div>
              <div className="mt-5">
                <div className="grid grid-cols-3 gap-2 border-y border-hairline py-3 text-xs">
                  <div>
                    <p className="text-ink-subtle">Version</p>
                    <p className="mt-0.5 font-mono font-medium text-foreground">
                      v{schema.version}
                    </p>
                  </div>
                  <div>
                    <p className="text-ink-subtle">Fields</p>
                    <p className="mt-0.5 font-mono font-medium text-foreground tabular-nums">
                      {schema.field_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-ink-subtle">Records</p>
                    <p className="mt-0.5 font-mono font-medium text-foreground tabular-nums">
                      {schema.record_count.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="mt-3.5 flex items-center justify-between text-xs">
                  <span className="text-ink-subtle">{schema.created_at}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(schema)}
                      className="inline-flex items-center gap-1 text-ink-muted hover:text-foreground"
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                      <span>Duplicate</span>
                    </button>
                    <Link
                      href={`/schemas/${schema.id}`}
                      className="inline-flex items-center gap-0.5 font-medium text-foreground hover:text-signal"
                    >
                      <span>Edit</span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-surface/80 font-medium text-ink-muted">
                  <th className="px-5 py-3">Schema</th>
                  <th className="px-4 py-3 font-mono">Version</th>
                  <th className="px-4 py-3 text-right">Fields</th>
                  <th className="px-4 py-3 text-right">Records</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {schemas.map((schema) => (
                  <tr key={schema.id} className="hover:bg-surface/40">
                    <td className="px-5 py-3">
                      <p className="font-medium text-foreground">{schema.name}</p>
                      <p className="mt-0.5 max-w-xs truncate text-ink-muted">
                        {schema.description}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-foreground">
                      v{schema.version}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-foreground tabular-nums">
                      {schema.field_count}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-foreground tabular-nums">
                      {schema.record_count.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink-subtle">
                      {schema.created_at}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleDuplicate(schema)}
                          className="text-ink-muted hover:text-foreground"
                        >
                          Duplicate
                        </button>
                        <Link
                          href={`/schemas/${schema.id}`}
                          className="font-medium text-foreground hover:text-signal"
                        >
                          View / Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-2xl border border-hairline-strong bg-surface-elevated p-6 shadow-xl"
          >
            <h2 className="text-lg font-semibold text-foreground">
              Create schema
            </h2>
            <div>
              <label
                htmlFor="schema-name"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Schema name
              </label>
              <input
                id="schema-name"
                type="text"
                required
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Subcontractors, Vendors, Assets"
                className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="schema-desc"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Description
              </label>
              <textarea
                id="schema-desc"
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full rounded-xl border border-hairline-strong bg-background px-3 py-2 text-sm text-foreground focus:border-signal focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-9 rounded-full border border-hairline-strong px-4 text-xs font-medium text-foreground hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90 disabled:opacity-60"
              >
                {saving ? "Creating…" : "Create schema"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
