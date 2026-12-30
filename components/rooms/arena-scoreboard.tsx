"use client";

import { motion } from "motion/react";
import { Clock, Crown, TrendingDown, TrendingUp } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";
import { formatMinorCurrency, type CurrencyCode } from "@/lib/currency";

export const PLAYER_COLORS = [
  "#6366F1",
  "#10B981",
  "#F59E0B",
  "#A78BFA",
  "#F43F5E",
] as const;

export interface DashboardMember {
  userId: Id<"users">;
  name: string;
  avatarUrl?: string;
  role: "owner" | "member";
  joinedAt: number;
  verifiedTotalMinor: number;
  pendingTotalMinor: number;
  verifiedCount: number;
  rank: number;
  leadGapMinor: number;
  lapMultiplier: number | null;
}

interface ArenaScoreboardProps {
  members: DashboardMember[];
  baseCurrency: CurrencyCode;
  currentUserId: Id<"users">;
}

export function ArenaScoreboard({
  members,
  baseCurrency,
  currentUserId,
}: ArenaScoreboardProps) {
  const topTotal = Math.max(
    ...members.map((m) => m.verifiedTotalMinor),
    0
  );
  const totalPool = members.reduce(
    (sum, m) => sum + m.verifiedTotalMinor,
    0
  );

  return (
    <section className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member, index) => {
          const color = PLAYER_COLORS[index % PLAYER_COLORS.length];
          const isMe = member.userId === currentUserId;
          const isLeading =
            member.rank === 1 && member.verifiedTotalMinor > 0;
          const barPct =
            topTotal > 0
              ? Math.max(
                  4,
                  Math.round((member.verifiedTotalMinor / topTotal) * 100)
                )
              : 0;
          const initials = member.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <motion.div
              key={member.userId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.35,
                delay: index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`relative rounded-2xl border p-5 transition-colors ${
                isLeading
                  ? "border-[#10B981]/35 bg-[#111114]"
                  : "border-border bg-[#111114]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.name}
                        className="h-10 w-10 rounded-full object-cover border border-border"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-[#18181C] font-mono text-xs font-medium text-foreground">
                        {initials}
                      </span>
                    )}
                    <span
                      className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#111114]"
                      style={{ backgroundColor: color }}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {member.name}
                      </p>
                      {isMe && (
                        <span className="rounded bg-[#18181C] px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          You
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono tabular-nums text-[11px] text-muted-foreground">
                      {member.verifiedCount}{" "}
                      {member.verifiedCount === 1 ? "receipt" : "receipts"}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono tabular-nums text-xs font-medium shrink-0 ${
                    isLeading
                      ? "bg-[#10B981]/15 text-[#10B981]"
                      : "bg-[#18181C] text-muted-foreground"
                  }`}
                >
                  {isLeading && <Crown className="h-3 w-3" />}
                  #{member.rank}
                </span>
              </div>

              <div className="mt-5">
                <p className="font-mono tabular-nums text-2xl sm:text-[26px] font-medium tracking-tight text-foreground">
                  {formatMinorCurrency(member.verifiedTotalMinor, baseCurrency)}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  {isLeading && member.leadGapMinor > 0 ? (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#10B981]">
                      <TrendingUp className="h-3.5 w-3.5" />+
                      {formatMinorCurrency(member.leadGapMinor, baseCurrency)}{" "}
                      lead
                      {member.lapMultiplier && member.lapMultiplier >= 2 && (
                        <span className="ml-1 rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[10px]">
                          {member.lapMultiplier}x lap
                        </span>
                      )}
                    </span>
                  ) : member.leadGapMinor < 0 ? (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#F43F5E]">
                      <TrendingDown className="h-3.5 w-3.5" />
                      Trailing by{" "}
                      {formatMinorCurrency(
                        Math.abs(member.leadGapMinor),
                        baseCurrency
                      )}
                      {member.lapMultiplier && member.lapMultiplier >= 2 && (
                        <span className="ml-1 rounded bg-[#F43F5E]/15 px-1.5 py-0.5 text-[10px]">
                          {member.lapMultiplier}x lapped
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {topTotal === 0 ? "Season starting" : "Tied for #1"}
                    </span>
                  )}

                  {member.pendingTotalMinor > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#F59E0B]">
                      <Clock className="h-3 w-3" />
                      {formatMinorCurrency(
                        member.pendingTotalMinor,
                        baseCurrency
                      )}{" "}
                      pending
                    </span>
                  )}
                </div>
              </div>

              {/* Relative bar */}
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#18181C]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${barPct}%` }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: color }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Head-to-Head Proportional Split Bar */}
      {members.length > 1 && totalPool > 0 && (
        <div className="rounded-2xl border border-border bg-[#111114] p-4">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Arena share (verified earnings)
            </span>
            <span className="font-mono tabular-nums text-foreground">
              {formatMinorCurrency(totalPool, baseCurrency)} combined
            </span>
          </div>

          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#09090B]">
            {members.map((member, index) => {
              const pct = (member.verifiedTotalMinor / totalPool) * 100;
              if (pct <= 0) return null;
              return (
                <motion.div
                  key={member.userId}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  style={{
                    backgroundColor:
                      PLAYER_COLORS[index % PLAYER_COLORS.length],
                  }}
                  title={`${member.name}: ${pct.toFixed(1)}%`}
                />
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
