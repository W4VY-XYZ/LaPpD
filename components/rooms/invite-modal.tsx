"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Clock,
  Copy,
  Link2,
  Loader2,
  Mail,
  Send,
  Trash2,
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

function cleanErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  const match = err.message.match(/Uncaught Error:\s*(.+?)(?:\s+at\s+|$)/);
  if (match?.[1]) return match[1].trim();
  return err.message;
}

export function InviteModal({
  open,
  onClose,
  roomId,
  roomName,
  inviteCode,
}: InviteModalProps) {
  const inviteByUsername = useMutation(api.rooms.inviteUserByUsername);
  const inviteByEmail = useMutation(api.rooms.inviteByEmail);
  const revokeInvite = useMutation(api.rooms.revokeInvite);
  const pendingData = useQuery(
    api.rooms.listRoomPendingInvites,
    open ? { roomId } : "skip"
  );

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [mode, setMode] = useState<"username" | "email">("username");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const atInviteCap =
    pendingData !== undefined &&
    pendingData.pendingCount >= pendingData.remainingSpots;

  const handleRevoke = async (inviteId: Id<"roomInvites">) => {
    setError(null);
    setSuccessMsg(null);
    setRevokingId(inviteId);
    try {
      await revokeInvite({ inviteId });
    } catch (err) {
      setError(cleanErrorMessage(err, "Could not revoke invitation."));
    } finally {
      setRevokingId(null);
    }
  };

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

  const handleSubmitInvite = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (mode === "username") {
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
        setError(cleanErrorMessage(err, "Could not send invitation."));
      } finally {
        setSending(false);
      }
      return;
    }

    const cleanedEmail = email.trim();
    if (!cleanedEmail) {
      setError("Enter an email address.");
      return;
    }

    setSending(true);
    try {
      const result = await inviteByEmail({ roomId, email: cleanedEmail });
      setSuccessMsg(
        result.existingUser
          ? `Invitation sent to ${result.email} (added to their dashboard and emailed).`
          : `Email invitation sent to ${result.email}. They can create an account and join directly from the link.`
      );
      setEmail("");
    } catch (err) {
      setError(cleanErrorMessage(err, "Could not send email invitation."));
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
            className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-foreground">
                  Invite to {roomName}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Copy the code or link, or invite directly by username or
                  email.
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
                  Direct invite
                </span>
                <div className="flex-1 border-t border-border" />
              </div>

              {/* Mode Switcher: Username vs Email */}
              <div className="grid grid-cols-2 rounded-xl border border-border bg-background p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("username");
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                    mode === "username"
                      ? "bg-[#6366F1] text-white"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  By @username
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("email");
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                    mode === "email"
                      ? "bg-[#6366F1] text-white"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  By Email
                </button>
              </div>

              {/* Direct Invite Form */}
              <form onSubmit={handleSubmitInvite} className="space-y-3">
                <div className="flex items-center gap-2">
                  {mode === "username" ? (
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
                  ) : (
                    <div className="relative flex-1">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="johndoe@domain.com"
                        className="w-full h-10 rounded-xl border border-border bg-background pl-9 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={sending || atInviteCap}
                    className="h-10 shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Send</span>
                      </>
                    )}
                  </button>
                </div>

                {atInviteCap && (
                  <p className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3 py-2 text-xs text-[#F59E0B]">
                    {pendingData.remainingSpots === 0
                      ? "This arena is full."
                      : `Invite limit reached (${pendingData.pendingCount}/${pendingData.remainingSpots} open ${
                          pendingData.remainingSpots === 1 ? "spot" : "spots"
                        }). Revoke a pending invite below to invite someone else.`}
                  </p>
                )}

                {error && (
                  <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                    {error}
                  </p>
                )}

                {successMsg && (
                  <p className="flex items-start gap-2 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 text-xs text-[#10B981]">
                    <UserPlus className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </p>
                )}
              </form>

              {/* Pending Sent Invites */}
              {pendingData && pendingData.invites.length > 0 && (
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      Pending invites
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                      {pendingData.pendingCount}/{pendingData.remainingSpots}{" "}
                      slots
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {pendingData.invites.map((inv) => {
                      const label = inv.inviteeUsername
                        ? `@${inv.inviteeUsername}`
                        : inv.inviteeEmail || inv.inviteeName || "Invited user";
                      const sub =
                        inv.inviteeName && inv.inviteeUsername
                          ? inv.inviteeName
                          : inv.inviteeEmail && inv.inviteeUsername
                            ? inv.inviteeEmail
                            : `Invited by ${inv.inviterName}`;
                      const daysLeft = Math.max(
                        1,
                        Math.ceil(
                          (inv.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)
                        )
                      );
                      const isRevoking = revokingId === inv._id;

                      return (
                        <div
                          key={inv._id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-foreground">
                              {label}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {sub} · expires in {daysLeft}d
                            </p>
                          </div>
                          {inv.canRevoke && (
                            <button
                              type="button"
                              disabled={isRevoking}
                              onClick={() => void handleRevoke(inv._id)}
                              className="h-7 shrink-0 inline-flex items-center gap-1 rounded-lg border border-border bg-card hover:border-[#F43F5E]/40 hover:text-[#F43F5E] px-2.5 text-[11px] font-medium text-muted-foreground transition-colors disabled:opacity-50"
                            >
                              {isRevoking ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span>Revoke</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
