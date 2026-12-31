"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Copy,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  createTemplate,
  deleteTemplate,
  duplicateTemplate,
  listTemplates,
  updateTemplate,
  type MappingTemplateDto,
} from "@/lib/api";

function parseMappingsText(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [src, target] = trimmed.split(/[:=→]/).map((p) => p.trim());
    if (src && target) out[src] = target;
  }
  return out;
}

function formatMappingsText(mappings: Record<string, string>): string {
  return Object.entries(mappings)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}

export function TemplatesView() {
  const [templates, setTemplates] = useState<MappingTemplateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MappingTemplateDto | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MappingTemplateDto | null>(null);
  const [formName, setFormName] = useState("");
  const [formMappings, setFormMappings] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    setError(null);
    try {
      const res = await listTemplates(search);
      setTemplates(res.templates);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the FastAPI templates API."
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTemplates();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadTemplates]);

  const openCreate = () => {
    setEditing(null);
    setFormName("");
    setFormMappings("Firmenname: company_name\nE-Mail: email");
    setModalOpen(true);
  };

  const openEdit = (tpl: MappingTemplateDto) => {
    setEditing(tpl);
    setFormName(tpl.name);
    setFormMappings(formatMappingsText(tpl.mappings));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = formName.trim();
    if (!name) return;
    setSaving(true);
    setError(null);
    const mappings = parseMappingsText(formMappings);
    try {
      if (editing) {
        const updated = await updateTemplate(editing.id, name, mappings);
        setNotice(`Updated template "${updated.name}".`);
        if (selected?.id === editing.id) setSelected(updated);
      } else {
        const created = await createTemplate(name, mappings);
        setNotice(`Created template "${created.name}".`);
      }
      setModalOpen(false);
      await loadTemplates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save template.");
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (tpl: MappingTemplateDto) => {
    setError(null);
    try {
      const copy = await duplicateTemplate(tpl.id);
      setNotice(`Duplicated "${tpl.name}" as "${copy.name}".`);
      await loadTemplates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to duplicate template.");
    }
  };

  const handleDelete = async (tpl: MappingTemplateDto) => {
    setError(null);
    try {
      await deleteTemplate(tpl.id);
      if (selected?.id === tpl.id) setSelected(null);
      setNotice(`Deleted template "${tpl.name}".`);
      await loadTemplates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete template.");
    }
  };

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Mapping Templates
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live reusable column mappings stored in remote Cloudflare D1.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90 sm:self-auto"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Create Template</span>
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

      <div className="relative w-full sm:max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search templates or schemas…"
          className="h-9 w-full rounded-full border border-hairline-strong bg-surface-elevated pr-3.5 pl-9 text-xs text-foreground placeholder:text-ink-subtle focus:border-signal focus:outline-none"
        />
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
            onClick={() => void loadTemplates()}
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
                  <th className="px-5 py-3">Template</th>
                  <th className="px-4 py-3">Target schema</th>
                  <th className="px-4 py-3 text-right">Mapped fields</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((__, col) => (
                        <td key={col} className="px-5 py-3">
                          <div className="h-3.5 w-full animate-pulse rounded bg-surface" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : templates.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-sm text-ink-muted"
                    >
                      No mapping templates in Cloudflare D1 yet. Click{" "}
                      <strong className="text-foreground">Create Template</strong> to add one.
                    </td>
                  </tr>
                ) : (
                  templates.map((tpl) => (
                    <tr key={tpl.id} className="hover:bg-surface/40">
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setSelected(tpl)}
                          className="font-medium text-foreground hover:text-signal"
                        >
                          {tpl.name}
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-muted">
                        {tpl.target_schema}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-foreground tabular-nums">
                        {tpl.field_count}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-ink-subtle">
                        {tpl.created_at}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/imports/new?template=${tpl.id}`}
                            className="rounded-full bg-signal-dim px-2.5 py-1 font-medium text-signal hover:opacity-80"
                          >
                            Use
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(tpl)}
                            aria-label={`Edit ${tpl.name}`}
                            className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-foreground"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(tpl)}
                            aria-label={`Duplicate ${tpl.name}`}
                            className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-foreground"
                          >
                            <Copy className="size-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(tpl)}
                            aria-label={`Delete ${tpl.name}`}
                            className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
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
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-hairline bg-surface-elevated p-6 shadow-xl">
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-hairline pb-4">
                <div>
                  <p className="font-mono text-xs text-signal">
                    {selected.target_schema}
                  </p>
                  <h2 className="mt-0.5 text-lg font-semibold text-foreground">
                    {selected.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-foreground">
                  Source-to-target mappings
                </h3>
                <ul className="mt-2.5 divide-y divide-hairline rounded-xl border border-hairline text-xs">
                  {Object.entries(selected.mappings).map(([src, target]) => (
                    <li key={src} className="px-3 py-2.5 font-mono text-foreground">
                      {src} → <span className="text-signal">{target}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <Link
              href={`/imports/new?template=${selected.id}`}
              className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-signal text-xs font-semibold text-signal-ink hover:opacity-90"
            >
              <span>Start import with template</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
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
            className="w-full max-w-md space-y-4 rounded-2xl border border-hairline-strong bg-surface-elevated p-6 shadow-xl"
          >
            <h2 className="text-lg font-semibold text-foreground">
              {editing ? "Edit template" : "Create template"}
            </h2>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Template name
              </label>
              <input
                type="text"
                required
                autoFocus
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Mappings (one `source: target` per line)
              </label>
              <textarea
                rows={5}
                value={formMappings}
                onChange={(e) => setFormMappings(e.target.value)}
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
                {saving ? "Saving…" : editing ? "Save changes" : "Create template"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
