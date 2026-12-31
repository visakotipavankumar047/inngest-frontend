"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";

const STORAGE_KEY = "ingestos_active_import_job_id";

export const IMPORT_WORKFLOW_STEPS = [
  { id: "upload", label: "Upload", href: "/imports/new" },
  { id: "schema", label: "Schema", href: "/imports/new" },
  { id: "mapping", label: "Mapping", href: "/imports/mapping" },
  { id: "validation", label: "Validation", href: "/imports/validation" },
  { id: "review", label: "Review", href: "/imports/review" },
  { id: "import", label: "Import", href: "/imports/review" },
] as const;

export function setActiveImportJobId(jobId: string) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, jobId);
  } catch {
    // ignore storage quota errors
  }
}

export function useActiveImportJobId(): string {
  const searchParams = useSearchParams();
  const urlJobId = searchParams.get("jobId") ?? "";
  const [storedId, setStoredId] = useState("");

  useEffect(() => {
    if (urlJobId) {
      setActiveImportJobId(urlJobId);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      try {
        setStoredId(window.sessionStorage.getItem(STORAGE_KEY) ?? "");
      } catch {
        // ignore
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [urlJobId]);

  return urlJobId || storedId;
}

export function ImportStepBar({
  activeStep,
  jobId,
}: {
  activeStep: number;
  jobId?: string;
}) {
  const query = jobId ? `?jobId=${encodeURIComponent(jobId)}` : "";

  return (
    <nav
      aria-label="Import workflow progress"
      className="overflow-x-auto rounded-2xl border border-hairline bg-surface-elevated px-4 py-3"
    >
      <ol className="flex min-w-165 items-center justify-between gap-2">
        {IMPORT_WORKFLOW_STEPS.map((item, idx) => {
          const isActive = idx === activeStep;
          const isDone = idx < activeStep;
          const canLink = idx === 0 || (Boolean(jobId) && idx >= 2 && idx < activeStep);
          const content = (
            <span
              aria-current={isActive ? "step" : undefined}
              className={`flex items-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-medium ${
                isActive
                  ? "bg-signal-dim text-signal"
                  : isDone
                    ? "text-foreground"
                    : "text-ink-subtle"
              }`}
            >
              <span
                className={`inline-flex size-5 items-center justify-center rounded-full font-mono text-[11px] ${
                  isActive || isDone
                    ? "bg-signal text-signal-ink"
                    : "border border-hairline-strong text-ink-muted"
                }`}
              >
                {isDone ? <Check className="size-3" aria-hidden="true" /> : idx + 1}
              </span>
              <span className="whitespace-nowrap">{item.label}</span>
            </span>
          );

          return (
            <li key={item.id} className="flex flex-1 items-center gap-2">
              {canLink ? (
                <Link
                  href={`${item.href}${item.href === "/imports/new" ? "" : query}`}
                >
                  {content}
                </Link>
              ) : (
                content
              )}
              {idx < IMPORT_WORKFLOW_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`h-px flex-1 ${isDone ? "bg-signal" : "bg-hairline-strong"}`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
