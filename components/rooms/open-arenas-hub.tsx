"use client";

import { useMemo, useState } from "react";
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
  ArrowRight,
  Calendar,
  Compass,
  Crown,
  Globe,
  Loader2,
  Lock,
  Plus,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppHeader } from "@/components/layout/app-header";
import { CreateRoomModal } from "@/components/rooms/create-room-modal";
import { formatMinorCurrency, formatSeasonWindow } from "@/lib/currency";

function GlobalLeaderboardSection({
  onJoin,
  joiningId,
}: {
  onJoin: (roomId: Id<"rooms">) => Promise<void>;
  joiningId: string | null;
}) {
  const leaderboard = useQuery(api.rooms.getGlobalRoomLeaderboard, {
    limit: 10,
  });

  if (leaderboard === undefined) {
    return (
      <section className="rounded-2xl border border-border bg-card p-6 animate-pulse">
        <div className="h-5 w-48 rounded bg-secondary mb-4" />
        <div className="space-y-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-background" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background text-[#F59E0B]">
            <Trophy className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-medium tracking-tight text-foreground">
              Top 10 Arenas Leaderboard
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Highest cumulative verified squad earnings across LaPpD (ranked in
              USD equivalent).
            </p>
          </div>
        </div>
        <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Top 10
        </span>
      </div>

      {leaderboard.length === 0 ? (
        <div className="px-6 py-10 text-center text-xs text-muted-foreground">
          No arenas ranked yet. Create an arena and verify your first payout to
          claim #1.
        </div>
      ) : (
        <div className="divide-y divide-border/70">
          {leaderboard.map((room, index) => {
            const isTop1 = room.rank === 1;
            const isTop2 = room.rank === 2;
            const isTop3 = room.rank === 3;
            const rankBadgeClass = isTop1
              ? "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
              : isTop2
              ? "border-muted-foreground/30 bg-secondary text-foreground"
              : isTop3
              ? "border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]"
              : "border-border bg-background text-muted-foreground";

            const isJoining = joiningId === room._id;
            const showNativeSecondary =
              room.baseCurrency.toUpperCase() !== "USD" &&
              room.totalBaseMinor > 0;

            return (
              <motion.div
                key={room._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  delay: index * 0.03,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 hover:bg-secondary/30 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono tabular-nums text-xs font-semibold ${rankBadgeClass}`}
                  >
                    {isTop1 ? <Crown className="h-3.5 w-3.5" /> : `#${room.rank}`}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {room.name}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {room.isOpen ? (
                          <>
                            <Globe className="h-2.5 w-2.5 text-[#10B981]" />
                            <span>Public</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-2.5 w-2.5" />
                            <span>Private</span>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Users className="h-3 w-3" />
                        {room.memberCount}/{room.maxMembers}
                      </span>
                      <span className="font-mono tabular-nums">
                        {room.verifiedEntryCount}{" "}
                        {room.verifiedEntryCount === 1 ? "drop" : "drops"}
                      </span>
                      <span className="hidden sm:inline">
                        Host: {room.ownerName}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="font-mono tabular-nums text-sm font-semibold text-foreground">
                      {formatMinorCurrency(room.totalUsdMinor, "USD")}
                    </p>
                    {showNativeSecondary && (
                      <p className="font-mono tabular-nums text-[10px] text-muted-foreground">
                        {formatMinorCurrency(
                          room.totalBaseMinor,
                          room.baseCurrency
                        )}
                      </p>
                    )}
                  </div>

                  {room.isMember ? (
                    <Link
                      href={`/room/${room._id}`}
                      className="h-8 inline-flex items-center gap-1 rounded-lg border border-border bg-secondary hover:bg-accent px-3 text-[11px] font-medium text-foreground transition-colors shrink-0"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ) : room.isOpen && !room.isFull ? (
                    <button
                      type="button"
                      disabled={isJoining}
                      onClick={() => void onJoin(room._id)}
                      className="h-8 inline-flex items-center gap-1 rounded-lg bg-[#6366F1] hover:bg-[#818CF8] px-3 text-[11px] font-medium text-white transition-colors disabled:opacity-50 shrink-0"
                    >
                      {isJoining ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <>
                          <span>Join</span>
                          <ArrowRight className="h-3 w-3" />
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="h-8 inline-flex items-center rounded-lg border border-border bg-background px-2.5 text-[10px] font-mono text-muted-foreground shrink-0">
                      {room.isFull ? "Full" : "Invite only"}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function OpenRoomsGrid({ onCreateOpen }: { onCreateOpen: () => void }) {
  const router = useRouter();
  const rooms = useQuery(api.rooms.listOpenRooms);
  const joinOpenRoom = useMutation(api.rooms.joinOpenRoom);

  const [search, setSearch] = useState("");
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!rooms) return [];
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.baseCurrency.toLowerCase().includes(q) ||
        r.ownerName.toLowerCase().includes(q)
    );
  }, [rooms, search]);

  const handleJoin = async (roomId: Id<"rooms">) => {
    setError(null);
    setJoiningId(roomId);
    try {
      await joinOpenRoom({ roomId });
      router.push(`/room/${roomId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not join this arena."
      );
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-10">
      {error && (
        <p className="rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-4 py-2.5 text-xs text-[#F43F5E]">
          {error}
        </p>
      )}

      {/* Global Top 10 Rooms Leaderboard */}
      <GlobalLeaderboardSection onJoin={handleJoin} joiningId={joiningId} />

      {/* Open Invitation Rooms */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-medium tracking-tight text-foreground">
              Open Invitations
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Public arenas currently accepting players. Rooms unlist
              automatically once full.
            </p>
          </div>

          {rooms && rooms.length > 0 && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search open arenas, currency..."
                className="w-full h-9 rounded-xl border border-border bg-card pl-9 pr-3.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          )}
        </div>

        {rooms === undefined ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-52 rounded-2xl border border-border bg-card p-6 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-card p-10 sm:p-14 text-center"
          >
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-background text-[#6366F1]">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="text-base font-medium tracking-tight text-foreground">
              {rooms.length === 0
                ? "No open arenas available right now"
                : "No arenas match your search"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {rooms.length === 0
                ? "Create an arena with Open Invitation turned on — or flip an existing arena to Public in Manage Arena."
                : "Try clearing your search query or launch your own open arena."}
            </p>
            {rooms.length === 0 && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={onCreateOpen}
                  className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Open Arena</span>
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((room, index) => {
              const spotsLeft = Math.max(0, room.maxMembers - room.memberCount);
              const isJoining = joiningId === room._id;

              return (
                <motion.div
                  key={room._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: index * 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-colors hover:border-ring/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                        {room.baseCurrency}
                      </span>
                      <span className="inline-flex items-center rounded-md bg-[#10B981]/15 px-2 py-0.5 font-mono tabular-nums text-[10px] font-medium text-[#10B981]">
                        {spotsLeft} {spotsLeft === 1 ? "spot" : "spots"} left
                      </span>
                    </div>

                    <h3 className="mt-3 truncate text-base font-medium tracking-tight text-foreground">
                      {room.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Hosted by {room.ownerName}
                      {room.ownerUsername ? ` (@${room.ownerUsername})` : ""}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {room.memberCount}/{room.maxMembers}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatSeasonWindow(room.startsAt, room.endsAt)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-border/80 pt-4">
                    {room.isMember ? (
                      <Link
                        href={`/room/${room._id}`}
                        className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary hover:bg-accent text-xs font-medium text-foreground transition-colors"
                      >
                        <span>Open Arena</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={isJoining}
                        onClick={() => void handleJoin(room._id)}
                        className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] text-xs font-medium text-white transition-colors disabled:opacity-50"
                      >
                        {isJoining ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <>
                            <span>Join Arena</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function OpenArenasHub() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#6366F1]">
              Global Rankings &amp; Discovery
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
              Arenas
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track the top-earning squads on LaPpD or jump into an open arena.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-10 self-start sm:self-auto inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Create Room</span>
          </button>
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
          <OpenRoomsGrid onCreateOpen={() => setCreateOpen(true)} />
        </Authenticated>

        <Unauthenticated>
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in to view the global leaderboard and join open arenas.
            </p>
            <Link
              href="/sign-in?redirect_url=%2Farenas"
              className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
            >
              Sign in
            </Link>
          </div>
        </Unauthenticated>
      </main>

      <CreateRoomModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
