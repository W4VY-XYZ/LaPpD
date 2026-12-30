"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { LappdLogo } from "@/components/brand/lappd-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      {/* Subtle editorial organic backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-[#6366F1]/[0.06] blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-[300px] w-[420px] rounded-full bg-[#10B981]/[0.035] blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[420px]"
      >
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to LaPpD</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <LappdLogo size={26} wordmarkClassName="text-xs tracking-[0.14em] text-muted-foreground" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card/90 backdrop-blur-sm p-7 sm:p-8 shadow-[0_20px_60px_-25px_rgba(0,0,0,0.75)]">
          <div className="mb-6 space-y-1.5">
            <h1 className="text-2xl font-medium tracking-tight text-foreground">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {subtitle}
            </p>
          </div>

          {children}
        </div>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          {footer}
        </div>
      </motion.div>
    </div>
  );
}
