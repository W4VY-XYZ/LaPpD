"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useQuery,
} from "convex/react";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Eye,
  Loader2,
  Plus,
  ReceiptText,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppHeader } from "@/components/layout/app-header";
import { LogEarningsModal } from "@/components/entries/log-earnings-modal";
import { PendingQueue } from "@/components/entries/pending-queue";
import { ReceiptPreviewModal } from "@/components/entries/receipt-preview-modal";
import type { EnrichedEntry } from "@/components/entries/types";
import { formatMinorCurrency, formatSeasonWindow } from "@/lib/currency";

function RoomEntriesContent({ roomId }: { roomId: Id<"rooms"> }) {
  const data = useQuery(api.entries.listRoomEntries, { roomId });
  const [logOpen, setLogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<EnrichedEntry | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  if (data === undefined) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
      </div>
    );
  }

  const { room, entries, currentUserId } = data;
  const pendingEntries = entries.filter((e) => e.status === "pending");

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}/join/${room.inviteCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Arenas</span>
          </Link>
          <h1 className="mt-2 text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
            {room.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-[#111114] px-2.5 py-1 font-mono tabular-nums">
              <Calendar className="h-3.5 w-3.5" />
              {formatSeasonWindow(room.startsAt, room.endsAt)}
            </span>
            <span className="inline-flex items-center rounded-lg border border-border bg-[#111114] px-2.5 py-1 font-mono tabular-nums">
              1 USD ={" "}
              {new Intl.NumberFormat("en-NG").format(room.usdToNgnRate)} NGN
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="h-10 inline-flex items-center gap-2 rounded-xl border border-border bg-[#111114] hover:bg-[#18181C] px-3.5 text-xs font-medium text-foreground transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" />
                <span className="text-[#10B981]">Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Copy Invite Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Log Earnings</span>
          </button>
        </div>
      </div>

      {/* Pending Verification Queue */}
      <PendingQueue
        entries={pendingEntries}
        baseCurrency={room.baseCurrency}
        currentUserId={currentUserId}
        onInspectReceipt={(entry) => setSelectedEntry(entry)}
      />

      {/* Entries List */}
      <section className="rounded-2xl border border-border bg-[#111114] overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-medium text-foreground">
              Entries Ledger
            </h2>
          </div>
          <span className="font-mono tabular-nums text-xs text-muted-foreground">
            {entries.length} total
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No earnings logged yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Upload your first side-hustle credit alert or invoice to get the
              season moving.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/80">
            {entries.map((entry) => (
              <button
                key={entry._id}
                type="button"
                onClick={() => setSelectedEntry(entry)}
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
                        room.baseCurrency
                      )}
                    </p>
                    {entry.currency !== room.baseCurrency && (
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

      <LogEarningsModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        roomId={room._id}
        baseCurrency={room.baseCurrency}
        usdToNgnRate={room.usdToNgnRate}
      />

      <ReceiptPreviewModal
        entry={selectedEntry}
        baseCurrency={room.baseCurrency}
        currentUserId={currentUserId}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  );
}

export function RoomEntriesShell({ roomId }: { roomId: string }) {
  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <AuthLoading>
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
          </div>
        </AuthLoading>

        <Authenticated>
          <RoomEntriesContent roomId={roomId as Id<"rooms">} />
        </Authenticated>

        <Unauthenticated>
          <div className="rounded-2xl border border-border bg-[#111114] p-10 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in to access this arena.
            </p>
            <Link
              href="/sign-in"
              className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
            >
              Sign in
            </Link>
          </div>
        </Unauthenticated>
      </main>
    </div>
  );
}
