"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Send,
  UserPlus,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

interface InviteModalProps {
  open: boolean;
  onClose: () => void;
  roomId: Id<"rooms">;
  roomName: string;
  inviteCode: string;
}

export function InviteModal({
  open,
  onClose,
  roomId,
  roomName,
  inviteCode,
}: InviteModalProps) {
  const inviteByUsername = useMutation(api.rooms.inviteUserByUsername);

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [username, setUsername] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/join/${inviteCode}`
      : `/join/${inviteCode}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSendUsernameInvite = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleaned = username.trim().replace(/^@+/, "");
    if (!cleaned) {
      setError("Enter a LaPpD username.");
      return;
    }

    setSending(true);
    try {
      const result = await inviteByUsername({ roomId, username: cleaned });
      setSuccessMsg(
        `Invitation sent to ${result.inviteeName} (@${result.inviteeUsername}).`
      );
      setUsername("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send invitation."
      );
    } finally {
      setSending(false);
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
            className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-foreground">
                  Invite to {roomName}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Share the invite code, copy the full URL, or invite a player
                  directly by username.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Invite Code */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">
                  Invite code
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-10 flex items-center rounded-xl border border-border bg-background px-3.5 font-mono text-sm tracking-[0.18em] text-foreground select-all">
                    {inviteCode}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="h-10 shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary hover:bg-accent px-3.5 text-xs font-medium text-foreground transition-colors"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#10B981]" />
                        <span className="text-[#10B981]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Invite URL */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">
                  Invitation URL
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-10 flex items-center rounded-xl border border-border bg-background px-3.5 text-xs font-mono text-muted-foreground truncate select-all">
                    {inviteUrl}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="h-10 shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary hover:bg-accent px-3.5 text-xs font-medium text-foreground transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#10B981]" />
                        <span className="text-[#10B981]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-border" />
                <span className="px-3 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                  Or invite by username
                </span>
                <div className="flex-1 border-t border-border" />
              </div>

              {/* Direct Username Invite */}
              <form onSubmit={handleSendUsernameInvite} className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      @
                    </span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="johndoe"
                      className="w-full h-10 rounded-xl border border-border bg-background pl-8 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sending}
                    className="h-10 shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Invite</span>
                      </>
                    )}
                  </button>
                </div>

                {error && (
                  <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                    {error}
                  </p>
                )}

                {successMsg && (
                  <p className="flex items-center gap-2 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 text-xs text-[#10B981]">
                    <UserPlus className="h-3.5 w-3.5 shrink-0" />
                    <span>{successMsg}</span>
                  </p>
                )}
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
