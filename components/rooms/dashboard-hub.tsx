"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  Mail,
  Plus,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppHeader } from "@/components/layout/app-header";
import { CreateRoomModal } from "@/components/rooms/create-room-modal";
import { JoinRoomModal } from "@/components/rooms/join-room-modal";
import { formatMinorCurrency, formatSeasonWindow } from "@/lib/currency";

function PendingInvitesBanner() {
  const router = useRouter();
  const invites = useQuery(api.rooms.listMyInvites);
  const respondToInvite = useMutation(api.rooms.respondToInvite);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!invites || invites.length === 0) return null;

  const handleRespond = async (
    inviteId: Id<"roomInvites">,
    action: "accept" | "decline"
  ) => {
    setError(null);
    setBusyId(inviteId);
    try {
      const roomId = await respondToInvite({ inviteId, action });
      if (action === "accept" && roomId) {
        router.push(`/room/${roomId}`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not process invitation."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="mb-8 rounded-2xl border border-[#6366F1]/30 bg-[#6366F1]/[0.05] p-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1]/15 text-[#6366F1]">
            <Mail className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-medium text-foreground">
              Arena Invitations
            </h2>
            <p className="text-xs text-muted-foreground">
              Players invited you directly via your username.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#6366F1]/15 px-2.5 py-0.5 font-mono tabular-nums text-xs font-medium text-[#6366F1]">
          {invites.length}
        </span>
      </div>

      {error && (
        <p className="mb-3 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
          {error}
        </p>
      )}

      <div className="space-y-2.5">
        {invites.map((inv) => {
          const isBusy = busyId === inv._id;
          return (
            <div
              key={inv._id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground truncate">
                    {inv.roomName}
                  </span>
                  <span className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {inv.baseCurrency}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Invited by {inv.inviterName}
                  {inv.inviterUsername ? ` (@${inv.inviterUsername})` : ""} ·{" "}
                  <span className="font-mono tabular-nums">
                    {inv.memberCount}/{inv.maxMembers}
                  </span>{" "}
                  · {formatSeasonWindow(inv.startsAt, inv.endsAt)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleRespond(inv._id, "decline")}
                  className="h-8 inline-flex items-center gap-1 rounded-lg border border-border bg-secondary hover:bg-accent px-3 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleRespond(inv._id, "accept")}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] hover:bg-[#818CF8] px-3.5 text-xs font-medium text-white transition-colors disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>Accept &amp; Join</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function RoomsGrid({
  onCreateOpen,
  onJoinOpen,
}: {
  onCreateOpen: () => void;
  onJoinOpen: () => void;
}) {
  const rooms = useQuery(api.rooms.listMyRooms);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyInvite = async (
    e: React.MouseEvent,
    roomId: string,
    inviteCode: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopiedId(roomId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (rooms === undefined) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-52 rounded-2xl border border-border bg-card p-6 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (rooms.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl border border-border bg-card p-10 sm:p-14 text-center"
      >
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-background text-[#6366F1]">
          <Trophy className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          No active arenas yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
          Start a private season with your friends to track verified side-hustle
          earnings, or enter an invite code if someone already challenged you.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCreateOpen}
            className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Create Room</span>
          </button>
          <button
            type="button"
            onClick={onJoinOpen}
            className="h-10 inline-flex items-center gap-2 rounded-xl border border-border bg-secondary hover:bg-accent px-4 text-xs font-medium text-foreground transition-colors"
          >
            <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Join via Code</span>
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room, index) => (
        <motion.div
          key={room._id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.35,
            delay: index * 0.05,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <Link
            href={`/room/${room._id}`}
            className="group flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-all duration-200 hover:border-ring/40 hover:bg-muted"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                      {room.baseCurrency}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono tabular-nums text-[10px] font-medium ${
                        room.rank === 1
                          ? "bg-[#10B981]/12 text-[#10B981]"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      Rank #{room.rank}
                    </span>
                  </div>
                  <h3 className="mt-3 truncate text-base font-medium tracking-tight text-foreground group-hover:text-foreground">
                    {room.name}
                  </h3>
                </div>

                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
              </div>

              <div className="mt-5">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Your verified total
                </p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-medium tracking-tight text-foreground">
                  {formatMinorCurrency(
                    room.myVerifiedTotalMinor,
                    room.baseCurrency
                  )}
                </p>
                {room.myPendingTotalMinor > 0 && (
                  <p className="mt-1 inline-flex items-center gap-1 font-mono tabular-nums text-xs text-[#F59E0B]">
                    <Clock className="h-3 w-3" />
                    <span>
                      +
                      {formatMinorCurrency(
                        room.myPendingTotalMinor,
                        room.baseCurrency
                      )}{" "}
                      pending
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-border/80 pt-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Users className="h-3.5 w-3.5" />
                  {room.memberCount}/{room.maxMembers}
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {formatSeasonWindow(room.startsAt, room.endsAt)}
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => handleCopyInvite(e, room._id, room.inviteCode)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                title="Copy invite code"
              >
                {copiedId === room._id ? (
                  <>
                    <Check className="h-3 w-3 text-[#10B981]" />
                    <span className="text-[#10B981]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>{room.inviteCode}</span>
                  </>
                )}
              </button>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

export function DashboardHub() {
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-muted-foreground">
              Rooms Hub
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
              Your Arenas
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="h-10 inline-flex items-center gap-2 rounded-xl border border-border bg-card hover:bg-secondary px-4 text-xs font-medium text-foreground transition-colors"
            >
              <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Join via Code</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Create Room</span>
            </button>
          </div>
        </div>

        <AuthLoading>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-52 rounded-2xl border border-border bg-card p-6 animate-pulse"
              />
            ))}
          </div>
        </AuthLoading>

        <Authenticated>
          <PendingInvitesBanner />
          <RoomsGrid
            onCreateOpen={() => setCreateOpen(true)}
            onJoinOpen={() => setJoinOpen(true)}
          />
        </Authenticated>

        <Unauthenticated>
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in to view and manage your arenas.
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

      <CreateRoomModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <JoinRoomModal open={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
