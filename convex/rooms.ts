import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { assertRoomMember, getAuthenticatedUser } from "./lib/auth";
import { currencyValidator } from "./schema";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DEFAULT_MAX_MEMBERS = 5;
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getInviteExpiresAt(inv: Doc<"roomInvites">): number {
  return inv.expiresAt ?? inv._creationTime + INVITE_TTL_MS;
}

function isInviteActive(inv: Doc<"roomInvites">, now: number): boolean {
  return inv.status === "pending" && getInviteExpiresAt(inv) > now;
}

async function expireRemainingInvitesIfFull(
  ctx: MutationCtx,
  roomId: Id<"rooms">,
  capacity: number,
  currentMemberCount: number
) {
  if (currentMemberCount < capacity) return;
  const pending = await ctx.db
    .query("roomInvites")
    .withIndex("by_room_and_status", (q) =>
      q.eq("roomId", roomId).eq("status", "pending")
    )
    .collect();
  await Promise.all(
    pending.map((inv) => ctx.db.patch(inv._id, { status: "expired" }))
  );
}

function generateInviteCode(length = 8): string {
  let result = "";
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * INVITE_ALPHABET.length);
    result += INVITE_ALPHABET[idx];
  }
  return result;
}

function generateServerRoomKey(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const createRoom = mutation({
  args: {
    name: v.string(),
    baseCurrency: currencyValidator,
    usdToNgnRate: v.number(),
    startsAt: v.number(),
    endsAt: v.number(),
    maxMembers: v.optional(v.number()),
    isOpen: v.optional(v.boolean()),
    receiptKey: v.optional(v.string()),
  },
  returns: v.id("rooms"),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);

    const trimmedName = args.name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      throw new Error("Room name must be between 2 and 80 characters.");
    }
    const baseCurrency = args.baseCurrency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(baseCurrency)) {
      throw new Error("Base currency must be a valid 3-letter ISO code.");
    }
    if (!Number.isFinite(args.usdToNgnRate) || args.usdToNgnRate <= 0) {
      throw new Error("FX rate must be a positive number.");
    }
    if (args.endsAt <= args.startsAt) {
      throw new Error("End date must be after start date.");
    }

    const maxMembers = args.maxMembers ?? DEFAULT_MAX_MEMBERS;
    if (!Number.isInteger(maxMembers) || maxMembers < 2 || maxMembers > 10) {
      throw new Error("Max members must be an integer between 2 and 10.");
    }

    // Generate a unique 8-char uppercase alphanumeric invite code
    let inviteCode = "";
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = generateInviteCode(8);
      const existing = await ctx.db
        .query("rooms")
        .withIndex("by_invite_code", (q) => q.eq("inviteCode", candidate))
        .unique();
      if (!existing) {
        inviteCode = candidate;
        break;
      }
    }
    if (!inviteCode) {
      throw new Error("Could not generate a unique invite code. Try again.");
    }

    const roomId = await ctx.db.insert("rooms", {
      name: trimmedName,
      inviteCode,
      baseCurrency,
      usdToNgnRate: args.usdToNgnRate,
      startsAt: args.startsAt,
      endsAt: args.endsAt,
      createdBy: user._id,
      maxMembers,
      isOpen: args.isOpen ?? false,
      receiptKey: args.receiptKey ?? generateServerRoomKey(),
    });

    await ctx.db.insert("roomMembers", {
      roomId,
      userId: user._id,
      role: "owner",
      joinedAt: Date.now(),
    });

    await ctx.db.insert("activityLog", {
      roomId,
      actorId: user._id,
      type: "joined",
      message: `${user.name} created the arena`,
    });

    return roomId;
  },
});

export const joinRoom = mutation({
  args: {
    inviteCode: v.string(),
  },
  returns: v.id("rooms"),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const normalizedCode = args.inviteCode.trim().toUpperCase();

    if (!normalizedCode) {
      throw new Error("Please enter an invite code.");
    }

    const room = await ctx.db
      .query("rooms")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", normalizedCode))
      .unique();

    if (!room) {
      throw new Error("No arena found with that invite code.");
    }

    // Idempotent check: already a member
    const existingMembership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", room._id).eq("userId", user._id)
      )
      .unique();

    if (existingMembership) {
      return room._id;
    }

    const members = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .collect();

    const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
    if (members.length >= capacity) {
      throw new Error(`This arena is full (${capacity} players max).`);
    }

    await ctx.db.insert("roomMembers", {
      roomId: room._id,
      userId: user._id,
      role: "member",
      joinedAt: Date.now(),
    });

    await ctx.db.insert("activityLog", {
      roomId: room._id,
      actorId: user._id,
      type: "joined",
      message: `${user.name} entered the arena`,
    });

    // Auto-accept any matching pending invites for this user (by userId or email)
    const pendingInvites = await ctx.db
      .query("roomInvites")
      .withIndex("by_room_and_status", (q) =>
        q.eq("roomId", room._id).eq("status", "pending")
      )
      .collect();
    const userEmailLower = user.email.trim().toLowerCase();
    for (const inv of pendingInvites) {
      if (
        inv.inviteeId === user._id ||
        (userEmailLower && inv.inviteeEmail === userEmailLower)
      ) {
        await ctx.db.patch(inv._id, {
          status: "accepted",
          inviteeId: user._id,
        });
      }
    }

    await expireRemainingInvitesIfFull(
      ctx,
      room._id,
      capacity,
      members.length + 1
    );

    return room._id;
  },
});

export const getRoomPreviewByCode = query({
  args: {
    inviteCode: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedCode = args.inviteCode.trim().toUpperCase();
    if (!normalizedCode) {
      return null;
    }

    const room = await ctx.db
      .query("rooms")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", normalizedCode))
      .unique();

    if (!room) {
      return null;
    }

    const members = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .collect();

    return {
      roomId: room._id,
      name: room.name,
      inviteCode: room.inviteCode,
      baseCurrency: room.baseCurrency,
      usdToNgnRate: room.usdToNgnRate,
      startsAt: room.startsAt,
      endsAt: room.endsAt,
      memberCount: members.length,
      maxMembers: room.maxMembers ?? DEFAULT_MAX_MEMBERS,
    };
  },
});

export const listMyRooms = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    // User sync may still be in flight on first mount
    if (!user) {
      return [];
    }

    const memberships = await ctx.db
      .query("roomMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const results = await Promise.all(
      memberships.map(async (membership) => {
        const room = await ctx.db.get(membership.roomId);
        if (!room) return null;

        const [members, entries] = await Promise.all([
          ctx.db
            .query("roomMembers")
            .withIndex("by_room", (q) => q.eq("roomId", room._id))
            .collect(),
          ctx.db
            .query("entries")
            .withIndex("by_room", (q) => q.eq("roomId", room._id))
            .collect(),
        ]);

        const verifiedTotals = new Map<Id<"users">, number>();
        for (const member of members) {
          verifiedTotals.set(member.userId, 0);
        }

        let myPendingTotalMinor = 0;
        let pendingQueueCount = 0;

        for (const entry of entries) {
          if (entry.status === "verified") {
            verifiedTotals.set(
              entry.userId,
              (verifiedTotals.get(entry.userId) ?? 0) +
                entry.normalizedAmountMinor
            );
          } else if (entry.status === "pending") {
            pendingQueueCount += 1;
            if (entry.userId === user._id) {
              myPendingTotalMinor += entry.normalizedAmountMinor;
            }
          }
        }

        const myVerifiedTotalMinor = verifiedTotals.get(user._id) ?? 0;

        // Rank = 1 + number of members strictly ahead on verified earnings
        let rank = 1;
        for (const [memberUserId, total] of verifiedTotals.entries()) {
          if (memberUserId !== user._id && total > myVerifiedTotalMinor) {
            rank += 1;
          }
        }

        return {
          _id: room._id,
          name: room.name,
          inviteCode: room.inviteCode,
          baseCurrency: room.baseCurrency,
          usdToNgnRate: room.usdToNgnRate,
          startsAt: room.startsAt,
          endsAt: room.endsAt,
          role: membership.role,
          memberCount: members.length,
          maxMembers: room.maxMembers ?? DEFAULT_MAX_MEMBERS,
          myVerifiedTotalMinor,
          myPendingTotalMinor,
          pendingQueueCount,
          rank,
          joinedAt: membership.joinedAt,
        };
      })
    );

    return results
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.joinedAt - a.joinedAt);
  },
});

export const updateFxRate = mutation({
  args: {
    roomId: v.id("rooms"),
    usdToNgnRate: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const membership = await assertRoomMember(ctx, args.roomId, user._id);

    if (membership.role !== "owner") {
      throw new Error("Only the room owner can update the FX rate.");
    }
    if (!Number.isFinite(args.usdToNgnRate) || args.usdToNgnRate <= 0) {
      throw new Error("FX rate must be a positive number.");
    }

    await ctx.db.patch(args.roomId, {
      usdToNgnRate: args.usdToNgnRate,
    });

    return null;
  },
});

export const getRoomDashboard = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const membership = await assertRoomMember(ctx, args.roomId, user._id);

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    const [rawMembers, rawEntriesDesc, verifiedEntriesAsc, rawActivity] =
      await Promise.all([
        ctx.db
          .query("roomMembers")
          .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
          .collect(),
        ctx.db
          .query("entries")
          .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
          .order("desc")
          .collect(),
        ctx.db
          .query("entries")
          .withIndex("by_room_and_earned_at", (q) =>
            q.eq("roomId", args.roomId)
          )
          .order("asc")
          .collect(),
        ctx.db
          .query("activityLog")
          .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
          .order("desc")
          .take(30),
      ]);

    // Collect all referenced user IDs
    const userIdSet = new Set<Id<"users">>();
    for (const m of rawMembers) userIdSet.add(m.userId);
    for (const e of rawEntriesDesc) {
      userIdSet.add(e.userId);
      if (e.reviewedBy) userIdSet.add(e.reviewedBy);
    }
    for (const a of rawActivity) userIdSet.add(a.actorId);

    const userDocs = await Promise.all(
      Array.from(userIdSet).map((id) => ctx.db.get(id))
    );
    const userMap = new Map(
      userDocs
        .filter((doc): doc is NonNullable<typeof doc> => doc !== null)
        .map((doc) => [doc._id, doc])
    );

    // Aggregate per-member verified & pending totals
    const memberStats = new Map<
      Id<"users">,
      { verifiedTotalMinor: number; pendingTotalMinor: number; verifiedCount: number }
    >();
    for (const m of rawMembers) {
      memberStats.set(m.userId, {
        verifiedTotalMinor: 0,
        pendingTotalMinor: 0,
        verifiedCount: 0,
      });
    }

    for (const entry of rawEntriesDesc) {
      const stat = memberStats.get(entry.userId);
      if (!stat) continue;
      if (entry.status === "verified") {
        stat.verifiedTotalMinor += entry.normalizedAmountMinor;
        stat.verifiedCount += 1;
      } else if (entry.status === "pending") {
        stat.pendingTotalMinor += entry.normalizedAmountMinor;
      }
    }

    const sortedBase = rawMembers
      .map((m) => {
        const u = userMap.get(m.userId);
        const stat = memberStats.get(m.userId) ?? {
          verifiedTotalMinor: 0,
          pendingTotalMinor: 0,
          verifiedCount: 0,
        };
        return {
          userId: m.userId,
          name: u?.name ?? "Player",
          avatarUrl: u?.avatarUrl,
          role: m.role,
          joinedAt: m.joinedAt,
          verifiedTotalMinor: stat.verifiedTotalMinor,
          pendingTotalMinor: stat.pendingTotalMinor,
          verifiedCount: stat.verifiedCount,
        };
      })
      .sort((a, b) => {
        if (b.verifiedTotalMinor !== a.verifiedTotalMinor) {
          return b.verifiedTotalMinor - a.verifiedTotalMinor;
        }
        return a.joinedAt - b.joinedAt;
      });

    const topTotal = sortedBase[0]?.verifiedTotalMinor ?? 0;
    const secondTotal = sortedBase[1]?.verifiedTotalMinor ?? 0;

    const members = sortedBase.map((m) => {
      let rank = 1;
      for (const other of sortedBase) {
        if (other.verifiedTotalMinor > m.verifiedTotalMinor) {
          rank += 1;
        }
      }

      const isLeader = rank === 1 && m.verifiedTotalMinor > 0;
      const leadGapMinor = isLeader
        ? m.verifiedTotalMinor - secondTotal
        : m.verifiedTotalMinor - topTotal;

      let lapMultiplier: number | null = null;
      if (isLeader && secondTotal > 0 && m.verifiedTotalMinor > secondTotal) {
        lapMultiplier = Number((m.verifiedTotalMinor / secondTotal).toFixed(1));
      } else if (
        !isLeader &&
        m.verifiedTotalMinor > 0 &&
        topTotal > m.verifiedTotalMinor
      ) {
        lapMultiplier = Number((topTotal / m.verifiedTotalMinor).toFixed(1));
      }

      return {
        ...m,
        rank,
        leadGapMinor,
        lapMultiplier,
      };
    });

    const totalPeersRequired = Math.max(1, rawMembers.length - 1);

    // Load peer reviews for pending entries in this room
    const pendingEntryIds = rawEntriesDesc
      .filter((e) => e.status === "pending")
      .map((e) => e._id);
    const reviewLists = await Promise.all(
      pendingEntryIds.map((entryId) =>
        ctx.db
          .query("entryReviews")
          .withIndex("by_entry", (q) => q.eq("entryId", entryId))
          .collect()
      )
    );
    const reviewsByEntry = new Map(
      pendingEntryIds.map((id, idx) => [id, reviewLists[idx]])
    );

    // Enrich entries
    const entries = rawEntriesDesc.map((entry) => {
      const author = userMap.get(entry.userId);
      const reviewer = entry.reviewedBy
        ? userMap.get(entry.reviewedBy)
        : undefined;
      const reviews = reviewsByEntry.get(entry._id) ?? [];
      const approvedCount = reviews.filter((r) => r.decision === "verify").length;
      const disputedCount = reviews.filter((r) => r.decision === "dispute").length;
      const myReview = reviews.find((r) => r.reviewerId === user._id);

      return {
        _id: entry._id,
        _creationTime: entry._creationTime,
        roomId: entry.roomId,
        userId: entry.userId,
        title: entry.title,
        category: entry.category,
        originalAmountMinor: entry.originalAmountMinor,
        currency: entry.currency,
        normalizedAmountMinor: entry.normalizedAmountMinor,
        fxRateUsed: entry.fxRateUsed,
        earnedAt: entry.earnedAt,
        status: entry.status,
        reviewedAt: entry.reviewedAt,
        disputeReason: entry.disputeReason,
        authorName: author?.name ?? "Unknown",
        authorAvatarUrl: author?.avatarUrl,
        reviewerName: reviewer?.name,
        receiptPurged: !entry.receiptStorageId,
        receiptEncrypted: Boolean(entry.receiptEncrypted),
        receiptPurgedAt: entry.receiptPurgedAt,
        reviewProgress: {
          approvedCount,
          disputedCount,
          totalPeersRequired,
          myDecision: myReview?.decision,
        },
      };
    });

    const pendingQueue = entries.filter((e) => e.status === "pending");

    // Build cumulative race chart series from verified entries ordered by earnedAt asc
    const runningTotals: Record<string, number> = {};
    for (const m of members) {
      runningTotals[m.userId] = 0;
    }

    const byDay = new Map<
      string,
      { date: string; timestamp: number; totals: Record<string, number> }
    >();

    for (const entry of verifiedEntriesAsc) {
      if (entry.status !== "verified") continue;
      if (runningTotals[entry.userId] === undefined) {
        runningTotals[entry.userId] = 0;
      }
      runningTotals[entry.userId] += entry.normalizedAmountMinor;

      const d = new Date(entry.earnedAt);
      const dayKey = `${d.getUTCFullYear()}-${String(
        d.getUTCMonth() + 1
      ).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;

      byDay.set(dayKey, {
        date: dayKey,
        timestamp: entry.earnedAt,
        totals: { ...runningTotals },
      });
    }

    const chartSeries = Array.from(byDay.values());

    const activity = rawActivity.map((item) => ({
      _id: item._id,
      _creationTime: item._creationTime,
      type: item.type,
      message: item.message,
      actorName: userMap.get(item.actorId)?.name ?? "Player",
    }));

    return {
      currentUserId: user._id,
      currentUserRole: membership.role,
      room: {
        _id: room._id,
        name: room.name,
        inviteCode: room.inviteCode,
        baseCurrency: room.baseCurrency,
        usdToNgnRate: room.usdToNgnRate,
        startsAt: room.startsAt,
        endsAt: room.endsAt,
        maxMembers: room.maxMembers ?? DEFAULT_MAX_MEMBERS,
        isOpen: room.isOpen ?? false,
        receiptKey: room.receiptKey,
      },
      members,
      pendingQueue,
      entries,
      chartSeries,
      activity,
    };
  },
});

export const listOpenRooms = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    const allRooms = await ctx.db.query("rooms").order("desc").collect();
    const openCandidates = allRooms.filter((r) => r.isOpen === true);

    const enriched = await Promise.all(
      openCandidates.map(async (room) => {
        const members = await ctx.db
          .query("roomMembers")
          .withIndex("by_room", (q) => q.eq("roomId", room._id))
          .collect();

        const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
        // Automatically unlist once filled
        if (members.length >= capacity) {
          return null;
        }

        const owner = await ctx.db.get(room.createdBy);
        const isMember = user
          ? members.some((m) => m.userId === user._id)
          : false;

        return {
          _id: room._id,
          name: room.name,
          baseCurrency: room.baseCurrency,
          usdToNgnRate: room.usdToNgnRate,
          startsAt: room.startsAt,
          endsAt: room.endsAt,
          memberCount: members.length,
          maxMembers: capacity,
          ownerName: owner?.name ?? "Host",
          ownerUsername: owner?.username,
          isMember,
        };
      })
    );

    return enriched.filter(
      (item): item is NonNullable<typeof item> => item !== null
    );
  },
});

export const joinOpenRoom = mutation({
  args: {
    roomId: v.id("rooms"),
  },
  returns: v.id("rooms"),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }
    if (!room.isOpen) {
      throw new Error("This arena is invite-only.");
    }

    const existingMembership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", room._id).eq("userId", user._id)
      )
      .unique();

    if (existingMembership) {
      return room._id;
    }

    const members = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .collect();

    const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
    if (members.length >= capacity) {
      throw new Error(`This arena is now full (${capacity} players max).`);
    }

    await ctx.db.insert("roomMembers", {
      roomId: room._id,
      userId: user._id,
      role: "member",
      joinedAt: Date.now(),
    });

    await ctx.db.insert("activityLog", {
      roomId: room._id,
      actorId: user._id,
      type: "joined",
      message: `${user.name} joined from Open Arenas`,
    });

    await expireRemainingInvitesIfFull(
      ctx,
      room._id,
      capacity,
      members.length + 1
    );

    return room._id;
  },
});

export const inviteUserByUsername = mutation({
  args: {
    roomId: v.id("rooms"),
    username: v.string(),
  },
  returns: v.object({
    inviteeName: v.string(),
    inviteeUsername: v.string(),
  }),
  handler: async (ctx, args) => {
    const inviter = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, inviter._id);

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    const rawHandle = args.username.trim().replace(/^@+/, "");
    if (!rawHandle) {
      throw new Error("Enter a username to invite.");
    }

    const members = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .collect();
    const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
    const remainingSpots = capacity - members.length;
    if (remainingSpots <= 0) {
      throw new Error(`This arena is already full (${capacity} players max).`);
    }

    const now = Date.now();
    const rawPendingInvites = await ctx.db
      .query("roomInvites")
      .withIndex("by_room_and_status", (q) =>
        q.eq("roomId", room._id).eq("status", "pending")
      )
      .collect();

    const activePendingInvites: Doc<"roomInvites">[] = [];
    for (const inv of rawPendingInvites) {
      if (isInviteActive(inv, now)) {
        activePendingInvites.push(inv);
      } else {
        await ctx.db.patch(inv._id, { status: "expired" });
      }
    }

    if (activePendingInvites.length >= remainingSpots) {
      throw new Error(
        `Pending invite limit reached (${activePendingInvites.length}/${remainingSpots} open ${
          remainingSpots === 1 ? "spot" : "spots"
        }). Revoke an existing invite to send a new one.`
      );
    }

    // Try exact index match first, then case-insensitive fallback
    let target = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", rawHandle))
      .unique();

    if (!target) {
      const lower = rawHandle.toLowerCase();
      const allUsers = await ctx.db.query("users").collect();
      target =
        allUsers.find((u) => u.username?.toLowerCase() === lower) ?? null;
    }

    if (!target) {
      throw new Error(
        `No user with username @${rawHandle} exists on LaPpD. Please recheck the username and try again.`
      );
    }

    if (target._id === inviter._id) {
      throw new Error("You are already in this arena.");
    }

    const alreadyMember = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", room._id).eq("userId", target._id)
      )
      .unique();
    if (alreadyMember) {
      throw new Error(`@${target.username ?? rawHandle} is already in this arena.`);
    }

    const existingInvites = await ctx.db
      .query("roomInvites")
      .withIndex("by_room_and_invitee", (q) =>
        q.eq("roomId", room._id).eq("inviteeId", target._id)
      )
      .collect();

    if (existingInvites.some((inv) => isInviteActive(inv, now))) {
      throw new Error(`An invitation is already pending for @${target.username ?? rawHandle}.`);
    }

    await ctx.db.insert("roomInvites", {
      roomId: room._id,
      inviterId: inviter._id,
      inviteeId: target._id,
      expiresAt: now + INVITE_TTL_MS,
      status: "pending",
    });

    await ctx.db.insert("notifications", {
      userId: target._id,
      type: "invite",
      title: `Arena invite: ${room.name}`,
      body: `${inviter.name} invited you to compete in ${room.name}. Tap to accept.`,
      url: "/dashboard",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(0, internal.pushActions.sendPushToUser, {
      userId: target._id,
      title: `Arena invite: ${room.name}`,
      body: `${inviter.name} invited you to compete in ${room.name}. Tap to accept.`,
      url: "/dashboard",
      tag: `invite-${room._id}`,
    });

    return {
      inviteeName: target.name,
      inviteeUsername: target.username ?? rawHandle,
    };
  },
});

export const inviteByEmail = mutation({
  args: {
    roomId: v.id("rooms"),
    email: v.string(),
  },
  returns: v.object({
    email: v.string(),
    existingUser: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const inviter = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, inviter._id);

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    const normalizedEmail = args.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error("Please enter a valid email address.");
    }

    if (inviter.email && inviter.email.toLowerCase() === normalizedEmail) {
      throw new Error("You are already in this arena.");
    }

    const members = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .collect();
    const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
    const remainingSpots = capacity - members.length;
    if (remainingSpots <= 0) {
      throw new Error(`This arena is already full (${capacity} players max).`);
    }

    const now = Date.now();
    const rawPendingEmailInvites = await ctx.db
      .query("roomInvites")
      .withIndex("by_room_and_status", (q) =>
        q.eq("roomId", room._id).eq("status", "pending")
      )
      .collect();

    const activeEmailPending: Doc<"roomInvites">[] = [];
    for (const inv of rawPendingEmailInvites) {
      if (isInviteActive(inv, now)) {
        activeEmailPending.push(inv);
      } else {
        await ctx.db.patch(inv._id, { status: "expired" });
      }
    }

    if (activeEmailPending.some((inv) => inv.inviteeEmail === normalizedEmail)) {
      throw new Error(`An invitation is already pending for ${normalizedEmail}.`);
    }

    if (activeEmailPending.length >= remainingSpots) {
      throw new Error(
        `Pending invite limit reached (${activeEmailPending.length}/${remainingSpots} open ${
          remainingSpots === 1 ? "spot" : "spots"
        }). Revoke an existing invite to send a new one.`
      );
    }

    // Check if an existing user already has this email
    const allUsers = await ctx.db.query("users").collect();
    const existingTarget = allUsers.find(
      (u) => u.email.trim().toLowerCase() === normalizedEmail
    );

    if (existingTarget) {
      const alreadyMember = await ctx.db
        .query("roomMembers")
        .withIndex("by_room_and_user", (q) =>
          q.eq("roomId", room._id).eq("userId", existingTarget._id)
        )
        .unique();
      if (alreadyMember) {
        throw new Error(`${normalizedEmail} is already in this arena.`);
      }

      if (
        activeEmailPending.some((inv) => inv.inviteeId === existingTarget._id)
      ) {
        throw new Error(
          `An invitation is already pending for ${normalizedEmail}.`
        );
      }
    }

    await ctx.db.insert("roomInvites", {
      roomId: room._id,
      inviterId: inviter._id,
      inviteeId: existingTarget?._id,
      inviteeEmail: normalizedEmail,
      expiresAt: now + INVITE_TTL_MS,
      status: "pending",
    });

    await ctx.scheduler.runAfter(0, internal.emails.sendRoomInviteEmail, {
      to: normalizedEmail,
      inviterName: inviter.name,
      roomName: room.name,
      inviteCode: room.inviteCode,
      baseCurrency: room.baseCurrency,
    });

    return {
      email: normalizedEmail,
      existingUser: Boolean(existingTarget),
    };
  },
});

export const listRoomPendingInvites = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const membership = await assertRoomMember(ctx, args.roomId, user._id);
    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    const [members, pendingInvites] = await Promise.all([
      ctx.db
        .query("roomMembers")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
      ctx.db
        .query("roomInvites")
        .withIndex("by_room_and_status", (q) =>
          q.eq("roomId", args.roomId).eq("status", "pending")
        )
        .order("desc")
        .collect(),
    ]);

    const now = Date.now();
    const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
    const remainingSpots = Math.max(0, capacity - members.length);
    const activeInvites =
      remainingSpots > 0
        ? pendingInvites.filter((inv) => isInviteActive(inv, now))
        : [];

    const enriched = await Promise.all(
      activeInvites.map(async (inv) => {
        const [inviter, invitee] = await Promise.all([
          ctx.db.get(inv.inviterId),
          inv.inviteeId ? ctx.db.get(inv.inviteeId) : Promise.resolve(null),
        ]);

        const canRevoke =
          membership.role === "owner" || inv.inviterId === user._id;

        return {
          _id: inv._id,
          _creationTime: inv._creationTime,
          expiresAt: getInviteExpiresAt(inv),
          inviteeName: invitee?.name,
          inviteeUsername: invitee?.username,
          inviteeEmail: inv.inviteeEmail ?? invitee?.email,
          inviterName: inviter?.name ?? "A member",
          canRevoke,
        };
      })
    );

    return {
      remainingSpots,
      pendingCount: enriched.length,
      invites: enriched,
    };
  },
});

export const revokeInvite = mutation({
  args: {
    inviteId: v.id("roomInvites"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const invite = await ctx.db.get(args.inviteId);
    if (!invite) {
      throw new Error("Invitation not found.");
    }

    const membership = await assertRoomMember(ctx, invite.roomId, user._id);
    if (membership.role !== "owner" && invite.inviterId !== user._id) {
      throw new Error("Only the inviter or room owner can revoke this invite.");
    }

    await ctx.db.delete(invite._id);
    return null;
  },
});

export const listMyInvites = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) return [];

    const now = Date.now();
    const pendingInvites = (
      await ctx.db
        .query("roomInvites")
        .withIndex("by_invitee_and_status", (q) =>
          q.eq("inviteeId", user._id).eq("status", "pending")
        )
        .order("desc")
        .collect()
    ).filter((inv) => isInviteActive(inv, now));

    const enriched = await Promise.all(
      pendingInvites.map(async (invite) => {
        const [room, inviter, members] = await Promise.all([
          ctx.db.get(invite.roomId),
          ctx.db.get(invite.inviterId),
          ctx.db
            .query("roomMembers")
            .withIndex("by_room", (q) => q.eq("roomId", invite.roomId))
            .collect(),
        ]);

        if (!room) return null;
        const maxMembers = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
        if (members.length >= maxMembers) return null;

        return {
          _id: invite._id,
          _creationTime: invite._creationTime,
          expiresAt: getInviteExpiresAt(invite),
          roomId: room._id,
          roomName: room.name,
          baseCurrency: room.baseCurrency,
          startsAt: room.startsAt,
          endsAt: room.endsAt,
          memberCount: members.length,
          maxMembers,
          inviterName: inviter?.name ?? "A player",
          inviterUsername: inviter?.username,
        };
      })
    );

    return enriched.filter(
      (item): item is NonNullable<typeof item> => item !== null
    );
  },
});

export const respondToInvite = mutation({
  args: {
    inviteId: v.id("roomInvites"),
    action: v.union(v.literal("accept"), v.literal("decline")),
  },
  returns: v.union(v.id("rooms"), v.null()),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const invite = await ctx.db.get(args.inviteId);
    if (!invite) {
      throw new Error("Invitation not found.");
    }
    if (invite.inviteeId !== user._id) {
      throw new Error("Forbidden");
    }
    if (invite.status !== "pending") {
      if (invite.status === "expired") {
        throw new Error("This invitation has expired.");
      }
      return args.action === "accept" ? invite.roomId : null;
    }

    if (args.action === "decline") {
      await ctx.db.patch(invite._id, { status: "declined" });
      return null;
    }

    if (!isInviteActive(invite, Date.now())) {
      await ctx.db.patch(invite._id, { status: "expired" });
      throw new Error(
        "This invitation has expired (invitations are valid for 7 days)."
      );
    }

    const room = await ctx.db.get(invite.roomId);
    if (!room) {
      await ctx.db.patch(invite._id, { status: "expired" });
      throw new Error("This arena no longer exists.");
    }

    const existingMembership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", room._id).eq("userId", user._id)
      )
      .unique();

    if (!existingMembership) {
      const members = await ctx.db
        .query("roomMembers")
        .withIndex("by_room", (q) => q.eq("roomId", room._id))
        .collect();
      const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
      if (members.length >= capacity) {
        await ctx.db.patch(invite._id, { status: "expired" });
        throw new Error(`This arena is already full (${capacity} players max).`);
      }

      await ctx.db.insert("roomMembers", {
        roomId: room._id,
        userId: user._id,
        role: "member",
        joinedAt: Date.now(),
      });

      await ctx.db.insert("activityLog", {
        roomId: room._id,
        actorId: user._id,
        type: "joined",
        message: `${user.name} accepted an invitation and entered the arena`,
      });

      await ctx.db.patch(invite._id, { status: "accepted" });
      await expireRemainingInvitesIfFull(
        ctx,
        room._id,
        capacity,
        members.length + 1
      );
      return room._id;
    }

    await ctx.db.patch(invite._id, { status: "accepted" });
    return room._id;
  },
});

export const ensureRoomReceiptKey = mutation({
  args: {
    roomId: v.id("rooms"),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, user._id);

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    if (room.receiptKey) {
      return room.receiptKey;
    }

    const key = generateServerRoomKey();
    await ctx.db.patch(room._id, { receiptKey: key });
    return key;
  },
});

export const kickMember = mutation({
  args: {
    roomId: v.id("rooms"),
    targetUserId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const owner = await getAuthenticatedUser(ctx);
    const ownerMembership = await assertRoomMember(ctx, args.roomId, owner._id);

    if (ownerMembership.role !== "owner") {
      throw new Error("Only the room owner can remove members.");
    }
    if (args.targetUserId === owner._id) {
      throw new Error("You cannot kick yourself. Transfer ownership or delete the room instead.");
    }

    const targetMembership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", args.roomId).eq("userId", args.targetUserId)
      )
      .unique();

    if (!targetMembership) {
      throw new Error("That user is not a member of this arena.");
    }

    const targetUser = await ctx.db.get(args.targetUserId);
    await ctx.db.delete(targetMembership._id);

    // Clean up any invites for that user in this room
    const invites = await ctx.db
      .query("roomInvites")
      .withIndex("by_room_and_invitee", (q) =>
        q.eq("roomId", args.roomId).eq("inviteeId", args.targetUserId)
      )
      .collect();
    await Promise.all(invites.map((inv) => ctx.db.delete(inv._id)));

    await ctx.db.insert("activityLog", {
      roomId: args.roomId,
      actorId: owner._id,
      type: "joined",
      message: `${owner.name} removed ${targetUser?.name ?? "a player"} from the arena`,
    });

    return null;
  },
});

export const transferOwnership = mutation({
  args: {
    roomId: v.id("rooms"),
    newOwnerUserId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const owner = await getAuthenticatedUser(ctx);
    const ownerMembership = await assertRoomMember(ctx, args.roomId, owner._id);

    if (ownerMembership.role !== "owner") {
      throw new Error("Only the room owner can transfer ownership.");
    }
    if (args.newOwnerUserId === owner._id) {
      throw new Error("You are already the owner of this arena.");
    }

    const targetMembership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", args.roomId).eq("userId", args.newOwnerUserId)
      )
      .unique();

    if (!targetMembership) {
      throw new Error("Target user must be a member of this arena.");
    }

    const newOwner = await ctx.db.get(args.newOwnerUserId);

    await Promise.all([
      ctx.db.patch(ownerMembership._id, { role: "member" }),
      ctx.db.patch(targetMembership._id, { role: "owner" }),
      ctx.db.patch(args.roomId, { createdBy: args.newOwnerUserId }),
    ]);

    await ctx.db.insert("activityLog", {
      roomId: args.roomId,
      actorId: owner._id,
      type: "joined",
      message: `${owner.name} transferred arena ownership to ${newOwner?.name ?? "a member"}`,
    });

    return null;
  },
});

export const deleteRoom = mutation({
  args: {
    roomId: v.id("rooms"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const owner = await getAuthenticatedUser(ctx);
    const ownerMembership = await assertRoomMember(ctx, args.roomId, owner._id);

    if (ownerMembership.role !== "owner") {
      throw new Error("Only the room owner can delete this arena.");
    }

    const [entries, members, activity, invites, messages] = await Promise.all([
      ctx.db
        .query("entries")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
      ctx.db
        .query("roomMembers")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
      ctx.db
        .query("activityLog")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
      ctx.db.query("roomInvites").collect(),
      ctx.db
        .query("roomMessages")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
    ]);

    // Delete any remaining encrypted receipt blobs + entry reviews + entries
    for (const entry of entries) {
      if (entry.receiptStorageId) {
        await ctx.storage.delete(entry.receiptStorageId);
      }
      const reviews = await ctx.db
        .query("entryReviews")
        .withIndex("by_entry", (q) => q.eq("entryId", entry._id))
        .collect();
      await Promise.all(reviews.map((r) => ctx.db.delete(r._id)));
      await ctx.db.delete(entry._id);
    }

    const roomInvites = invites.filter((inv) => inv.roomId === args.roomId);
    await Promise.all([
      ...members.map((m) => ctx.db.delete(m._id)),
      ...activity.map((a) => ctx.db.delete(a._id)),
      ...roomInvites.map((inv) => ctx.db.delete(inv._id)),
      ...messages.map((msg) => ctx.db.delete(msg._id)),
    ]);

    await ctx.db.delete(args.roomId);
    return null;
  },
});

export const updateRoomVisibility = mutation({
  args: {
    roomId: v.id("rooms"),
    isOpen: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const owner = await getAuthenticatedUser(ctx);
    const membership = await assertRoomMember(ctx, args.roomId, owner._id);

    if (membership.role !== "owner") {
      throw new Error("Only the room owner can change arena visibility.");
    }

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    if ((room.isOpen ?? false) === args.isOpen) {
      return null;
    }

    await ctx.db.patch(args.roomId, { isOpen: args.isOpen });

    await ctx.db.insert("activityLog", {
      roomId: args.roomId,
      actorId: owner._id,
      type: "joined",
      message: args.isOpen
        ? `${owner.name} switched the arena to Public (visible on Open Arenas)`
        : `${owner.name} switched the arena to Private (invite-only)`,
    });

    return null;
  },
});

export const getGlobalRoomLeaderboard = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    const cappedLimit = Math.min(Math.max(Math.floor(args.limit ?? 10), 1), 100);
    const allRooms = await ctx.db.query("rooms").collect();

    const ranked = await Promise.all(
      allRooms.map(async (room) => {
        const [members, verifiedEntries, owner] = await Promise.all([
          ctx.db
            .query("roomMembers")
            .withIndex("by_room", (q) => q.eq("roomId", room._id))
            .collect(),
          ctx.db
            .query("entries")
            .withIndex("by_room_and_status", (q) =>
              q.eq("roomId", room._id).eq("status", "verified")
            )
            .collect(),
          ctx.db.get(room.createdBy),
        ]);

        let totalBaseMinor = 0;
        for (const entry of verifiedEntries) {
          totalBaseMinor += entry.normalizedAmountMinor;
        }

        const safeRate =
          Number.isFinite(room.usdToNgnRate) && room.usdToNgnRate > 0
            ? room.usdToNgnRate
            : 1;
        const totalUsdMinor =
          room.baseCurrency.toUpperCase() === "USD"
            ? totalBaseMinor
            : Math.round(totalBaseMinor / safeRate);

        const capacity = room.maxMembers ?? DEFAULT_MAX_MEMBERS;
        const isMember = user
          ? members.some((m) => m.userId === user._id)
          : false;

        return {
          _id: room._id,
          name: room.name,
          baseCurrency: room.baseCurrency,
          totalBaseMinor,
          totalUsdMinor,
          verifiedEntryCount: verifiedEntries.length,
          memberCount: members.length,
          maxMembers: capacity,
          isOpen: room.isOpen ?? false,
          isFull: members.length >= capacity,
          isMember,
          ownerName: owner?.name ?? "Host",
          startsAt: room.startsAt,
          endsAt: room.endsAt,
          createdAt: room._creationTime,
        };
      })
    );

    ranked.sort((a, b) => {
      if (b.totalUsdMinor !== a.totalUsdMinor) {
        return b.totalUsdMinor - a.totalUsdMinor;
      }
      if (b.verifiedEntryCount !== a.verifiedEntryCount) {
        return b.verifiedEntryCount - a.verifiedEntryCount;
      }
      return a.createdAt - b.createdAt;
    });

    return ranked.slice(0, cappedLimit).map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  },
});
