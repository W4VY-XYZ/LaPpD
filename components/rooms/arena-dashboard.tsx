"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import {
  ArrowLeft,
  Calendar,
  Check,
  Globe,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Settings2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppHeader } from "@/components/layout/app-header";
import { LogEarningsModal } from "@/components/entries/log-earnings-modal";
import { PendingQueue } from "@/components/entries/pending-queue";
import { ReceiptPreviewModal } from "@/components/entries/receipt-preview-modal";
import type { EnrichedEntry } from "@/components/entries/types";
import { ArenaScoreboard } from "@/components/rooms/arena-scoreboard";
import { RaceChart } from "@/components/rooms/race-chart";
import { EntriesLedger } from "@/components/rooms/entries-ledger";
import { ActivityFeed } from "@/components/rooms/activity-feed";
import { RoomChat } from "@/components/rooms/room-chat";
import { InviteModal } from "@/components/rooms/invite-modal";
import { ManageRoomModal } from "@/components/rooms/manage-room-modal";
import { formatSeasonWindow } from "@/lib/currency";

function ArenaContent({ roomId }: { roomId: Id<"rooms"> }) {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "chat" ? "chat" : "ledger";
  const dashboard = useQuery(api.rooms.getRoomDashboard, { roomId });
  const chatData = useQuery(api.chat.listRoomMessages, { roomId });
  const updateFxRate = useMutation(api.rooms.updateFxRate);

  const [logOpen, setLogOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<EnrichedEntry | null>(
    null
  );
  const [mobileTab, setMobileTab] = useState<"ledger" | "chat" | "activity">(
    initialTab
  );
  const [desktopRightTab, setDesktopRightTab] = useState<"chat" | "activity">(
    initialTab === "chat" ? "chat" : "activity"
  );
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const isChatVisible = isDesktop
    ? desktopRightTab === "chat"
    : mobileTab === "chat";

  const unreadChatCount =
    chatData?.messages.filter((m) => !m.hasRead).length ?? 0;

  // Inline FX edit state (owner only)
  const [editingFx, setEditingFx] = useState(false);
  const [fxInput, setFxInput] = useState("");
  const [savingFx, setSavingFx] = useState(false);
  const [fxError, setFxError] = useState<string | null>(null);

  if (dashboard === undefined) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 rounded-2xl border border-border bg-card" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl border border-border bg-card"
            />
          ))}
        </div>
        <div className="h-80 rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  const {
    room,
    members,
    pendingQueue,
    entries,
    chartSeries,
    activity,
    currentUserId,
    currentUserRole,
  } = dashboard;

  const isOwner = currentUserRole === "owner";

  const openFxEdit = () => {
    setFxInput(String(room.usdToNgnRate));
    setFxError(null);
    setEditingFx(true);
  };

  const handleSaveFx = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(fxInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFxError("Enter a valid positive rate.");
      return;
    }
    setSavingFx(true);
    setFxError(null);
    try {
      await updateFxRate({ roomId: room._id, usdToNgnRate: parsed });
      setEditingFx(false);
    } catch (err) {
      setFxError(err instanceof Error ? err.message : "Could not update FX.");
    } finally {
      setSavingFx(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Arenas</span>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
              {room.name}
            </h1>
            <span className="rounded-lg border border-border bg-card px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
              {room.baseCurrency}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 font-mono tabular-nums">
              <Calendar className="h-3.5 w-3.5" />
              {formatSeasonWindow(room.startsAt, room.endsAt)}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 font-mono tabular-nums">
              <Users className="h-3.5 w-3.5" />
              {members.length}/{room.maxMembers} players
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px]">
              {room.isOpen ? (
                <>
                  <Globe className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Open Arena</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Private</span>
                </>
              )}
            </span>

            {room.baseCurrency !== "USD" && (editingFx ? (
              <form
                onSubmit={handleSaveFx}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#6366F1]/50 bg-card px-2 py-0.5"
              >
                <span className="font-mono text-[11px] text-muted-foreground">
                  1 USD =
                </span>
                <input
                  type="number"
                  min="0.0001"
                  step="any"
                  value={fxInput}
                  onChange={(e) => setFxInput(e.target.value)}
                  className="w-20 bg-background rounded px-1.5 py-0.5 font-mono tabular-nums text-xs text-foreground focus:outline-none"
                  autoFocus
                />
                <span className="font-mono text-[11px] text-muted-foreground">
                  {room.baseCurrency}
                </span>
                <button
                  type="submit"
                  disabled={savingFx}
                  className="rounded p-1 text-[#10B981] hover:bg-secondary"
                  aria-label="Save FX rate"
                >
                  {savingFx ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingFx(false)}
                  className="rounded p-1 text-muted-foreground hover:bg-secondary"
                  aria-label="Cancel FX edit"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                disabled={!isOwner}
                onClick={isOwner ? openFxEdit : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 font-mono tabular-nums ${
                  isOwner
                    ? "hover:border-ring/50 hover:text-foreground transition-colors cursor-pointer"
                    : "cursor-default"
                }`}
                title={
                  isOwner
                    ? "Update FX rate for future entries"
                    : "Agreed arena FX rate"
                }
              >
                <span>
                  1 USD ={" "}
                  {new Intl.NumberFormat("en-US").format(room.usdToNgnRate)}{" "}
                  {room.baseCurrency}
                </span>
                {isOwner && <Pencil className="h-3 w-3 text-muted-foreground" />}
              </button>
            ))}
          </div>

          {fxError && (
            <p className="mt-1.5 text-xs text-[#F43F5E]">{fxError}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isOwner && (
            <button
              type="button"
              onClick={() => setManageOpen(true)}
              className="h-10 inline-flex items-center gap-2 rounded-xl border border-border bg-card hover:bg-secondary px-3.5 text-xs font-medium text-foreground transition-colors"
            >
              <Settings2 className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Manage</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="h-10 inline-flex items-center gap-2 rounded-xl border border-border bg-card hover:bg-secondary px-3.5 text-xs font-medium text-foreground transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Invite Players</span>
          </button>

          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Log Earnings</span>
          </button>
        </div>
      </div>

      {/* Head-to-Head Scoreboard */}
      <ArenaScoreboard
        members={members}
        baseCurrency={room.baseCurrency}
        currentUserId={currentUserId}
      />

      {/* Pending Verification Banner / Queue */}
      <PendingQueue
        entries={pendingQueue}
        baseCurrency={room.baseCurrency}
        currentUserId={currentUserId}
        onInspectReceipt={(entry) => setSelectedEntry(entry)}
      />

      {/* Cumulative Race Chart */}
      <RaceChart
        members={members}
        chartSeries={chartSeries}
        baseCurrency={room.baseCurrency}
      />

      {/* Mobile Tab Switcher for Bottom Split View */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("ledger")}
          className={`h-9 rounded-lg text-xs font-medium transition-colors ${
            mobileTab === "ledger"
              ? "bg-[#6366F1] text-white"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Ledger ({entries.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
            mobileTab === "chat"
              ? "bg-[#6366F1] text-white"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Chat</span>
          {unreadChatCount > 0 && (
            <span className="rounded-full bg-[#F43F5E] px-1.5 py-0.5 font-mono text-[9px] text-white">
              {unreadChatCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("activity")}
          className={`h-9 rounded-lg text-xs font-medium transition-colors ${
            mobileTab === "activity"
              ? "bg-[#6366F1] text-white"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Activity ({activity.length})
        </button>
      </div>

      {/* Bottom Split View (Tabs on Mobile, 2-Column on Desktop) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div
          className={`lg:col-span-7 ${
            mobileTab === "ledger" ? "block" : "hidden lg:block"
          }`}
        >
          <EntriesLedger
            entries={entries}
            members={members}
            baseCurrency={room.baseCurrency}
            onSelectEntry={(entry) => setSelectedEntry(entry)}
          />
        </div>

        <div
          className={`lg:col-span-5 space-y-3 ${
            mobileTab === "chat" || mobileTab === "activity"
              ? "block"
              : "hidden lg:block"
          }`}
        >
          {/* Desktop Right-Column Toggle: Squad Chat vs Live Activity */}
          <div className="hidden lg:grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setDesktopRightTab("chat")}
              className={`h-8 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                desktopRightTab === "chat"
                  ? "bg-[#6366F1] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>Squad Chat</span>
              {unreadChatCount > 0 && (
                <span className="rounded-full bg-[#F43F5E] px-1.5 py-0.5 font-mono text-[9px] text-white">
                  {unreadChatCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setDesktopRightTab("activity")}
              className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                desktopRightTab === "activity"
                  ? "bg-[#6366F1] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Live Activity ({activity.length})
            </button>
          </div>

          <div
            className={
              mobileTab === "chat"
                ? "block"
                : desktopRightTab === "chat"
                ? "hidden lg:block"
                : "hidden"
            }
          >
            <RoomChat roomId={room._id} isVisible={isChatVisible} />
          </div>

          <div
            className={
              mobileTab === "activity"
                ? "block"
                : desktopRightTab === "activity"
                ? "hidden lg:block"
                : "hidden"
            }
          >
            <ActivityFeed items={activity} />
          </div>
        </div>
      </div>

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        roomId={room._id}
        roomName={room.name}
        inviteCode={room.inviteCode}
      />

      <ManageRoomModal
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        roomId={room._id}
        roomName={room.name}
        isOpen={room.isOpen}
        members={members}
        currentUserId={currentUserId}
      />

      <LogEarningsModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        roomId={room._id}
        baseCurrency={room.baseCurrency}
        usdToNgnRate={room.usdToNgnRate}
        receiptKey={room.receiptKey}
      />

      <ReceiptPreviewModal
        entry={selectedEntry}
        baseCurrency={room.baseCurrency}
        currentUserId={currentUserId}
        receiptKey={room.receiptKey}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  );
}

export function ArenaDashboard({ roomId }: { roomId: string }) {
  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <AuthLoading>
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
          </div>
        </AuthLoading>

        <Authenticated>
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-24 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
              </div>
            }
          >
            <ArenaContent roomId={roomId as Id<"rooms">} />
          </Suspense>
        </Authenticated>

        <Unauthenticated>
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in to access this arena.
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
    </div>
  );
}
