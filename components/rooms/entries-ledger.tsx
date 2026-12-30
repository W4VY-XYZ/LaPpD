"use client";

import { useMemo, useState } from "react";
import { Eye, ReceiptText } from "lucide-react";
import { formatMinorCurrency, type CurrencyCode } from "@/lib/currency";
import type { EnrichedEntry, EntryStatus } from "@/components/entries/types";
import type { DashboardMember } from "@/components/rooms/arena-scoreboard";

interface EntriesLedgerProps {
  entries: EnrichedEntry[];
  members: DashboardMember[];
  baseCurrency: CurrencyCode;
  onSelectEntry: (entry: EnrichedEntry) => void;
}

type StatusFilter = "all" | EntryStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "verified", label: "Verified" },
  { value: "pending", label: "Pending" },
  { value: "disputed", label: "Disputed" },
];

export function EntriesLedger({
  entries,
  members,
  baseCurrency,
  onSelectEntry,
}: EntriesLedgerProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [playerFilter, setPlayerFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (statusFilter !== "all" && entry.status !== statusFilter) return false;
      if (playerFilter !== "all" && entry.userId !== playerFilter) return false;
      return true;
    });
  }, [entries, statusFilter, playerFilter]);

  return (
    <section className="rounded-2xl border border-border bg-[#111114] overflow-hidden flex flex-col">
      <div className="border-b border-border p-4 sm:px-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-medium text-foreground">
              Entries Ledger
            </h2>
          </div>

          <select
            value={playerFilter}
            onChange={(e) => setPlayerFilter(e.target.value)}
            aria-label="Filter by player"
            className="h-8 rounded-lg border border-border bg-[#09090B] px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all">All players</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`h-7 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                statusFilter === tab.value
                  ? "bg-[#6366F1] text-white"
                  : "bg-[#18181C] text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No matching entries
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {entries.length === 0
              ? "Log your first side-hustle payment to populate the ledger."
              : "Try clearing the status or player filter."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border/80 max-h-[460px] overflow-y-auto">
          {filtered.map((entry) => (
            <button
              key={entry._id}
              type="button"
              onClick={() => onSelectEntry(entry)}
              className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[#18181C]/70 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-foreground">
                    {entry.title}
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                      entry.status === "verified"
                        ? "bg-[#10B981]/15 text-[#10B981]"
                        : entry.status === "disputed"
                          ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                          : "bg-[#F59E0B]/15 text-[#F59E0B]"
                    }`}
                  >
                    {entry.status === "disputed" ? "Cap Called" : entry.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {entry.authorName} ·{" "}
                  <span className="capitalize">{entry.category}</span> ·{" "}
                  <span className="font-mono tabular-nums">
                    {new Intl.DateTimeFormat("en-US", {
                      month: "short",
                      day: "numeric",
                    }).format(new Date(entry.earnedAt))}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <p className="font-mono tabular-nums text-sm font-medium text-foreground">
                    {formatMinorCurrency(
                      entry.normalizedAmountMinor,
                      baseCurrency
                    )}
                  </p>
                  {entry.currency !== baseCurrency && (
                    <p className="font-mono tabular-nums text-[11px] text-muted-foreground">
                      {formatMinorCurrency(
                        entry.originalAmountMinor,
                        entry.currency
                      )}
                    </p>
                  )}
                </div>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
