"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Lock,
  MessageSquare,
  ReceiptText,
  Scale,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import { LappdLogo } from "@/components/brand/lappd-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

function TelemetryPreviewCard() {
  const [verified, setVerified] = useState(false);

  const johnTotal = verified ? 6_050 : 4_850;
  const doeTotal = 5_320;
  const maxTotal = Math.max(johnTotal, doeTotal);
  const johnPct = Math.round((johnTotal / maxTotal) * 100);
  const doePct = Math.round((doeTotal / maxTotal) * 100);
  const gap = Math.abs(johnTotal - doeTotal);

  const fmt = (n: number) => `$${new Intl.NumberFormat("en-US").format(n)}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="relative rounded-3xl border border-border bg-card/95 p-6 sm:p-7 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.18)] dark:shadow-[0_30px_90px_-35px_rgba(0,0,0,0.9)]"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-border/80 pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            2027 Season · USD
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            &ldquo;No More Broke Excuses&rdquo; Arena
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 font-mono tabular-nums text-[11px] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          Live Smoke
        </span>
      </div>

      {/* Head-to-Head Standings */}
      <div className="mt-5 space-y-4">
        {/* Player 1 */}
        <div className="rounded-2xl border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#6366F1]/15 font-mono text-xs font-medium text-[#818CF8]">
                JD
              </span>
              <div>
                <p className="text-xs font-medium text-foreground">
                  John D. <span className="font-mono text-[10px] text-muted-foreground">@johndoe</span>
                </p>
                <p className="font-mono tabular-nums text-[11px] text-muted-foreground">
                  {verified ? "9 verified receipts" : "8 verified receipts"}
                </p>
              </div>
            </div>

            <div className="text-right">
              <motion.p
                key={johnTotal}
                initial={{ opacity: 0.4, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                className="font-mono tabular-nums text-base font-medium text-foreground"
              >
                {fmt(johnTotal)}
              </motion.p>
              <p
                className={`font-mono tabular-nums text-[11px] ${
                  verified ? "text-[#10B981]" : "text-[#F43F5E]"
                }`}
              >
                {verified ? `Up ${fmt(gap)} (talking spicy)` : `Down ${fmt(gap)} (sweating)`}
              </p>
            </div>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <motion.div
              animate={{ width: `${johnPct}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#6366F1]"
            />
          </div>
        </div>

        {/* Player 2 */}
        <div className="rounded-2xl border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#10B981]/15 font-mono text-xs font-medium text-[#10B981]">
                JD
              </span>
              <div>
                <p className="text-xs font-medium text-foreground">
                  Jane D. <span className="font-mono text-[10px] text-muted-foreground">@janedoe</span>
                </p>
                <p className="font-mono tabular-nums text-[11px] text-muted-foreground">
                  7 verified receipts
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="font-mono tabular-nums text-base font-medium text-foreground">
                {fmt(doeTotal)}
              </p>
              <p
                className={`inline-flex items-center gap-1 font-mono tabular-nums text-[11px] ${
                  verified ? "text-[#F43F5E]" : "text-[#10B981]"
                }`}
              >
                {!verified && <Crown className="h-3 w-3" />}
                {verified ? `Lapped by ${fmt(gap)}` : `Up ${fmt(gap)} (unbothered)`}
              </p>
            </div>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <motion.div
              animate={{ width: `${doePct}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#10B981]"
            />
          </div>
        </div>
      </div>

      {/* Subtle SVG Race Curve */}
      <div className="mt-5 rounded-2xl border border-border bg-background px-4 py-3.5">
        <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Who&apos;s actually outside vs. just tweeting</span>
          <span className="font-mono tabular-nums">Jan - Sep</span>
        </div>
        <svg
          viewBox="0 0 320 72"
          className="h-16 w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 4 64 C 65 56, 110 46, 165 36 C 220 26, 265 24, 316 20"
            fill="none"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <motion.path
            initial={false}
            animate={{
              d: verified
                ? "M 4 66 C 70 60, 125 50, 178 40 C 232 30, 272 14, 316 6"
                : "M 4 66 C 70 60, 125 52, 178 46 C 232 40, 272 34, 316 30",
            }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            fill="none"
            stroke="#6366F1"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Interactive Receipt Verification Strip */}
      <div className="mt-5 rounded-2xl border border-border bg-muted/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                  verified
                    ? "bg-[#10B981]/15 text-[#10B981]"
                    : "bg-[#F59E0B]/15 text-[#F59E0B]"
                }`}
              >
                {verified ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Clock className="h-3 w-3" />
                )}
                {verified ? "Verified (Receipt Nuked)" : "Needs Peer Audit"}
              </span>
              <span className="truncate text-xs font-medium text-foreground">
                3am Emergency Client Fix
              </span>
            </div>
            <p className="mt-1 font-mono tabular-nums text-xs text-muted-foreground">
              @johndoe · +$1,200 (€1,104 converted to USD)
            </p>
          </div>

          <button
            type="button"
            onClick={() => setVerified((v) => !v)}
            className={`h-8 shrink-0 rounded-lg px-3 text-xs font-medium transition-colors ${
              verified
                ? "border border-border bg-background text-muted-foreground hover:text-foreground"
                : "bg-[#10B981] hover:bg-[#34D399] text-[#09090B]"
            }`}
          >
            {verified ? "Undo That" : "Stamp It Legit"}
          </button>
        </div>

        <AnimatePresence>
          {verified && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2.5 border-t border-border/80 pt-2.5 text-[11px] font-medium text-[#818CF8]"
            >
              Alert sent to @janedoe: &ldquo;@johndoe just lapped you by $730,
              lock tf in.&rdquo;
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

const STEPS = [
  {
    number: "01",
    title: "Spin Up an Arena",
    description:
      "Set a season, pick from 50+ global currencies, lock in the FX rate, and drag your friends in via code, link, @username, or email. No corporate onboarding deck required.",
    icon: Users,
  },
  {
    number: "02",
    title: "Drop the Receipt",
    description:
      "Landed a freelance gig, SaaS payout, or weekend hustle? Upload the encrypted bank alert or invoice. Once everyone votes, the image self-destructs off our servers.",
    icon: ReceiptText,
  },
  {
    number: "03",
    title: "Verify or Call Cap",
    description:
      "Nobody approves their own money here. Your squad checks the proof — stamp it legit to move the race chart, or hit Call Cap if that screenshot looks suspiciously Photoshopped.",
    icon: ShieldCheck,
  },
] as const;

export function LandingPage() {
  const { isLoaded, isSignedIn } = useAuth();

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-background">
      {/* Calm organic ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-48 left-1/2 -translate-x-1/2 h-[520px] w-[880px] rounded-full bg-[#6366F1]/[0.065] blur-3xl" />
        <div className="absolute top-1/2 -right-32 h-[380px] w-[480px] rounded-full bg-[#10B981]/[0.035] blur-3xl" />
      </div>

      {/* Navigation */}
      <header
        style={{ paddingTop: "env(safe-area-inset-top)" }}
        className="relative z-10 mx-auto flex min-h-20 w-full max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link href="/" className="inline-flex items-center">
          <LappdLogo size={32} />
        </Link>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          {!isLoaded ? (
            <div className="h-9 w-24 rounded-xl bg-card animate-pulse" />
          ) : isSignedIn ? (
            <Link
              href="/dashboard"
              className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
            >
              <span>Enter Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="h-9 inline-flex items-center rounded-xl px-3.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
              >
                <span>Start a Room</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10 flex-1">
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 lg:pt-20 lg:pb-28">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                <Flame className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>
                  Because &ldquo;trust me bro, I&apos;m locked in&rdquo; is not
                  a bank statement
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight leading-[1.06] text-foreground">
                Talk less.{" "}
                <span className="text-muted-foreground">
                  Show the receipt.
                </span>{" "}
                Lap your friends.
              </h1>

              <p className="max-w-lg text-base text-muted-foreground leading-relaxed">
                Your group chat is full of self-proclaimed &ldquo;silent
                millionaires&rdquo; who still split a $12 Uber. Put every
                side-hustle payout on a live scoreboard, let the squad verify or
                call cap, and get roasted in real time whenever someone passes
                you. Zero pooled money. Maximum ego damage.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isSignedIn ? (
                  <Link
                    href="/dashboard"
                    className="h-11 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-5 text-sm font-medium text-white transition-colors"
                  >
                    <span>Back to Your Arenas</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/sign-up"
                      className="h-11 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-5 text-sm font-medium text-white transition-colors"
                    >
                      <span>Start Talking Smoke</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/sign-in"
                      className="h-11 inline-flex items-center gap-2 rounded-xl border border-border bg-card hover:bg-secondary px-5 text-sm font-medium text-foreground transition-colors"
                    >
                      <span>Already Inside? Sign In</span>
                    </Link>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#10B981]" />
                  Encrypted, self-destructing receipts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-[#6366F1]" />
                  50+ currencies (no FX excuses)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-[#F59E0B]" />
                  Unfiltered overtake alerts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-[#818CF8]" />
                  Disappearing locker-room chat
                </span>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <TelemetryPreviewCard />
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="border-t border-border/80 bg-muted/50">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="mb-12 max-w-xl">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#6366F1]">
                The Playbook
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Three steps from credit alert to humbling the group chat.
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.number}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{
                      duration: 0.45,
                      delay: index * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="rounded-2xl border border-border bg-card p-6"
                  >
                    <div className="flex items-center justify-between mb-6">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-foreground">
                        <Icon className="h-4 w-4 text-[#6366F1]" />
                      </span>
                      <span className="font-mono tabular-nums text-xs text-muted-foreground">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold tracking-tight text-foreground">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
            <LappdLogo size={24} wordmarkClassName="text-xs tracking-[0.14em]" />
            <span className="hidden sm:inline text-border">|</span>
            <p>
              Friendly financial peer pressure across 50+ currencies. Zero
              pooled money. Zero fake hustle.
            </p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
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
        </div>
      </footer>
    </div>
  );
}
