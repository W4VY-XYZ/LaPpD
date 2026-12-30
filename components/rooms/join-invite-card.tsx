"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Coins,
  Loader2,
  ShieldAlert,
  Users,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { LappdLogo } from "@/components/brand/lappd-logo";
import { formatSeasonWindow } from "@/lib/currency";

interface JoinInviteCardProps {
  inviteCode: string;
}

export function JoinInviteCard({ inviteCode }: JoinInviteCardProps) {
  const router = useRouter();
  const normalizedCode = inviteCode.trim().toUpperCase();
  const preview = useQuery(api.rooms.getRoomPreviewByCode, {
    inviteCode: normalizedCode,
  });
  const joinRoom = useMutation(api.rooms.joinRoom);

  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectParam = encodeURIComponent(`/join/${normalizedCode}`);

  const handleJoin = async () => {
    setError(null);
    setJoining(true);
    try {
      const roomId = await joinRoom({ inviteCode: normalizedCode });
      router.push(`/room/${roomId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not enter this arena."
      );
      setJoining(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-[#6366F1]/[0.06] blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Lappd</span>
          </Link>
          <LappdLogo size={26} wordmarkClassName="text-xs tracking-[0.2em] text-muted-foreground" />
        </div>

        <div className="rounded-2xl border border-border bg-card p-7 sm:p-8 shadow-[0_20px_60px_-25px_rgba(0,0,0,0.75)]">
          {preview === undefined ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
              <p className="text-xs">Loading arena invite...</p>
            </div>
          ) : preview === null ? (
            <div className="text-center py-6 space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-[#F43F5E]">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <h1 className="text-lg font-medium tracking-tight text-foreground">
                Invite not found
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                No arena matches code{" "}
                <span className="font-mono text-foreground">
                  {normalizedCode}
                </span>
                . Double-check the link with your friend.
              </p>
              <div className="pt-2">
                <Link
                  href="/dashboard"
                  className="inline-flex h-10 items-center rounded-xl border border-border bg-secondary hover:bg-accent px-4 text-xs font-medium text-foreground transition-colors"
                >
                  Go to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6366F1]">
                  Arena Invitation
                </p>
                <h1 className="mt-2 text-2xl font-medium tracking-tight text-foreground">
                  {preview.name}
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  Log verified side-hustle receipts and compete head-to-head.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-background p-4">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Season</span>
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-xs font-medium text-foreground">
                    {formatSeasonWindow(preview.startsAt, preview.endsAt)}
                  </p>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    <span>Squad</span>
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-xs font-medium text-foreground">
                    {preview.memberCount} / {preview.maxMembers} players
                  </p>
                </div>

                <div className="col-span-2 border-t border-border/80 pt-3">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Coins className="h-3.5 w-3.5" />
                    <span>Leaderboard Currency & FX</span>
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-xs font-medium text-foreground">
                    {preview.baseCurrency}
                    {preview.baseCurrency !== "USD" && (
                      <>
                        {" "}
                        · 1 USD ={" "}
                        {new Intl.NumberFormat("en-US").format(
                          preview.usdToNgnRate
                        )}{" "}
                        {preview.baseCurrency}
                      </>
                    )}
                  </p>
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                  {error}
                </p>
              )}

              <AuthLoading>
                <div className="flex h-11 items-center justify-center rounded-xl border border-border bg-secondary">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </AuthLoading>

              <Authenticated>
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] text-sm font-medium text-white transition-colors disabled:opacity-50"
                >
                  {joining ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>Enter Arena</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </Authenticated>

              <Unauthenticated>
                <div className="space-y-2.5">
                  <Link
                    href={`/sign-in?redirect_url=${redirectParam}`}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] text-sm font-medium text-white transition-colors"
                  >
                    <span>Sign in to Enter Arena</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={`/sign-up?redirect_url=${redirectParam}`}
                    className="w-full h-10 inline-flex items-center justify-center rounded-xl border border-border bg-secondary hover:bg-accent text-xs font-medium text-foreground transition-colors"
                  >
                    Create a new account
                  </Link>
                </div>
              </Unauthenticated>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
