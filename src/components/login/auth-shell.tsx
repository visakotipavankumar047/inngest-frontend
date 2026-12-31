"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { signIn, signUp } from "@/lib/api";

type AuthMode = "login" | "signup";

export function AuthShell({ mode }: { mode: AuthMode }) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (isSignup && name.trim().length < 2) {
      setError("Enter your name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = isSignup
        ? await signUp(name.trim(), trimmedEmail, password)
        : await signIn(trimmedEmail, password);
      window.localStorage.setItem("ingestos_token", res.access_token);
      window.localStorage.setItem("ingestos_user", JSON.stringify(res.user));
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reach the auth API."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid min-h-screen max-w-340 grid-cols-1 lg:grid-cols-12">
        {/* Form column */}
        <div className="flex flex-col justify-between px-6 py-8 md:px-10 lg:col-span-5 lg:py-10">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label="IngestOS home" className="flex items-center">
              <Image
                src="/ingustlogo.png"
                alt="IngestOS"
                width={220}
                height={72}
                priority
                className="h-11 w-auto object-contain md:h-12"
              />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Home</span>
            </Link>
          </div>

          <div className="mx-auto my-12 w-full max-w-sm">
            <p className="mb-3 font-mono text-xs text-signal">
              {isSignup ? "Create workspace account" : "Welcome back"}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
              {isSignup ? "Get started with IngestOS" : "Log in to IngestOS"}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
              {isSignup
                ? "Create your account to connect sources and inspect ingestion streams."
                : "Enter your credentials to access your pipelines and traces."}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
              {isSignup && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="h-11 w-full rounded-xl border border-hairline-strong bg-surface-elevated px-3.5 text-sm text-foreground placeholder:text-ink-subtle transition-colors focus:border-signal focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Work email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="h-11 w-full rounded-xl border border-hairline-strong bg-surface-elevated px-3.5 text-sm text-foreground placeholder:text-ink-subtle transition-colors focus:border-signal focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-11 w-full rounded-xl border border-hairline-strong bg-surface-elevated pr-11 pl-3.5 text-sm text-foreground placeholder:text-ink-subtle transition-colors focus:border-signal focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2.5 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-foreground"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-full bg-signal px-5 text-sm font-semibold text-signal-ink transition-opacity hover:opacity-90 active:translate-y-px disabled:opacity-60"
              >
                {submitting
                  ? isSignup
                    ? "Creating account…"
                    : "Logging in…"
                  : isSignup
                    ? "Create account"
                    : "Log in"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
              {isSignup ? "Already have an account?" : "New to IngestOS?"}{" "}
              <Link
                href={isSignup ? "/login" : "/signup"}
                className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-signal"
              >
                {isSignup ? "Log in" : "Get started"}
              </Link>
            </p>
          </div>

          <p className="text-xs text-ink-subtle">
            Unified data &amp; event ingestion operating system
          </p>
        </div>

        {/* Visual panel */}
        <div className="relative hidden p-6 lg:col-span-7 lg:flex">
          <div className="relative flex w-full flex-col justify-end overflow-hidden rounded-2xl border border-hairline-strong bg-surface-elevated">
            <Image
              src={
                isSignup
                  ? "/images/ingest-hero-light.jpg"
                  : "/images/ingest-trace-light.jpg"
              }
              alt={
                isSignup
                  ? "Three matte navy and cobalt blue blocks converging through a frosted glass manifold into one unified cobalt output block"
                  : "Three frosted crystal glass slabs aligned by a vertical cobalt blue light beam"
              }
              fill
              priority
              sizes="58vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-t from-background/95 via-background/35 to-transparent"
            />
            <div className="relative p-10">
              <p className="font-mono text-xs font-medium text-signal">
                {isSignup ? "Unified intake" : "Layered observability"}
              </p>
              <p className="mt-2 max-w-[44ch] text-xl font-medium leading-snug tracking-tight text-foreground">
                {isSignup
                  ? "Merge webhooks, events, and file batches into one validated, durable pipeline."
                  : "Inspect checkpointed step state, retry attempts, and trace outputs from one quiet workspace."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
