"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Loader2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";

interface JoinRoomModalProps {
  open: boolean;
  onClose: () => void;
}

function extractInviteCode(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/join\/([A-Za-z0-9]+)/i);
  if (match?.[1]) {
    return match[1].toUpperCase();
  }
  return trimmed.toUpperCase();
}

export function JoinRoomModal({ open, onClose }: JoinRoomModalProps) {
  const router = useRouter();
  const joinRoom = useMutation(api.rooms.joinRoom);

  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const code = extractInviteCode(input);
    if (!code) {
      setError("Enter an 8-character invite code or invite link.");
      return;
    }

    setSubmitting(true);
    try {
      const roomId = await joinRoom({ inviteCode: code });
      setInput("");
      onClose();
      router.push(`/room/${roomId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not join arena. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-[#111114] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-foreground">
                  Join via Invite Code
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Paste an 8-character code or full invite URL from your friend.
                </p>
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
                  htmlFor="invite-code"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Invite code or link
                </label>
                <input
                  id="invite-code"
                  type="text"
                  required
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="K7M2P9XQ"
                  className="w-full h-11 rounded-xl border border-border bg-[#09090B] px-3.5 text-sm font-mono uppercase tracking-[0.14em] text-foreground placeholder:text-muted-foreground/50 placeholder:normal-case placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 rounded-xl border border-border px-4 text-xs font-medium text-muted-foreground hover:bg-[#18181C] hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>Enter Arena</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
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
