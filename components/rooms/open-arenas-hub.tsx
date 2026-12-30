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
  Loader2,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppHeader } from "@/components/layout/app-header";
import { CreateRoomModal } from "@/components/rooms/create-room-modal";
import { formatSeasonWindow } from "@/lib/currency";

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

  return (
    <div className="space-y-6">
      {rooms.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search open arenas, currency, or host..."
            className="w-full h-10 rounded-xl border border-border bg-card pl-10 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-4 py-2.5 text-xs text-[#F43F5E]">
          {error}
        </p>
      )}

      {filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card p-10 sm:p-14 text-center"
        >
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-background text-[#6366F1]">
            <Compass className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-medium tracking-tight text-foreground">
            {rooms.length === 0
              ? "No open arenas available right now"
              : "No arenas match your search"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
            {rooms.length === 0
              ? "Create an arena with Open Invitation turned on so other players can discover and join until your squad fills up."
              : "Try clearing your search query or launch your own open arena."}
          </p>
          {rooms.length === 0 && (
            <div className="mt-7">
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
              Open Invitation
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
              Open Arenas
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Public arenas currently looking for players. Rooms unlist
              automatically once full.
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
              Sign in to browse and join open arenas.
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
