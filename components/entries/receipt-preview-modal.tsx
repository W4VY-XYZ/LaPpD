"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  formatMinorCurrency,
  getConvexSiteUrl,
  type CurrencyCode,
} from "@/lib/currency";
import { decryptReceiptBlob } from "@/lib/crypto";
import { DisputeModal } from "@/components/entries/dispute-modal";
import type { EnrichedEntry } from "@/components/entries/types";

interface ReceiptPreviewModalProps {
  entry: EnrichedEntry | null;
  baseCurrency: CurrencyCode;
  currentUserId: Id<"users">;
  receiptKey?: string;
  onClose: () => void;
}

export function ReceiptPreviewModal({
  entry,
  baseCurrency,
  currentUserId,
  receiptKey,
  onClose,
}: ReceiptPreviewModalProps) {
  const { getToken } = useAuth();
  const reviewEntry = useMutation(api.entries.reviewEntry);
  const deleteEntry = useMutation(api.entries.deleteEntry);

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);

  useEffect(() => {
    if (!entry || entry.receiptPurged) {
      setBlobUrl(null);
      setImageError(null);
      setZoomed(false);
      setActionError(null);
      setLoadingImage(false);
      return;
    }

    let revoked = false;
    let objectUrl: string | null = null;

    async function fetchPrivateReceipt() {
      setLoadingImage(true);
      setImageError(null);
      setBlobUrl(null);

      try {
        const token =
          (await getToken({ template: "convex" }).catch(() => null)) ??
          (await getToken());
        if (!token) {
          throw new Error("Authentication token unavailable.");
        }

        const siteUrl = getConvexSiteUrl();
        const response = await fetch(
          `${siteUrl}/receipt?entryId=${encodeURIComponent(entry!._id)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          if (response.status === 403) {
            throw new Error("You do not have permission to view this receipt.");
          }
          throw new Error(`Could not load receipt (${response.status}).`);
        }

        const encryptedBlob = await response.blob();
        const decryptedBlob = await decryptReceiptBlob(
          encryptedBlob,
          receiptKey
        );
        if (revoked) return;

        objectUrl = URL.createObjectURL(decryptedBlob);
        setBlobUrl(objectUrl);
      } catch (err) {
        if (!revoked) {
          setImageError(
            err instanceof Error ? err.message : "Failed to load receipt image."
          );
        }
      } finally {
        if (!revoked) {
          setLoadingImage(false);
        }
      }
    }

    void fetchPrivateReceipt();

    return () => {
      revoked = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [entry, getToken, receiptKey]);

  const isAuthor = entry ? entry.userId === currentUserId : false;
  const myDecision = entry?.reviewProgress?.myDecision;
  const canPeerReview = Boolean(
    entry && !isAuthor && entry.status === "pending" && !myDecision
  );
  const canDelete = Boolean(
    entry &&
      isAuthor &&
      (entry.status === "pending" || entry.status === "disputed")
  );

  const handleVerify = async () => {
    if (!entry) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await reviewEntry({ entryId: entry._id, action: "verify" });
      onClose();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not verify entry."
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleDispute = async (reason: string) => {
    if (!entry) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await reviewEntry({
        entryId: entry._id,
        action: "dispute",
        disputeReason: reason,
      });
      onClose();
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!entry) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await deleteEntry({ entryId: entry._id });
      onClose();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete entry."
      );
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {entry && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                        entry.status === "verified"
                          ? "bg-[#10B981]/15 text-[#10B981]"
                          : entry.status === "disputed"
                            ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                            : "bg-[#F59E0B]/15 text-[#F59E0B]"
                      }`}
                    >
                      {entry.status === "disputed" ? "Cap Called" : entry.status}
                    </span>
                    <span className="text-xs text-muted-foreground capitalize">
                      {entry.category}
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate text-base font-medium text-foreground">
                    {entry.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Logged by {entry.authorName} ·{" "}
                    <span className="font-mono tabular-nums">
                      {new Intl.DateTimeFormat("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }).format(new Date(entry.earnedAt))}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {blobUrl && (
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                      aria-label={zoomed ? "Fit to frame" : "Zoom in"}
                    >
                      {zoomed ? (
                        <ZoomOut className="h-4 w-4" />
                      ) : (
                        <ZoomIn className="h-4 w-4" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                    aria-label="Close modal"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Amount Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background px-6 py-3">
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Normalized ({baseCurrency})
                  </p>
                  <p className="font-mono tabular-nums text-lg font-medium text-foreground">
                    {formatMinorCurrency(
                      entry.normalizedAmountMinor,
                      baseCurrency
                    )}
                  </p>
                </div>

                {entry.currency !== baseCurrency && (
                  <div className="text-right">
                    <p className="text-[11px] text-muted-foreground">
                      Original ({entry.currency}) · FX{" "}
                      <span className="font-mono tabular-nums">
                        {entry.fxRateUsed}
                      </span>
                    </p>
                    <p className="font-mono tabular-nums text-sm text-muted-foreground">
                      {formatMinorCurrency(
                        entry.originalAmountMinor,
                        entry.currency
                      )}
                    </p>
                  </div>
                )}
              </div>

              {/* Dispute Banner if Disputed */}
              {entry.status === "disputed" && entry.disputeReason && (
                <div className="flex items-start gap-2.5 border-b border-[#F43F5E]/25 bg-[#F43F5E]/10 px-6 py-3 text-xs text-[#F43F5E]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">
                      Cap called by {entry.reviewerName ?? "a peer"}
                    </p>
                    <p className="mt-0.5 text-[#FDA4AF]">
                      {entry.disputeReason}
                    </p>
                  </div>
                </div>
              )}

              {/* Private Receipt Viewport */}
              <div className="flex-1 overflow-auto bg-background p-4 sm:p-6 flex items-center justify-center min-h-[260px]">
                {entry.receiptPurged ? (
                  <div className="flex flex-col items-center gap-3 text-center max-w-sm py-8">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        Receipt permanently deleted
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        To protect your privacy and keep server storage minimal,
                        this encrypted receipt image was permanently wiped the
                        moment peer review completed.
                      </p>
                    </div>
                  </div>
                ) : loadingImage ? (
                  <div className="flex flex-col items-center gap-2.5 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
                    <p className="text-xs inline-flex items-center gap-1.5">
                      <Lock className="h-3 w-3 text-[#6366F1]" />
                      <span>Decrypting private receipt...</span>
                    </p>
                  </div>
                ) : imageError ? (
                  <div className="flex flex-col items-center gap-2 text-center max-w-xs">
                    <ShieldAlert className="h-6 w-6 text-[#F43F5E]" />
                    <p className="text-xs text-[#F43F5E]">{imageError}</p>
                  </div>
                ) : blobUrl ? (
                  <img
                    src={blobUrl}
                    alt={`Receipt for ${entry.title}`}
                    className={`rounded-xl border border-border transition-all duration-200 ${
                      zoomed
                        ? "max-w-none w-auto cursor-zoom-out"
                        : "max-h-[48vh] w-auto object-contain cursor-zoom-in"
                    }`}
                    onClick={() => setZoomed((z) => !z)}
                  />
                ) : null}
              </div>

              {actionError && (
                <div className="border-t border-[#F43F5E]/25 bg-[#F43F5E]/10 px-6 py-2.5 text-xs text-[#F43F5E]">
                  {actionError}
                </div>
              )}

              {/* Footer Actions */}
              {(canPeerReview || canDelete) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-6 py-4">
                  {canPeerReview ? (
                    <>
                      <p className="text-xs text-muted-foreground">
                        Inspect the receipt before approving or disputing.
                      </p>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => setDisputeOpen(true)}
                          className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20 px-3.5 text-xs font-medium text-[#F43F5E] transition-colors disabled:opacity-50"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>Call Cap</span>
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={handleVerify}
                          className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] hover:bg-[#34D399] px-4 text-xs font-medium text-[#09090B] transition-colors disabled:opacity-50"
                        >
                          {actionBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          <span>Verify</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-muted-foreground">
                        {entry.status === "pending"
                          ? "Awaiting peer verification."
                          : "Disputed entries can be removed and re-submitted."}
                      </p>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={handleDelete}
                        className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary hover:border-[#F43F5E]/40 hover:text-[#F43F5E] px-3.5 text-xs font-medium text-muted-foreground transition-colors disabled:opacity-50"
                      >
                        {actionBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        <span>Delete Entry</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <DisputeModal
        open={disputeOpen}
        entryTitle={entry?.title ?? ""}
        submitting={actionBusy}
        onClose={() => setDisputeOpen(false)}
        onConfirm={handleDispute}
      />
    </>
  );
}
