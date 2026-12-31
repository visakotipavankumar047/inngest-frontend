"use client";

import { useEffect, useState } from "react";
import { Check, Info, RotateCcw, Save } from "lucide-react";
import { getSettingsStatus, type SettingsStatusDto } from "@/lib/api";

type SettingsState = {
  workspaceName: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  defaultImportMode: "upsert" | "insert" | "update";
  duplicatePolicy: "update" | "skip" | "flag";
  batchSize: number;
  maxUploadMb: number;
  validationPolicy: "exclude" | "block";
  aiEnabled: boolean;
  aiModel: string;
  confidenceThreshold: number;
  fallbackPolicy: "rules_only" | "ai_for_ambiguous";
  notifyComplete: boolean;
  notifyFailure: boolean;
  notifyValidation: boolean;
};

const DEFAULT_SETTINGS: SettingsState = {
  workspaceName: "IngestOS Workspace",
  locale: "en-DE",
  timezone: "Europe/Berlin",
  dateFormat: "YYYY-MM-DD",
  defaultImportMode: "upsert",
  duplicatePolicy: "update",
  batchSize: 500,
  maxUploadMb: 10,
  validationPolicy: "exclude",
  aiEnabled: true,
  aiModel: "gpt-4o-mini",
  confidenceThreshold: 75,
  fallbackPolicy: "ai_for_ambiguous",
  notifyComplete: true,
  notifyFailure: true,
  notifyValidation: true,
};

const MOCK_INTEGRATIONS = [
  {
    name: "FastAPI parsing & validation service",
    status: "Mock: Connected",
    detail: "Excel, CSV, JSON parsing, fuzzy matching, and validation.",
    tone: "text-signal",
  },
  {
    name: "Cloudflare D1 database",
    status: "Mock: Remote configured",
    detail: "ingestos-db — credentials kept server-side only.",
    tone: "text-signal",
  },
  {
    name: "Cloudflare R2 object storage",
    status: "Mock: Bucket ready",
    detail: "ingestos-uploads — keys never exposed to the browser.",
    tone: "text-signal",
  },
];

export function SettingsView() {
  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [liveStatus, setLiveStatus] = useState<SettingsStatusDto | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getSettingsStatus()
      .then((res) => {
        if (active) {
          setLiveStatus(res);
          setStatusError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setStatusError(
            err instanceof Error ? err.message : "Backend unreachable."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const dirty = JSON.stringify(settings) !== JSON.stringify(savedSnapshot);

  const update = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
    setNotice(null);
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    setSavedSnapshot(settings);
    setNotice("Settings saved locally in browser state.");
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    setNotice("Defaults restored. Click Save Changes to keep them.");
  };

  return (
    <div className="mx-auto max-w-250 space-y-6">
      <div className="flex items-center gap-2.5 rounded-xl border border-hairline-strong bg-surface px-4 py-2.5 text-xs text-ink-muted">
        <Info className="size-4 shrink-0 text-signal" aria-hidden="true" />
        <span>
          Integration statuses are mock frontend states. API keys and Cloudflare credentials are never exposed in the browser.
        </span>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Settings
            </h1>
            <span
              className={`text-xs font-medium ${
                dirty ? "text-amber-700" : "text-ink-subtle"
              }`}
            >
              {dirty ? "Unsaved changes" : "Saved"}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Configure workspace defaults, import policies, AI fallback, and notifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-xs font-medium text-foreground hover:bg-surface"
          >
            <RotateCcw className="size-3.5 text-ink-muted" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-semibold text-signal-ink hover:opacity-90 disabled:opacity-45"
          >
            <Save className="size-3.5" aria-hidden="true" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="inline-flex items-center gap-2 rounded-xl border border-signal/35 bg-signal-dim px-4 py-2 text-xs text-foreground"
        >
          <Check className="size-3.5 text-signal" aria-hidden="true" />
          {notice}
        </p>
      )}

      {/* General */}
      <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 md:p-6">
        <h2 className="text-sm font-semibold text-foreground">General</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Workspace name
            </label>
            <input
              type="text"
              value={settings.workspaceName}
              onChange={(e) => update("workspaceName", e.target.value)}
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Locale
            </label>
            <select
              value={settings.locale}
              onChange={(e) => update("locale", e.target.value)}
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
            >
              <option value="en-DE">English (Germany)</option>
              <option value="de-DE">Deutsch (Deutschland)</option>
              <option value="en-US">English (US)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Timezone
            </label>
            <select
              value={settings.timezone}
              onChange={(e) => update("timezone", e.target.value)}
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
            >
              <option value="Europe/Berlin">Europe/Berlin (CET)</option>
              <option value="UTC">UTC</option>
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="America/New_York">America/New_York (EST)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Date format
            </label>
            <select
              value={settings.dateFormat}
              onChange={(e) => update("dateFormat", e.target.value)}
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
              <option value="DD.MM.YYYY">DD.MM.YYYY (EU)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Import Preferences */}
      <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 md:p-6">
        <h2 className="text-sm font-semibold text-foreground">
          Import preferences
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Default import mode
            </label>
            <select
              value={settings.defaultImportMode}
              onChange={(e) =>
                update(
                  "defaultImportMode",
                  e.target.value as SettingsState["defaultImportMode"]
                )
              }
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
            >
              <option value="upsert">Upsert</option>
              <option value="insert">Insert only</option>
              <option value="update">Update only</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Duplicate handling
            </label>
            <select
              value={settings.duplicatePolicy}
              onChange={(e) =>
                update(
                  "duplicatePolicy",
                  e.target.value as SettingsState["duplicatePolicy"]
                )
              }
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
            >
              <option value="update">Update existing</option>
              <option value="skip">Skip duplicates</option>
              <option value="flag">Flag for review</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Validation policy
            </label>
            <select
              value={settings.validationPolicy}
              onChange={(e) =>
                update(
                  "validationPolicy",
                  e.target.value as SettingsState["validationPolicy"]
                )
              }
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground focus:border-signal focus:outline-none"
            >
              <option value="exclude">Exclude invalid rows</option>
              <option value="block">Block import on error</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Batch size (rows)
            </label>
            <input
              type="number"
              min={50}
              max={5000}
              value={settings.batchSize}
              onChange={(e) => update("batchSize", Number(e.target.value) || 500)}
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 font-mono text-sm text-foreground focus:border-signal focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Max upload size (MB)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.maxUploadMb}
              onChange={(e) => update("maxUploadMb", Number(e.target.value) || 10)}
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 font-mono text-sm text-foreground focus:border-signal focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* AI Configuration */}
      <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              AI configuration
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              OpenAI API status: <span className="font-medium text-foreground">Mock — Optional (rules run first)</span>
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={settings.aiEnabled}
              onChange={(e) => update("aiEnabled", e.target.checked)}
              className="accent-signal"
            />
            <span>Enable AI mapping suggestions</span>
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Model
            </label>
            <select
              disabled={!settings.aiEnabled}
              value={settings.aiModel}
              onChange={(e) => update("aiModel", e.target.value)}
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground disabled:opacity-50"
            >
              <option value="gpt-4o-mini">gpt-4o-mini</option>
              <option value="gpt-4.1-mini">gpt-4.1-mini</option>
              <option value="gpt-4o">gpt-4o</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Fallback policy
            </label>
            <select
              disabled={!settings.aiEnabled}
              value={settings.fallbackPolicy}
              onChange={(e) =>
                update(
                  "fallbackPolicy",
                  e.target.value as SettingsState["fallbackPolicy"]
                )
              }
              className="h-10 w-full rounded-xl border border-hairline-strong bg-background px-3 text-sm text-foreground disabled:opacity-50"
            >
              <option value="ai_for_ambiguous">AI for ambiguous fields</option>
              <option value="rules_only">Rules &amp; fuzzy only</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Confidence threshold</span>
              <span className="font-mono text-foreground">{settings.confidenceThreshold}%</span>
            </label>
            <input
              type="range"
              min={50}
              max={95}
              step={5}
              disabled={!settings.aiEnabled}
              value={settings.confidenceThreshold}
              onChange={(e) => update("confidenceThreshold", Number(e.target.value))}
              className="mt-2 w-full accent-signal disabled:opacity-50"
            />
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 md:p-6">
        <h2 className="text-sm font-semibold text-foreground">Integrations</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Server-side connections (mock status until wired to secure backend endpoints).
        </p>
        <ul className="mt-4 divide-y divide-hairline">
          {(liveStatus
            ? [
                {
                  name: "FastAPI parsing & validation service",
                  status: liveStatus.fastapi.connected ? "Connected" : "Offline",
                  detail: `Service: ${liveStatus.fastapi.service}`,
                  tone: liveStatus.fastapi.connected ? "text-signal" : "text-destructive",
                },
                {
                  name: "Cloudflare D1 database",
                  status: liveStatus.d1.configured
                    ? `Configured (${liveStatus.d1.mode})`
                    : "Not configured",
                  detail: `${liveStatus.d1.database_name} — server-side only.`,
                  tone: liveStatus.d1.configured ? "text-signal" : "text-destructive",
                },
                {
                  name: "Cloudflare R2 object storage",
                  status: liveStatus.r2.configured ? "Bucket ready" : "Not configured",
                  detail: `${liveStatus.r2.bucket} — server-side only.`,
                  tone: liveStatus.r2.configured ? "text-signal" : "text-destructive",
                },
                {
                  name: "OpenAI API (optional LLM fallback)",
                  status: liveStatus.openai.configured ? "Key present" : "Not set (rules mode)",
                  detail: "Secret stays server-side in backend/.env.",
                  tone: liveStatus.openai.configured ? "text-signal" : "text-ink-muted",
                },
              ]
            : MOCK_INTEGRATIONS.map((m) => ({
                ...m,
                status: statusError ? "API offline" : "Checking…",
                tone: statusError ? "text-destructive" : "text-ink-subtle",
              }))
          ).map((item) => (
            <li
              key={item.name}
              className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{item.name}</p>
                <p className="text-xs text-ink-muted">{item.detail}</p>
              </div>
              <span className={`font-mono text-xs font-medium ${item.tone}`}>
                {item.status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Notifications */}
      <section className="rounded-2xl border border-hairline bg-surface-elevated p-5 md:p-6">
        <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
        <div className="mt-4 space-y-3 text-sm text-foreground">
          <label className="flex cursor-pointer items-center justify-between">
            <span>Import completion notifications</span>
            <input
              type="checkbox"
              checked={settings.notifyComplete}
              onChange={(e) => update("notifyComplete", e.target.checked)}
              className="accent-signal"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between">
            <span>Import failure notifications</span>
            <input
              type="checkbox"
              checked={settings.notifyFailure}
              onChange={(e) => update("notifyFailure", e.target.checked)}
              className="accent-signal"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between">
            <span>Validation alerts</span>
            <input
              type="checkbox"
              checked={settings.notifyValidation}
              onChange={(e) => update("notifyValidation", e.target.checked)}
              className="accent-signal"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
