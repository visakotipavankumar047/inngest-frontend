"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Menu, Settings, X } from "lucide-react";

function getGreeting(hour: number): string {
  if (hour >= 19 || hour < 5) return "Good Night";
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export function DashboardHeader({
  mobileOpen,
  onToggleMobile,
}: {
  mobileOpen: boolean;
  onToggleMobile: () => void;
}) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [greeting, setGreeting] = useState("Welcome");
  const [userName, setUserName] = useState("User");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setGreeting(getGreeting(new Date().getHours()));
      try {
        const raw = window.localStorage.getItem("ingestos_user");
        if (raw) {
          const parsed = JSON.parse(raw) as { name?: string };
          if (parsed.name) setUserName(parsed.name);
        }
      } catch {
        // leave default name
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleLogout = () => {
    window.localStorage.removeItem("ingestos_token");
    window.localStorage.removeItem("ingestos_user");
    setOpen(false);
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-hairline bg-background/95 px-4 backdrop-blur-md md:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobile}
          aria-label={mobileOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={mobileOpen}
          className="inline-flex size-10 items-center justify-center rounded-xl border border-hairline-strong bg-surface-elevated text-foreground transition-colors hover:bg-surface md:hidden"
        >
          {mobileOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>

        <Link
          href="/dashboard"
          aria-label="IngestOS dashboard"
          className="flex shrink-0 items-center"
        >
          <Image
            src="/ingustlogo.png"
            alt="IngestOS"
            width={240}
            height={78}
            priority
            className="h-11 w-auto object-contain sm:h-12 md:h-14"
          />
        </Link>
      </div>

      <div ref={menuRef} className="relative flex items-center gap-4">
        <p className="hidden text-sm text-ink-muted sm:block">
          {greeting},{" "}
          <span className="font-medium text-foreground">{userName}</span>
        </p>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline-strong bg-surface-elevated px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface"
        >
          <span className="max-w-36 truncate">{userName}</span>
          <ChevronDown
            className={`size-4 text-ink-muted transition-transform ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute top-12 right-0 w-48 overflow-hidden rounded-xl border border-hairline-strong bg-surface-elevated p-1.5 shadow-[0_14px_36px_-16px_rgba(10,8,23,0.22)]"
          >
            <Link
              href="/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-surface"
            >
              <Settings className="size-4 text-ink-muted" aria-hidden="true" />
              <span>Settings</span>
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-destructive transition-colors hover:bg-surface"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
