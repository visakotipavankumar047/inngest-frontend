"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  Plus,
  Settings,
  Table2,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
  { label: "Imports", href: "/imports", icon: FileSpreadsheet },
  { label: "Schemas", href: "/schemas", icon: Database },
  { label: "Templates", href: "/templates", icon: BookOpen },
  { label: "Records", href: "/records", icon: Table2 },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Activity", href: "/activity", icon: Activity },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function DashboardSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <nav aria-label="Dashboard navigation" className="flex flex-col gap-1">
        <Link
          href="/imports/new"
          onClick={onCloseMobile}
          className="mb-3 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-signal px-4 text-sm font-semibold text-signal-ink transition-opacity hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>New Import</span>
        </Link>

        {NAV_ITEMS.map(({ label, href, icon: Icon, exact }) => {
          const isActive = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={onCloseMobile}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-signal-dim text-signal"
                  : "text-ink-muted hover:bg-background hover:text-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <p className="border-t border-hairline px-3 pt-4 text-xs text-ink-subtle">
        IngestOS
      </p>
    </div>
  );

  return (
    <>
      {/* Persistent sticky desktop sidebar */}
      <aside className="sticky top-20 hidden h-[calc(100vh-5rem)] w-60 shrink-0 overflow-y-auto border-r border-hairline bg-surface md:block">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 md:hidden">
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={onCloseMobile}
            className="absolute inset-0 bg-foreground/25 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 h-full w-64 border-r border-hairline bg-surface pt-20 shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
