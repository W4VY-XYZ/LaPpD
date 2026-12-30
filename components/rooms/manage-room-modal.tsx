"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Crown,
  Globe,
  Loader2,
  Lock,
  Trash2,
  UserMinus,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { DashboardMember } from "@/components/rooms/arena-scoreboard";

interface ManageRoomModalProps {
  open: boolean;
  onClose: () => void;
  roomId: Id<"rooms">;
  roomName: string;
  isOpen: boolean;
  members: DashboardMember[];
  currentUserId: Id<"users">;
}

export function ManageRoomModal({
  open,
  onClose,
  roomId,
  roomName,
  isOpen,
  members,
  currentUserId,
}: ManageRoomModalProps) {
  const router = useRouter();
  const updateRoomVisibility = useMutation(api.rooms.updateRoomVisibility);
  const kickMember = useMutation(api.rooms.kickMember);
  const transferOwnership = useMutation(api.rooms.transferOwnership);
  const deleteRoom = useMutation(api.rooms.deleteRoom);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otherMembers = members.filter((m) => m.userId !== currentUserId);

  const handleToggleVisibility = async (nextOpen: boolean) => {
    setError(null);
    setBusyKey("visibility");
    try {
      await updateRoomVisibility({ roomId, isOpen: nextOpen });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update arena visibility."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleKick = async (member: DashboardMember) => {
    setError(null);
    setBusyKey(`kick-${member.userId}`);
    try {
      await kickMember({ roomId, targetUserId: member.userId });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove member.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleTransfer = async (member: DashboardMember) => {
    setError(null);
    setBusyKey(`transfer-${member.userId}`);
    try {
      await transferOwnership({ roomId, newOwnerUserId: member.userId });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not transfer ownership."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteRoom = async () => {
    setError(null);
    setBusyKey("delete-room");
    try {
      await deleteRoom({ roomId });
      onClose();
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete arena.");
      setBusyKey(null);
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
            className="relative z-10 w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-foreground">
                  Manage Arena
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Owner controls for {roomName}.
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

            {error && (
              <p className="mb-4 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                {error}
              </p>
            )}

            {/* Visibility Section */}
            <div className="mb-5 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Arena Visibility
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={Boolean(busyKey)}
                  onClick={() => void handleToggleVisibility(false)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-50 ${
                    !isOpen
                      ? "border-[#6366F1]/60 bg-[#6366F1]/10 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Lock className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium">Private</p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      Invite code only
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyKey)}
                  onClick={() => void handleToggleVisibility(true)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-50 ${
                    isOpen
                      ? "border-[#10B981]/60 bg-[#10B981]/10 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Globe className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium">Public</p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      Listed on Open Arenas
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Members Section */}
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-muted-foreground">
                Members ({otherMembers.length})
              </p>

              {otherMembers.length === 0 ? (
                <div className="rounded-xl border border-border bg-background p-4 text-center text-xs text-muted-foreground">
                  No other players in this arena yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {otherMembers.map((member) => {
                    const kicking = busyKey === `kick-${member.userId}`;
                    const transferring = busyKey === `transfer-${member.userId}`;
                    const anyBusy = Boolean(busyKey);

                    return (
                      <div
                        key={member.userId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-foreground">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground capitalize">
                            {member.role}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() => void handleTransfer(member)}
                            className="h-8 inline-flex items-center gap-1 rounded-lg border border-border bg-card hover:bg-secondary px-2.5 text-[11px] font-medium text-foreground transition-colors disabled:opacity-50"
                            title="Transfer arena ownership to this player"
                          >
                            {transferring ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Crown className="h-3 w-3 text-[#F59E0B]" />
                            )}
                            <span>Make Owner</span>
                          </button>
                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() => void handleKick(member)}
                            className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20 px-2.5 text-[11px] font-medium text-[#F43F5E] transition-colors disabled:opacity-50"
                            title="Remove player from arena"
                          >
                            {kicking ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <UserMinus className="h-3 w-3" />
                            )}
                            <span>Kick</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Danger Zone */}
            <div className="mt-6 rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/[0.05] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#F43F5E] mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Delete Arena
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    Permanently deletes this room, all entries, activity logs,
                    and any remaining encrypted receipts. This cannot be undone.
                  </p>
                </div>
              </div>

              {confirmDelete ? (
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={busyKey === "delete-room"}
                    onClick={() => setConfirmDelete(false)}
                    className="h-8 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === "delete-room"}
                    onClick={() => void handleDeleteRoom()}
                    className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#F43F5E] hover:bg-[#FB7185] px-3.5 text-xs font-medium text-white transition-colors disabled:opacity-50"
                  >
                    {busyKey === "delete-room" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>Confirm Permanent Delete</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20 px-3 text-xs font-medium text-[#F43F5E] transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Arena</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
