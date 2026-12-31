"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Download, RotateCcw, Search, X } from "lucide-react";
import { listActivity, type ActivityEventDto } from "@/lib/api";

export function ActivityView() {
  const [events, setEvents] = useState<ActivityEventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [selected, setSelected] = useState<ActivityEventDto | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await listActivity({ entityType: entityFilter, search });
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load activity.");
    } finally {
      setLoading(false);
    }
  }, [entityFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  const handleExport = () => {
    const header = "id,created_at,action,entity_type,entity_id,import_job_id\n";
    const body = events
      .map((e) =>
        [e.id, e.created_at, e.action, e.entity_type, e.entity_id, e.import_job_id ?? ""]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "audit-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-340 space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live operational events from Cloudflare D1 `audit_logs`.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={events.length === 0}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-xs font-medium text-foreground hover:bg-surface disabled:opacity-45 sm:self-auto"
        >
          <Download className="size-3.5 text-ink-muted" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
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
            placeholder="Search action, entity, or import ID…"
            className="h-9 w-full rounded-full border border-hairline-strong bg-surface-elevated pr-3.5 pl-9 text-xs text-foreground placeholder:text-ink-subtle focus:border-signal focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by entity"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="h-9 rounded-full border border-hairline-strong bg-surface-elevated px-3 text-xs font-medium text-foreground focus:border-signal focus:outline-none"
        >
          <option value="all">All entities</option>
          <option value="import">Import</option>
          <option value="schema">Schema</option>
          <option value="mapping">Mapping</option>
          <option value="template">Template</option>
          <option value="record">Record</option>
          <option value="user">User</option>
        </select>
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
      ) : (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-surface/80 font-medium text-ink-muted">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3 font-mono">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3 font-mono">Entity ID</th>
                  <th className="px-4 py-3 font-mono">Import ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="px-4 py-3">
                        <div className="h-3.5 w-full animate-pulse rounded bg-surface" />
                      </td>
                    </tr>
                  ))
                ) : events.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm text-ink-muted">
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  events.map((evt) => (
                    <tr
                      key={evt.id}
                      onClick={() => setSelected(evt)}
                      className="cursor-pointer hover:bg-surface/40"
                    >
                      <td className="px-4 py-3 font-mono whitespace-nowrap text-ink-subtle">
                        {evt.created_at}
                      </td>
                      <td className="px-4 py-3 font-mono font-medium text-foreground">
                        {evt.action}
                      </td>
                      <td className="px-4 py-3 capitalize text-ink-muted">
                        {evt.entity_type}
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-muted">
                        {evt.entity_id || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {evt.import_job_id ? (
                          <Link
                            href={`/imports/${evt.import_job_id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-signal hover:underline"
                          >
                            {evt.import_job_id}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setSelected(null)}
            className="absolute inset-0 bg-foreground/25 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 h-full w-full max-w-md overflow-y-auto border-l border-hairline bg-surface-elevated p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-hairline pb-4">
              <div>
                <p className="font-mono text-xs text-signal">{selected.action}</p>
                <h2 className="mt-0.5 text-lg font-semibold text-foreground">
                  Event metadata
                </h2>
                <p className="mt-0.5 text-xs text-ink-subtle">{selected.created_at}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <pre className="mt-5 overflow-x-auto rounded-xl bg-foreground p-4 font-mono text-xs leading-relaxed text-background">
              <code>{JSON.stringify(selected.metadata, null, 2)}</code>
            </pre>
          </aside>
        </div>
      )}
    </div>
  );
}
