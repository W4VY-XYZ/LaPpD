"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Check } from "lucide-react";
import { LappdLogo } from "@/components/brand/lappd-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  topRightPrompt: ReactNode;
}

const HIGHLIGHTS = [
  {
    title: "Private room-only receipts",
    description:
      "Every proof image stays gated behind authenticated room checks. No public links.",
  },
  {
    title: "50+ currencies & FX snapshotting",
    description:
      "Pick any global currency with integer-safe totals so history never rewrites itself.",
  },
  {
    title: "Peer-only verification",
    description:
      "Zero self-approvals. Members verify each other's payouts or call cap with a reason.",
  },
  {
    title: "Live standings & overtake alerts",
    description:
      "Real-time cumulative race charts with instant email alerts when #1 changes hands.",
  },
] as const;

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  topRightPrompt,
}: AuthShellProps) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background text-foreground">
      {/* Left Brand / Value Panel (Desktop) */}
      <aside className="relative hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-border bg-muted/40 p-10 xl:p-12 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-[#6366F1]/[0.10] blur-3xl" />
          <div className="absolute -bottom-32 -right-20 h-[360px] w-[360px] rounded-full bg-[#10B981]/[0.08] blur-3xl" />
        </div>

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center">
            <LappdLogo size={32} />
          </Link>

          <div className="mt-14 space-y-4">
            <h2 className="text-3xl xl:text-4xl font-medium tracking-tight leading-[1.12] text-foreground">
              Track the bag.{" "}
              <span className="text-muted-foreground">
                Verify the receipts.
              </span>
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Private side-hustle arenas for small squads. Calm telemetry,
              real-time rankings, and zero pooled money.
            </p>
          </div>

          <div className="mt-12">
            <p className="mb-5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#6366F1]">
              What is included
            </p>
            <ul className="space-y-5">
              {HIGHLIGHTS.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6366F1]/15 text-[#6366F1]">
                    <Check className="h-3 w-3 stroke-[2.5]" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-5 pt-8 text-xs text-muted-foreground">
          <Link
            href="/privacy"
            className="hover:text-foreground transition-colors"
          >
            Privacy Policy
          </Link>
          <Link
            href="/TOS"
            className="hover:text-foreground transition-colors"
          >
            Terms of Service
          </Link>
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <div className="lg:col-span-7 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="flex h-16 items-center justify-between px-5 sm:px-8 border-b border-border/60 lg:border-b-0">
          <div className="flex items-center gap-4">
            <Link href="/" className="lg:hidden inline-flex items-center">
              <LappdLogo size={26} />
            </Link>
            <Link
              href="/"
              className="hidden lg:inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to LaPpD</span>
            </Link>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="hidden sm:block text-muted-foreground">
              {topRightPrompt}
            </div>
            <ThemeToggle />
          </div>
        </header>

        {/* Centered Form */}
        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[440px]"
          >
            <div className="mb-7 space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
                {title}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {subtitle}
              </p>
            </div>

            {children}

            <div className="mt-6 text-center text-sm text-muted-foreground sm:hidden">
              {footer}
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
