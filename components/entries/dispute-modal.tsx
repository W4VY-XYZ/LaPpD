"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Loader2, X } from "lucide-react";

interface DisputeModalProps {
  open: boolean;
  entryTitle: string;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export function DisputeModal({
  open,
  entryTitle,
  submitting,
  onClose,
  onConfirm,
}: DisputeModalProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setError("Explain why you are calling cap (at least 3 characters).");
      return;
    }
    setError(null);
    try {
      await onConfirm(trimmed);
      setReason("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit dispute."
      );
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#F43F5E]/30 bg-[#111114] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F43F5E]/15 text-[#F43F5E]">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-medium text-foreground">
                    Call Cap
                  </h3>
                  <p className="text-xs text-muted-foreground truncate max-w-[260px]">
                    {entryTitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-[#18181C] hover:text-foreground transition-colors"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="dispute-reason"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Reason for disputing
                </label>
                <textarea
                  id="dispute-reason"
                  rows={3}
                  required
                  minLength={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Amount on receipt does not match logged total, or this looks like regular salary..."
                  className="w-full rounded-xl border border-border bg-[#09090B] p-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-[#F43F5E]/40 focus:border-[#F43F5E] transition-all resize-none"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-xl border border-border px-3.5 text-xs font-medium text-muted-foreground hover:bg-[#18181C] hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#F43F5E] hover:bg-[#FB7185] px-4 text-xs font-medium text-white transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <span>Mark Disputed</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
