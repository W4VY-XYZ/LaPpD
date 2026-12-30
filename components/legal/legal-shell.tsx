"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LappdLogo } from "@/components/brand/lappd-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface TocItem {
  id: string;
  label: string;
}

interface LegalShellProps {
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  toc: TocItem[];
  otherLink: { href: string; label: string };
  children: ReactNode;
}

export function LegalShell({
  badge,
  title,
  subtitle,
  lastUpdated,
  toc,
  otherLink,
  children,
}: LegalShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            <LappdLogo size={28} />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href={otherLink.href}
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {otherLink.label}
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to LaPpD</span>
          </Link>

          <p className="mt-6 font-mono text-xs uppercase tracking-[0.18em] text-[#6366F1]">
            {badge}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
            {subtitle}
          </p>
          <p className="mt-4 font-mono tabular-nums text-xs text-muted-foreground">
            Effective Date &amp; Last Updated: {lastUpdated} · Applies to{" "}
            <span className="text-foreground">https://lappd.w4vy.xyz</span>
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Desktop sticky table of contents */}
          <aside className="hidden lg:block lg:col-span-3">
            <nav
              aria-label="Table of contents"
              className="sticky top-24 space-y-1 border-l border-border pl-4"
            >
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                On this page
              </p>
              {toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="block py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </aside>

          {/* Content */}
          <article className="lg:col-span-9 space-y-10 text-sm leading-relaxed text-muted-foreground">
            {children}
          </article>
        </div>
      </main>

      <footer className="border-t border-border/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <LappdLogo size={22} wordmarkClassName="text-xs tracking-[0.14em]" />
          <div className="flex items-center gap-5">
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
            <a
              href="mailto:notifications@lappd.w4vy.xyz"
              className="hover:text-foreground transition-colors"
            >
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
