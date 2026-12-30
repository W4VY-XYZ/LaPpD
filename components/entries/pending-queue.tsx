"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Trash2,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatMinorCurrency, type CurrencyCode } from "@/lib/currency";
import { DisputeModal } from "@/components/entries/dispute-modal";
import type { EnrichedEntry } from "@/components/entries/types";

interface PendingQueueProps {
  entries: EnrichedEntry[];
  baseCurrency: CurrencyCode;
  currentUserId: Id<"users">;
  onInspectReceipt: (entry: EnrichedEntry) => void;
}

export function PendingQueue({
  entries,
  baseCurrency,
  currentUserId,
  onInspectReceipt,
}: PendingQueueProps) {
  const reviewEntry = useMutation(api.entries.reviewEntry);
  const deleteEntry = useMutation(api.entries.deleteEntry);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<EnrichedEntry | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  if (entries.length === 0) {
    return null;
  }

  const handleVerify = async (entryId: Id<"entries">) => {
    setError(null);
    setBusyId(entryId);
    try {
      await reviewEntry({ entryId, action: "verify" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDispute = async (reason: string) => {
    if (!disputeTarget) return;
    setError(null);
    setBusyId(disputeTarget._id);
    try {
      await reviewEntry({
        entryId: disputeTarget._id,
        action: "dispute",
        disputeReason: reason,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (entryId: Id<"entries">) => {
    setError(null);
    setBusyId(entryId);
    try {
      await deleteEntry({ entryId });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete entry.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.04] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F59E0B]/15 text-[#F59E0B]">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-medium text-foreground">
              Pending Verification
            </h2>
            <p className="text-xs text-muted-foreground">
              Entries do not count on the leaderboard until verified by a peer.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono tabular-nums text-xs font-medium text-[#F59E0B]">
          {entries.length}
        </span>
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
          {error}
        </p>
      )}

      <div className="space-y-3">
        {entries.map((entry) => {
          const isAuthor = entry.userId === currentUserId;
          const isBusy = busyId === entry._id;
          const progress = entry.reviewProgress;
          const totalReviewed =
            (progress?.approvedCount ?? 0) + (progress?.disputedCount ?? 0);
          const totalRequired = progress?.totalPeersRequired ?? 1;
          const myDecision = progress?.myDecision;

          return (
            <motion.div
              key={entry._id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {entry.title}
                  </span>
                  <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[10px] capitalize text-muted-foreground">
                    {entry.category}
                  </span>
                  {totalRequired > 1 && (
                    <span className="rounded-md bg-[#6366F1]/12 px-2 py-0.5 font-mono tabular-nums text-[10px] font-medium text-[#6366F1]">
                      {totalReviewed}/{totalRequired} peers reviewed
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {entry.authorName} ·{" "}
                  <span className="font-mono tabular-nums text-foreground font-medium">
                    {formatMinorCurrency(
                      entry.normalizedAmountMinor,
                      baseCurrency
                    )}
                  </span>
                  {entry.currency !== baseCurrency && (
                    <span className="ml-1.5 font-mono tabular-nums text-muted-foreground">
                      (
                      {formatMinorCurrency(
                        entry.originalAmountMinor,
                        entry.currency
                      )}
                      )
                    </span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectReceipt(entry)}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary hover:bg-accent px-3 text-xs font-medium text-foreground transition-colors"
                >
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>View Receipt</span>
                </button>

                {isAuthor ? (
                  <>
                    <span className="inline-flex h-8 items-center rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/10 px-2.5 text-[11px] font-medium text-[#F59E0B]">
                      Awaiting peer verification
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(entry._id)}
                      className="h-8 inline-flex items-center justify-center rounded-lg border border-border bg-background px-2.5 text-muted-foreground hover:border-[#F43F5E]/40 hover:text-[#F43F5E] transition-colors disabled:opacity-50"
                      aria-label="Delete pending entry"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </>
                ) : myDecision ? (
                  <span
                    className={`inline-flex h-8 items-center rounded-lg px-2.5 text-[11px] font-medium ${
                      myDecision === "verify"
                        ? "border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                        : "border border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#F43F5E]"
                    }`}
                  >
                    {myDecision === "verify"
                      ? "You approved · waiting on peers"
                      : "You called cap · waiting on peers"}
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDisputeTarget(entry)}
                      className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20 px-3 text-xs font-medium text-[#F43F5E] transition-colors disabled:opacity-50"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Call Cap</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleVerify(entry._id)}
                      className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] hover:bg-[#34D399] px-3 text-xs font-medium text-[#09090B] transition-colors disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>Verify</span>
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <DisputeModal
        open={Boolean(disputeTarget)}
        entryTitle={disputeTarget?.title ?? ""}
        submitting={Boolean(busyId)}
        onClose={() => setDisputeTarget(null)}
        onConfirm={handleDispute}
      />
    </section>
  );
}
