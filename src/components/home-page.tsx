"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileSpreadsheet,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const MARQUEE_ITEMS = [
  { label: "CSV, XLSX, XLS & JSON", note: "Multi-sheet parsing" },
  { label: "Dynamic schemas", note: "Versioned PostgreSQL JSONB" },
  { label: "Hybrid AI mapping", note: "Rules, RapidFuzz & optional LLM" },
  { label: "DE / EN normalization", note: "Dates, decimals & aliases" },
  { label: "Duplicate detection", note: "Row & field-level errors" },
  { label: "Transactional upsert", note: "Batch writes with rollback" },
  { label: "Error reports", note: "Downloadable rejected rows" },
];

const MAPPING_EXAMPLES = [
  {
    source: "Firmenname",
    target: "company_name",
    type: "string · required",
    method: "Alias (DE → EN)",
    sample: "Bauer Tiefbau GmbH",
  },
  {
    source: "Ansprechpartner",
    target: "contact_person",
    type: "string · required",
    method: "Alias (DE → EN)",
    sample: "Jonas Weber",
  },
  {
    source: "E-Mail",
    target: "email",
    type: "email · unique",
    method: "Normalized match",
    sample: "j.weber@bauertiefbau.de",
  },
  {
    source: "Mitarbeiteranzahl",
    target: "employee_count",
    type: "integer · min 1",
    method: "RapidFuzz",
    sample: "42",
  },
  {
    source: "Gewerk_Kategorie",
    target: "trade_category",
    type: "enum · optional",
    method: "LLM fallback",
    sample: "Electrical",
  },
  {
    source: "Zertifikat_Ablauf",
    target: "certification_expiry",
    type: "date · ISO-8601",
    method: "LLM fallback",
    sample: "2027-06-30",
  },
];

const WORKFLOW_STEPS = [
  {
    index: "01",
    name: "Upload",
    title: "Drop messy Excel, CSV, or JSON files",
    body: "Detect file formats and multiple worksheets automatically, enforce size limits, and profile column types, missing values, and sample rows.",
    meta: "CSV · XLSX · XLS · JSON",
  },
  {
    index: "02",
    name: "Schema",
    title: "Pick or version a target schema",
    body: "Define field names, types, required flags, regex rules, allowed values, and unique identifiers stored cleanly in versioned PostgreSQL JSONB.",
    meta: "No schema migrations per customer",
  },
  {
    index: "03",
    name: "Mapping",
    title: "Review hybrid column suggestions",
    body: "Exact, normalized, template, alias, and RapidFuzz matchers run first. Ambiguous columns fall back to structured LLM outputs—always requiring human approval.",
    meta: "Usable without an OpenAI key",
  },
  {
    index: "04",
    name: "Validation",
    title: "Normalize and catch every bad cell",
    body: "Trim whitespace, convert German and English dates and decimals, detect duplicate identifiers, and surface actionable row- and field-level errors.",
    meta: "Zero silent data drops",
  },
  {
    index: "05",
    name: "Review",
    title: "Correct or exclude records inline",
    body: "Filter valid and invalid rows inside a spreadsheet-style preview, fix broken values in place, and save approved mappings as reusable templates.",
    meta: "Human-in-the-loop control",
  },
  {
    index: "06",
    name: "Import",
    title: "Commit in transactional batches",
    body: "Run insert-only, update-only, or idempotent upsert imports with configurable batch sizes, audit logs, and downloadable error reports.",
    meta: "PostgreSQL bulk transactions",
  },
];

const DATASETS = [
  {
    name: "Subcontractors",
    issues: "German headers, duplicate tax IDs, inconsistent trade labels",
  },
  {
    name: "Construction projects",
    issues: "Mixed EU/US date formats, missing site leads, budget decimals",
  },
  {
    name: "Workers",
    issues: "Malformed emails, whitespace padding, duplicate badges",
  },
  {
    name: "Certifications",
    issues: "Expired safety dates, free-text issuer names, optional refs",
  },
  {
    name: "Equipment",
    issues: "Asset ID conflicts, boolean availability variants, null hours",
  },
  {
    name: "Companies",
    issues: "Legal suffix variations, locale-aware counts, missing phones",
  },
];

const INTEGRITY_PILLARS = [
  {
    icon: Layers,
    title: "Deterministic rules before AI",
    body: "Exact, normalized, saved template, alias, and RapidFuzz matchers resolve predictable headers locally before any LLM fallback is considered.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy-first LLM payloads",
    body: "Only column headers, schema descriptions, and redacted samples are needed for ambiguous fields—and the full import flow works without an API key.",
  },
  {
    icon: GitBranch,
    title: "Auditable bulk transactions",
    body: "Every import job stores schema version, mapping config, row counts, duration, validation errors, and a downloadable report for rejected rows.",
  },
];

type PreviewRow = {
  id: number;
  company: string;
  contact: string;
  email: string;
  fixedEmail: string;
  employees: string;
  status: "valid" | "error";
  error?: string;
  excluded?: boolean;
};

const INITIAL_ROWS: PreviewRow[] = [
  {
    id: 1,
    company: "Bauer Tiefbau GmbH",
    contact: "Jonas Weber",
    email: "j.weber@bauertiefbau.de",
    fixedEmail: "j.weber@bauertiefbau.de",
    employees: "42",
    status: "valid",
  },
  {
    id: 2,
    company: "Nordic Steel Works",
    contact: "Hannah Klein",
    email: "hannah.klein@@nordicsteel.eu",
    fixedEmail: "hannah.klein@nordicsteel.eu",
    employees: "18",
    status: "error",
    error: "Invalid email format",
  },
  {
    id: 3,
    company: "Alpen Elektro AG",
    contact: "Lukas Meyer",
    email: "office@alpenelektro.de",
    fixedEmail: "office@alpenelektro.de",
    employees: "64",
    status: "valid",
  },
  {
    id: 4,
    company: "Rhein Beton GmbH",
    contact: "Sofia Becker",
    email: "missing",
    fixedEmail: "s.becker@rheinbeton.de",
    employees: "29",
    status: "error",
    error: "Required email missing",
  },
];

export function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mappingMode, setMappingMode] = useState<"local" | "hybrid">("hybrid");
  const [filter, setFilter] = useState<"all" | "error" | "valid">("all");
  const [rows, setRows] = useState<PreviewRow[]>(INITIAL_ROWS);

  const visibleRows = rows.filter((row) => {
    if (filter === "error") return row.status === "error" && !row.excluded;
    if (filter === "valid") return row.status === "valid" && !row.excluded;
    return true;
  });

  const handleFixRow = (id: number) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id
          ? {
              ...row,
              email: row.fixedEmail,
              status: "valid",
              error: undefined,
              excluded: false,
            }
          : row
      )
    );
  };

  const handleToggleExclude = (id: number) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, excluded: !row.excluded } : row
      )
    );
  };

  useGSAP(
    () => {
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReduced) {
        gsap.set(".hero-reveal, .scroll-reveal", { opacity: 1, y: 0 });
        gsap.set(".pipeline-spine-fill", { scaleY: 1 });
        return;
      }

      gsap.from(".hero-reveal", {
        y: 22,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      const marqueeTween = gsap.to(".marquee-track", {
        xPercent: -50,
        duration: 34,
        ease: "none",
        repeat: -1,
      });

      gsap.fromTo(
        ".signal-pulse-bar",
        { xPercent: -120 },
        {
          xPercent: 420,
          duration: 3.6,
          ease: "power1.inOut",
          repeat: -1,
          repeatDelay: 0.3,
        }
      );

      gsap.fromTo(
        ".hero-beam",
        { xPercent: -100, opacity: 0 },
        {
          xPercent: 220,
          opacity: 0.9,
          duration: 3,
          ease: "power2.inOut",
          repeat: -1,
          repeatDelay: 1.1,
        }
      );

      const marqueeZone = rootRef.current?.querySelector(".marquee-zone");
      const onEnter = () =>
        gsap.to(marqueeTween, { timeScale: 0.25, duration: 0.45 });
      const onLeave = () =>
        gsap.to(marqueeTween, { timeScale: 1, duration: 0.45 });
      marqueeZone?.addEventListener("mouseenter", onEnter);
      marqueeZone?.addEventListener("mouseleave", onLeave);

      gsap.fromTo(
        ".pipeline-spine-fill",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".pipeline-section",
            start: "top 68%",
            end: "bottom 72%",
            scrub: 0.4,
          },
        }
      );

      gsap.utils.toArray<HTMLElement>(".parallax-media").forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -4, scale: 1.06 },
          {
            yPercent: 4,
            scale: 1.06,
            ease: "none",
            scrollTrigger: {
              trigger: el.parentElement,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".scroll-reveal").forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.72,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });

      return () => {
        marqueeZone?.removeEventListener("mouseenter", onEnter);
        marqueeZone?.removeEventListener("mouseleave", onLeave);
      };
    },
    { scope: rootRef }
  );

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen bg-background text-foreground"
    >
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-340 items-center justify-between px-6 md:px-10">
          <Link href="/" aria-label="IngestOS home" className="flex items-center">
            <Image
              src="/ingustlogo.png"
              alt="IngestOS"
              width={240}
              height={78}
              priority
              className="h-12 w-auto object-contain md:h-14"
            />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-8 text-sm text-ink-muted md:flex"
          >
            <a
              href="#mapping"
              className="transition-colors hover:text-foreground"
            >
              Column mapping
            </a>
            <a
              href="#workflow"
              className="transition-colors hover:text-foreground"
            >
              Workflow
            </a>
            <a
              href="#datasets"
              className="transition-colors hover:text-foreground"
            >
              Datasets
            </a>
            <a
              href="#preview"
              className="transition-colors hover:text-foreground"
            >
              Validation
            </a>
            <Link
              href="/dashboard"
              className="font-medium text-foreground transition-colors hover:text-signal"
            >
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-ink-muted transition-colors hover:text-foreground"
            >
              Log in
            </Link>
            <Link
              href="/imports/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-signal px-4 py-2 text-sm font-medium text-signal-ink transition-opacity hover:opacity-90 active:translate-y-px"
            >
              <span>Try an Import</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero — fitted cleanly inside 1280×800 */}
        <section className="relative hairline-grid border-b border-hairline">
          <div className="mx-auto grid max-w-340 grid-cols-1 items-center gap-10 px-6 py-12 md:px-10 lg:grid-cols-12 lg:gap-12 lg:py-16">
            <div className="min-w-0 lg:col-span-5">
              <p className="hero-reveal mb-5 font-mono text-xs text-signal">
                AI-assisted data import for construction teams
              </p>
              <h1 className="hero-reveal min-w-0 wrap-break-word text-[clamp(2.45rem,4.8vw,4.25rem)] font-semibold leading-none tracking-[-0.035em] text-foreground">
                Turn messy spreadsheets into trusted records.
              </h1>
              <p className="hero-reveal mt-6 max-w-[44ch] text-base leading-relaxed text-ink-muted md:text-lg">
                IngestOS automates Excel, CSV, and JSON imports for
                subcontractors, projects, and workers—with human approval before
                every write.
              </p>

              <div className="hero-reveal mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/imports/new"
                  className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-sm font-semibold text-signal-ink transition-opacity hover:opacity-90 active:translate-y-px"
                >
                  <span>Try an Import</span>
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
                <a
                  href="#workflow"
                  className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-surface-elevated px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface"
                >
                  <span>See the workflow</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="hero-reveal relative min-w-0 lg:col-span-7">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-hairline-strong bg-surface-elevated shadow-[0_20px_56px_-26px_rgba(10,8,23,0.18)]">
                <Image
                  src="/images/ingest-hero-light.jpg"
                  alt="Multiple data inputs converging through a frosted glass manifold into one clean cobalt output stream on warm ivory stone"
                  fill
                  priority
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-signal/20"
                >
                  <div className="hero-beam h-0.5 w-1/3 bg-linear-to-r from-transparent via-signal to-transparent will-change-transform" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Continuous GSAP passing execution line */}
        <section
          aria-label="Core platform capabilities"
          className="marquee-zone relative overflow-hidden border-b border-hairline bg-surface py-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden bg-hairline"
          >
            <div className="signal-pulse-bar h-full w-1/4 bg-linear-to-r from-transparent via-signal to-transparent will-change-transform" />
          </div>

          <div className="signal-mask-x overflow-hidden">
            <div className="marquee-track flex w-max items-center will-change-transform">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  aria-hidden={dup === 1}
                  className="flex shrink-0 items-center gap-12 pr-12"
                >
                  {MARQUEE_ITEMS.map((item) => (
                    <div
                      key={`${dup}-${item.label}`}
                      className="flex items-baseline gap-3 whitespace-nowrap"
                    >
                      <span
                        aria-hidden="true"
                        className="inline-block h-px w-8 bg-signal align-middle"
                      />
                      <span className="text-lg font-medium tracking-tight text-foreground md:text-xl">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs text-ink-subtle">
                        {item.note}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px overflow-hidden bg-hairline"
          >
            <div className="signal-pulse-bar h-full w-1/4 bg-linear-to-r from-transparent via-signal to-transparent will-change-transform" />
          </div>
        </section>

        {/* Signature: Hybrid Column Mapping (DE/EN Construction Headers) */}
        <section
          id="mapping"
          className="border-b border-hairline bg-background py-24 md:py-28"
        >
          <div className="mx-auto max-w-340 px-6 md:px-10">
            <div className="scroll-reveal flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-[58ch]">
                <p className="mb-4 font-mono text-xs text-signal">
                  Hybrid column mapping
                </p>
                <h2 className="min-w-0 wrap-break-word text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-foreground">
                  German and English headers, mapped with proof.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-ink-muted">
                  Deterministic matchers run first—exact, normalized, template,
                  alias, and RapidFuzz. Structured LLM suggestions only handle
                  ambiguous fields, and nothing commits without approval.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Matching strategy view"
                className="inline-flex shrink-0 self-start rounded-full border border-hairline-strong bg-surface p-1 lg:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mappingMode === "hybrid"}
                  onClick={() => setMappingMode("hybrid")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    mappingMode === "hybrid"
                      ? "bg-surface-elevated text-foreground shadow-xs"
                      : "text-ink-muted hover:text-foreground"
                  }`}
                >
                  <Sparkles className="size-3.5 text-signal" aria-hidden="true" />
                  <span>Hybrid + LLM</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mappingMode === "local"}
                  onClick={() => setMappingMode("local")}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    mappingMode === "local"
                      ? "bg-surface-elevated text-foreground shadow-xs"
                      : "text-ink-muted hover:text-foreground"
                  }`}
                >
                  No API key
                </button>
              </div>
            </div>

            <div className="scroll-reveal mt-10 overflow-x-auto rounded-2xl border border-hairline-strong bg-surface-elevated">
              <table className="w-full min-w-180 border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-surface text-xs font-medium text-ink-muted">
                    <th className="px-5 py-3.5">Source header</th>
                    <th className="px-5 py-3.5">Target schema field</th>
                    <th className="px-5 py-3.5">Constraint</th>
                    <th className="px-5 py-3.5">Matching method</th>
                    <th className="px-5 py-3.5">Sample value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {MAPPING_EXAMPLES.map((row) => {
                    const needsReview =
                      mappingMode === "local" && row.method === "LLM fallback";
                    return (
                      <tr
                        key={row.source}
                        className="transition-colors hover:bg-surface/60"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-medium text-foreground">
                          {row.source}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-signal">
                          {needsReview ? "Needs manual pick" : row.target}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-muted">
                          {row.type}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-foreground">
                          {needsReview ? "Unmatched locally" : row.method}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-subtle">
                          {row.sample}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Guided 6-step workflow with scroll-scrubbed GSAP cobalt spine */}
        <section
          id="workflow"
          className="pipeline-section border-b border-hairline bg-surface py-24 md:py-32"
        >
          <div className="mx-auto max-w-340 px-6 md:px-10">
            <div className="scroll-reveal max-w-[58ch]">
              <p className="mb-4 font-mono text-xs text-signal">
                Core import workflow
              </p>
              <h2 className="text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-foreground">
                Six controlled steps from raw file to committed rows.
              </h2>
            </div>

            <div className="relative mt-16 pl-8 md:pl-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 bottom-2 left-2 w-px bg-hairline-strong md:left-4"
              >
                <div className="pipeline-spine-fill h-full w-full origin-top bg-signal will-change-transform" />
              </div>

              <ol className="space-y-12 md:space-y-16">
                {WORKFLOW_STEPS.map((step) => (
                  <li
                    key={step.index}
                    className="scroll-reveal relative grid grid-cols-1 items-baseline gap-3 border-b border-hairline pb-10 last:border-b-0 last:pb-0 lg:grid-cols-12 lg:gap-8"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-7.25 size-2.5 rounded-full border-2 border-signal bg-background md:-left-10.75"
                    />
                    <div className="flex items-baseline gap-3 lg:col-span-3">
                      <span className="font-mono text-xs font-medium text-signal">
                        {step.index}
                      </span>
                      <span className="text-sm font-medium text-ink-muted">
                        {step.name}
                      </span>
                    </div>
                    <div className="min-w-0 lg:col-span-6">
                      <h3 className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                        {step.title}
                      </h3>
                      <p className="mt-2.5 max-w-[52ch] text-sm leading-relaxed text-ink-muted md:text-base">
                        {step.body}
                      </p>
                    </div>
                    <div className="font-mono text-xs text-ink-subtle lg:col-span-3 lg:text-right">
                      {step.meta}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Construction domain datasets + Observability visual */}
        <section
          id="datasets"
          className="border-b border-hairline bg-background py-24 md:py-32"
        >
          <div className="mx-auto grid max-w-340 grid-cols-1 items-start gap-14 px-6 md:px-10 lg:grid-cols-12">
            <div className="scroll-reveal min-w-0 lg:col-span-6">
              <p className="mb-4 font-mono text-xs text-signal">
                Built for construction ops
              </p>
              <h2 className="min-w-0 wrap-break-word text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-foreground">
                Six synthetic datasets, clean and deliberately messy.
              </h2>
              <p className="mt-4 max-w-[50ch] text-base leading-relaxed text-ink-muted">
                Test every rule against realistic construction spreadsheets with
                mixed headers, duplicate identifiers, invalid emails, and
                regional formatting—zero real customer data.
              </p>

              <dl className="mt-10 divide-y divide-hairline border-y border-hairline">
                {DATASETS.map((item) => (
                  <div
                    key={item.name}
                    className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-12 sm:gap-4"
                  >
                    <dt className="flex items-center gap-2 text-sm font-medium text-foreground sm:col-span-5">
                      <FileSpreadsheet
                        className="size-4 shrink-0 text-signal"
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </dt>
                    <dd className="text-sm text-ink-muted sm:col-span-7">
                      {item.issues}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="scroll-reveal min-w-0 space-y-10 lg:col-span-6">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-hairline bg-surface-elevated shadow-[0_20px_56px_-28px_rgba(10,8,23,0.16)]">
                <Image
                  src="/images/ingest-trace-light.jpg"
                  alt="Three stacked translucent glass slabs pierced by a vertical cobalt light beam representing layered data validation and auditability"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="parallax-media object-cover will-change-transform"
                />
              </div>

              <div className="space-y-6">
                {INTEGRITY_PILLARS.map(({ icon: Icon, title, body }) => (
                  <div key={title} className="flex gap-4">
                    <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-hairline-strong bg-surface-elevated text-signal">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-medium text-foreground">
                        {title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Validation Preview */}
        <section
          id="preview"
          className="border-b border-hairline bg-surface py-24 md:py-28"
        >
          <div className="mx-auto max-w-340 px-6 md:px-10">
            <div className="scroll-reveal flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-[56ch]">
                <p className="mb-4 font-mono text-xs text-signal">
                  Data validation preview
                </p>
                <h2 className="text-[clamp(1.85rem,3vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground">
                  Fix or exclude invalid rows before commit.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted md:text-base">
                  Local interactive sample showing inline row-level validation
                  on synthetic subcontractor data.
                </p>
              </div>

              <div className="inline-flex shrink-0 self-start rounded-full border border-hairline-strong bg-background p-1 md:self-auto">
                {(["all", "error", "valid"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                      filter === tab
                        ? "bg-surface-elevated text-foreground shadow-xs"
                        : "text-ink-muted hover:text-foreground"
                    }`}
                  >
                    {tab === "error" ? "Needs fix" : tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="scroll-reveal mt-10 overflow-x-auto rounded-2xl border border-hairline-strong bg-surface-elevated">
              <table className="w-full min-w-180 border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-surface text-xs font-medium text-ink-muted">
                    <th className="px-5 py-3.5">Company</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Staff</th>
                    <th className="px-5 py-3.5">Validation</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-8 text-center text-sm text-ink-muted"
                      >
                        No rows match this filter.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((row) => (
                      <tr
                        key={row.id}
                        className={row.excluded ? "opacity-45" : ""}
                      >
                        <td className="px-5 py-3.5 font-medium text-foreground">
                          {row.company}
                        </td>
                        <td className="px-5 py-3.5 text-ink-muted">
                          {row.contact}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-foreground">
                          {row.email}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-ink-muted">
                          {row.employees}
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          {row.excluded ? (
                            <span className="text-ink-subtle">Excluded</span>
                          ) : row.status === "valid" ? (
                            <span className="inline-flex items-center gap-1.5 text-signal">
                              <Check className="size-3.5" aria-hidden="true" />
                              <span>Valid</span>
                            </span>
                          ) : (
                            <span className="text-destructive">{row.error}</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {row.status === "error" && !row.excluded ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleFixRow(row.id)}
                                className="rounded-full bg-signal px-3 py-1 text-xs font-medium text-signal-ink transition-opacity hover:opacity-90"
                              >
                                Apply fix
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleExclude(row.id)}
                                aria-label={`Exclude ${row.company}`}
                                className="inline-flex size-7 items-center justify-center rounded-full border border-hairline-strong text-ink-muted transition-colors hover:text-foreground"
                              >
                                <X className="size-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ) : row.excluded ? (
                            <button
                              type="button"
                              onClick={() => handleToggleExclude(row.id)}
                              className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-signal"
                            >
                              Restore
                            </button>
                          ) : (
                            <span className="text-xs text-ink-subtle">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="bg-background py-24 md:py-32">
          <div className="mx-auto max-w-340 px-6 md:px-10">
            <div className="scroll-reveal flex flex-col justify-between gap-10 border-t border-hairline pt-12 lg:flex-row lg:items-end">
              <div className="max-w-[54ch]">
                <h2 className="text-[clamp(2rem,4vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-foreground">
                  Clean imports, without losing human control.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-ink-muted">
                  Try the schema builder, column mapper, and bulk import
                  workflow with the sample CSV or your own test file.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-full border border-hairline-strong bg-surface-elevated px-5 py-3 text-sm font-medium text-foreground transition-colors hover:bg-surface"
                >
                  Open dashboard
                </Link>
                <Link
                  href="/imports/new"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-signal px-6 py-3 text-sm font-semibold text-signal-ink transition-opacity hover:opacity-90"
                >
                  <span>Try an Import</span>
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline bg-background py-8">
        <div className="mx-auto flex max-w-340 flex-col items-start justify-between gap-4 px-6 text-sm text-ink-subtle sm:flex-row sm:items-center md:px-10">
          <Image
            src="/ingustlogo.png"
            alt="IngestOS"
            width={180}
            height={58}
            className="h-10 w-auto object-contain md:h-11"
          />
          <span>
            AI-assisted data import platform for construction operations
          </span>
        </div>
      </footer>
    </div>
  );
}
