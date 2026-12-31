"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Plus,
  Trash2,
} from "lucide-react";
import {
  getSchemaDetail,
  publishSchemaVersion,
  type SchemaDetailDto,
} from "@/lib/api";

export type FieldDataType =
  | "string"
  | "integer"
  | "number"
  | "boolean"
  | "date"
  | "email"
  | "enum";

type FieldDef = {
  id: string;
  name: string;
  type: FieldDataType;
  required: boolean;
  unique: boolean;
  defaultValue: string;
  aliases: string;
};

const DATA_TYPES: FieldDataType[] = [
  "string",
  "integer",
  "number",
  "boolean",
  "date",
  "email",
  "enum",
];

function validateFields(fields: FieldDef[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const field of fields) {
    const clean = field.name.trim();
    if (!clean) {
      errors.push("Every field needs a field name.");
      continue;
    }
    if (!/^[a-z][a-z0-9_]*$/.test(clean)) {
      errors.push(`"${clean}" must use lowercase snake_case.`);
    }
    if (seen.has(clean)) errors.push(`Duplicate field name "${clean}".`);
    seen.add(clean);
  }
  return errors;
}

export function SchemaEditorView() {
  const params = useParams<{ id: string }>();
  const schemaId = params?.id ?? "";
  const nextIdRef = useRef(1);

  const [meta, setMeta] = useState<SchemaDetailDto | null>(null);
  const [fields, setFields] = useState<FieldDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!schemaId) return;
    let active = true;
    getSchemaDetail(schemaId)
      .then((detail) => {
        if (!active) return;
        setMeta(detail);
        setFields(
          detail.fields.map((f, idx) => ({
            id: f.id ?? `f_${idx}`,
            name: f.field_name,
            type: (DATA_TYPES.includes(f.data_type as FieldDataType)
              ? f.data_type
              : "string") as FieldDataType,
            required: Boolean(f.is_required),
            unique: Boolean(f.is_unique),
            defaultValue: f.default_value ?? "",
            aliases: (f.aliases ?? []).join(", "),
          }))
        );
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load schema.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [schemaId]);

  const errors = useMemo(() => validateFields(fields), [fields]);

  const jsonPreview = useMemo(() => {
    const properties: Record<string, Record<string, unknown>> = {};
    const required: string[] = [];
    for (const f of fields) {
      const key = f.name.trim() || f.id;
      const prop: Record<string, unknown> = {
        type:
          f.type === "enum" || f.type === "email" || f.type === "date"
            ? "string"
            : f.type,
      };
      if (f.type === "email") prop.format = "email";
      if (f.type === "date") prop.format = "date";
      if (f.unique) prop["x-unique"] = true;
      if (f.defaultValue.trim()) prop.default = f.defaultValue.trim();
      if (f.aliases.trim()) {
        prop["x-aliases"] = f.aliases
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean);
      }
      properties[key] = prop;
      if (f.required) required.push(key);
    }
    return {
      schema_id: meta?.id,
      name: meta?.name,
      version: meta?.version,
      type: "object",
      required,
      properties,
    };
  }, [fields, meta]);

  const updateField = (id: string, patch: Partial<FieldDef>) => {
    setDirty(true);
    setNotice(null);
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const addField = () => {
    const seq = nextIdRef.current++;
    setDirty(true);
    setNotice(null);
    setFields((prev) => [
      ...prev,
      {
        id: `new_${seq}`,
        name: `new_field_${seq}`,
        type: "string",
        required: false,
        unique: false,
        defaultValue: "",
        aliases: "",
      },
    ]);
  };

  const removeField = (id: string) => {
    setDirty(true);
    setNotice(null);
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const moveField = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    setDirty(true);
    setNotice(null);
    setFields((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handlePublish = async () => {
    if (!meta || errors.length > 0 || fields.length === 0) return;
    setPublishing(true);
    setError(null);
    try {
      const updated = await publishSchemaVersion(
        meta.id,
        fields.map((f) => ({
          field_name: f.name.trim(),
          data_type: f.type,
          is_required: f.required,
          is_unique: f.unique,
          default_value: f.defaultValue.trim() || null,
          aliases: f.aliases
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
        }))
      );
      setMeta(updated);
      setDirty(false);
      setNotice(`Published ${updated.name} v${updated.version} to Cloudflare D1.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish version.");
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-340 space-y-4">
        <div className="h-8 w-52 animate-pulse rounded bg-surface" />
        <div className="h-64 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />
      </div>
    );
  }

  if (error || !meta) {
    return (
      <div className="mx-auto max-w-340">
        <Link
          href="/schemas"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Schemas</span>
        </Link>
        <div
          role="alert"
          className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-destructive/35 bg-destructive/5 px-6 py-14 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {error ?? "Schema not found."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-340 space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link
            href="/schemas"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Schemas</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {meta.name}
            </h1>
            <span className="font-mono text-xs text-signal">v{meta.version}</span>
            <span
              className={`text-xs font-medium ${
                dirty ? "text-amber-700" : "text-ink-subtle"
              }`}
            >
              {dirty ? "Unsaved changes" : "Saved"}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-muted">{meta.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addField}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-xs font-medium text-foreground hover:bg-surface"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add Field</span>
          </button>
          <button
            type="button"
            onClick={() => void handlePublish()}
            disabled={publishing || errors.length > 0 || fields.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90 disabled:opacity-45"
          >
            <Check className="size-3.5" aria-hidden="true" />
            <span>{publishing ? "Publishing…" : `Publish v${meta.version + 1}`}</span>
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-signal/35 bg-signal-dim px-4 py-2 text-xs text-foreground"
        >
          {notice}
        </p>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive"
        >
          <p className="flex items-center gap-1.5 font-medium">
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            {errors.length} schema validation issue
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {fields.map((field, idx) => (
            <section
              key={field.id}
              className="rounded-2xl border border-hairline bg-surface-elevated p-4 md:p-5"
            >
              <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2.5">
                <span className="font-mono text-xs font-medium text-foreground">
                  {idx + 1}. {field.name || "unnamed_field"}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    aria-label="Move field up"
                    className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface disabled:opacity-35"
                  >
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === fields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    aria-label="Move field down"
                    className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface disabled:opacity-35"
                  >
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(field.id)}
                    aria-label={`Remove ${field.name}`}
                    className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Field name
                  </label>
                  <input
                    type="text"
                    value={field.name}
                    onChange={(e) => updateField(field.id, { name: e.target.value })}
                    className="h-9 w-full rounded-lg border border-hairline-strong bg-background px-2.5 font-mono text-xs text-foreground focus:border-signal focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Data type
                  </label>
                  <select
                    value={field.type}
                    onChange={(e) =>
                      updateField(field.id, { type: e.target.value as FieldDataType })
                    }
                    className="h-9 w-full rounded-lg border border-hairline-strong bg-background px-2.5 text-xs text-foreground focus:border-signal focus:outline-none"
                  >
                    {DATA_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Aliases (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={field.aliases}
                    onChange={(e) => updateField(field.id, { aliases: e.target.value })}
                    className="h-9 w-full rounded-lg border border-hairline-strong bg-background px-2.5 text-xs text-foreground focus:border-signal focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                    Default value
                  </label>
                  <input
                    type="text"
                    value={field.defaultValue}
                    onChange={(e) =>
                      updateField(field.id, { defaultValue: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-hairline-strong bg-background px-2.5 text-xs text-foreground focus:border-signal focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-5 text-xs text-foreground">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) =>
                      updateField(field.id, { required: e.target.checked })
                    }
                    className="accent-signal"
                  />
                  <span>Required</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={field.unique}
                    onChange={(e) =>
                      updateField(field.id, { unique: e.target.checked })
                    }
                    className="accent-signal"
                  />
                  <span>Unique identifier</span>
                </label>
              </div>
            </section>
          ))}
        </div>

        <aside className="xl:sticky xl:top-24 xl:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface-elevated">
            <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
              <h2 className="text-xs font-semibold text-foreground">
                Live JSON schema preview
              </h2>
              <span className="font-mono text-[11px] text-ink-subtle">
                {fields.length} fields
              </span>
            </div>
            <pre className="max-h-[calc(100vh-14rem)] overflow-auto bg-foreground p-4 font-mono text-[11px] leading-relaxed text-background">
              <code>{JSON.stringify(jsonPreview, null, 2)}</code>
            </pre>
          </div>
        </aside>
      </div>
    </div>
  );
}
