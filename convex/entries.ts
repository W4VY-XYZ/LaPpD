import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalQuery, mutation, query } from "./_generated/server";
import { assertRoomMember, getAuthenticatedUser } from "./lib/auth";
import { currencyValidator } from "./schema";

const ALLOWED_CATEGORIES = new Set([
  "freelance",
  "saas",
  "design",
  "content",
  "consulting",
  "other",
]);

// 2 MB image cap + small AES-256-GCM encryption overhead
const MAX_RECEIPT_BYTES = 2 * 1024 * 1024 + 4096;

interface OvertakeCopy {
  headline: string;
  body: string;
}

const OVERTAKE_TEMPLATES: Array<
  (p: { handle: string; amount: string; gap: string; room: string }) => OvertakeCopy
> = [
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} just lapped you, lock tf in!`,
    body: `${handle} dropped ${amount} in ${room} and blew right past you by ${gap}. Time to wake up.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Wake up — ${handle} just flew past you`,
    body: `While you were chilling, ${handle} verified ${amount} and cleared you by ${gap} in ${room}.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} left you in the rearview`,
    body: `${handle} just logged ${amount} in ${room}. You are now trailing by ${gap}. Answer back.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `You just got lapped by ${handle}`,
    body: `Not looking good. ${handle} put ${amount} on the board in ${room} and pulled ${gap} ahead of you.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Stop scrolling — ${handle} just passed you`,
    body: `${handle} stacked ${amount} in ${room} and moved ${gap} ahead. Are you gonna let that slide?`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} just cooked you in ${room}`,
    body: `A verified ${amount} receipt from ${handle} just knocked you down a spot by ${gap}. Lock in.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Mirror check: ${handle} is ahead of you now`,
    body: `${handle} clocked ${amount} in ${room} and opened a ${gap} gap on you. Get back to work.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} just ran your pocket on the scoreboard`,
    body: `${amount} verified for ${handle} in ${room}. You are down ${gap} now — time to ship something.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Lapped in broad daylight by ${handle}`,
    body: `${handle} just cleared ${amount} in ${room} and jumped ${gap} ahead of you. No excuses.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `You are slipping — ${handle} just took your spot`,
    body: `${handle} verified ${amount} in ${room} and now leads you by ${gap}. Respond with a receipt.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} just put belt to scoreboard`,
    body: `Verified ${amount} from ${handle} in ${room}. You are staring at a ${gap} deficit now.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Cold overtake from ${handle} in ${room}`,
    body: `${handle} silently dropped ${amount} and passed you by ${gap}. Time to lock tf in.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} is not playing with you`,
    body: `${amount} just hit verified for ${handle} in ${room}, putting you ${gap} behind. Your turn.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `You just lost your lane to ${handle}`,
    body: `${handle} logged ${amount} in ${room} and sped ${gap} past you. Close the gap.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Receipt verified, ego bruised — ${handle} passed you`,
    body: `${handle} added ${amount} in ${room} and now sits ${gap} above you on the board.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} just hit the gas in ${room}`,
    body: `With ${amount} verified, ${handle} just overtook you by ${gap}. Do not get lapped twice.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Tough scene: ${handle} just passed you`,
    body: `${handle} verified ${amount} in ${room} and leads you by ${gap}. Send an invoice today.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `${handle} just made you look stationary`,
    body: `${amount} verified for ${handle} in ${room} — you are now trailing by ${gap}. Lock in.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Standings update: ${handle} just cleared you`,
    body: `${handle} banked ${amount} in ${room} and moved ${gap} ahead of you. Answer with proof.`,
  }),
  ({ handle, amount, gap, room }) => ({
    headline: `Clock is ticking — ${handle} just lapped you`,
    body: `${handle} verified ${amount} in ${room} and put ${gap} between you two. Go get a bag.`,
  }),
];

function pickOvertakeCopy(params: {
  handle: string;
  amount: string;
  gap: string;
  room: string;
}): OvertakeCopy {
  const index = Math.floor(Math.random() * OVERTAKE_TEMPLATES.length);
  return OVERTAKE_TEMPLATES[index](params);
}

function computeNormalizedAmount(
  originalAmountMinor: number,
  entryCurrency: string,
  baseCurrency: string,
  roomRatePerUsd: number,
  fxRateOverride?: number
): { normalizedAmountMinor: number; fxRateUsed: number } {
  const from = entryCurrency.toUpperCase();
  const to = baseCurrency.toUpperCase();

  if (from === to) {
    return {
      normalizedAmountMinor: originalAmountMinor,
      fxRateUsed: 1,
    };
  }

  if (
    fxRateOverride !== undefined &&
    Number.isFinite(fxRateOverride) &&
    fxRateOverride > 0
  ) {
    return {
      normalizedAmountMinor: Math.round(originalAmountMinor * fxRateOverride),
      fxRateUsed: fxRateOverride,
    };
  }

  if (from === "USD") {
    return {
      normalizedAmountMinor: Math.round(originalAmountMinor * roomRatePerUsd),
      fxRateUsed: roomRatePerUsd,
    };
  }

  if (to === "USD") {
    return {
      normalizedAmountMinor: Math.round(originalAmountMinor / roomRatePerUsd),
      fxRateUsed: roomRatePerUsd,
    };
  }

  return {
    normalizedAmountMinor: Math.round(originalAmountMinor * roomRatePerUsd),
    fxRateUsed: roomRatePerUsd,
  };
}

function formatMinorForLog(amountMinor: number, currency: string): string {
  const major = amountMinor / 100;
  const code = currency.toUpperCase();
  try {
    const hasCents = Math.abs(amountMinor) % 100 !== 0;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: hasCents ? 2 : 0,
    }).format(major);
  } catch {
    return `${code} ${major.toFixed(2)}`;
  }
}

async function computeVerifiedTotals(
  ctx: MutationCtx,
  roomId: Id<"rooms">
): Promise<Map<Id<"users">, number>> {
  const verifiedEntries = await ctx.db
    .query("entries")
    .withIndex("by_room_and_status", (q) =>
      q.eq("roomId", roomId).eq("status", "verified")
    )
    .collect();

  const totals = new Map<Id<"users">, number>();
  for (const entry of verifiedEntries) {
    totals.set(
      entry.userId,
      (totals.get(entry.userId) ?? 0) + entry.normalizedAmountMinor
    );
  }
  return totals;
}

export const generateReceiptUploadUrl = mutation({
  args: {
    roomId: v.id("rooms"),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, user._id);
    return await ctx.storage.generateUploadUrl();
  },
});

export const createEntry = mutation({
  args: {
    roomId: v.id("rooms"),
    title: v.string(),
    category: v.string(),
    originalAmountMinor: v.number(),
    currency: currencyValidator,
    fxRateOverride: v.optional(v.number()),
    earnedAt: v.number(),
    receiptStorageId: v.id("_storage"),
    receiptEncrypted: v.optional(v.boolean()),
  },
  returns: v.id("entries"),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, user._id);

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    const title = args.title.trim();
    if (title.length < 2 || title.length > 120) {
      throw new Error("Title must be between 2 and 120 characters.");
    }

    const category = args.category.trim().toLowerCase();
    if (!ALLOWED_CATEGORIES.has(category)) {
      throw new Error("Invalid category selected.");
    }

    if (
      !Number.isInteger(args.originalAmountMinor) ||
      args.originalAmountMinor <= 0
    ) {
      throw new Error("Amount must be a positive integer in minor units.");
    }

    if (!Number.isFinite(args.earnedAt) || args.earnedAt <= 0) {
      throw new Error("Invalid earned date.");
    }

    const metadata = await ctx.db.system.get(args.receiptStorageId);
    if (!metadata) {
      throw new Error("Uploaded receipt could not be found.");
    }
    if (metadata.size > MAX_RECEIPT_BYTES) {
      await ctx.storage.delete(args.receiptStorageId);
      throw new Error("Receipt image exceeds the 2 MB maximum size limit.");
    }

    const entryCurrency = args.currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(entryCurrency)) {
      throw new Error("Currency must be a valid 3-letter ISO code.");
    }

    const { normalizedAmountMinor, fxRateUsed } = computeNormalizedAmount(
      args.originalAmountMinor,
      entryCurrency,
      room.baseCurrency,
      room.usdToNgnRate,
      args.fxRateOverride
    );

    const entryId = await ctx.db.insert("entries", {
      roomId: args.roomId,
      userId: user._id,
      title,
      category,
      originalAmountMinor: args.originalAmountMinor,
      currency: entryCurrency,
      normalizedAmountMinor,
      fxRateUsed,
      earnedAt: args.earnedAt,
      receiptStorageId: args.receiptStorageId,
      receiptEncrypted: args.receiptEncrypted ?? false,
      status: "pending",
    });

    await ctx.db.insert("activityLog", {
      roomId: args.roomId,
      actorId: user._id,
      entryId,
      type: "logged",
      message: `${user.name} logged ${formatMinorForLog(
        normalizedAmountMinor,
        room.baseCurrency
      )} for "${title}" (pending verification)`,
    });

    // Notify room peers via Web Push so they can verify or call cap quickly
    const peers = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();
    const formattedAmount = formatMinorForLog(
      normalizedAmountMinor,
      room.baseCurrency
    );
    for (const peer of peers) {
      if (peer.userId === user._id) continue;
      const notifTitle = `New receipt in ${room.name}`;
      const notifBody = `${user.name} logged ${formattedAmount} for "${title}". Verify it or call cap.`;
      await ctx.db.insert("notifications", {
        userId: peer.userId,
        type: "entry",
        title: notifTitle,
        body: notifBody,
        url: `/room/${room._id}`,
        createdAt: Date.now(),
      });
      await ctx.scheduler.runAfter(0, internal.pushActions.sendPushToUser, {
        userId: peer.userId,
        title: notifTitle,
        body: notifBody,
        url: `/room/${room._id}`,
        tag: `entry-${entryId}`,
      });
    }

    return entryId;
  },
});

export const reviewEntry = mutation({
  args: {
    entryId: v.id("entries"),
    action: v.union(v.literal("verify"), v.literal("dispute")),
    disputeReason: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const reviewer = await getAuthenticatedUser(ctx);
    const entry = await ctx.db.get(args.entryId);
    if (!entry) {
      throw new Error("Entry not found.");
    }

    await assertRoomMember(ctx, entry.roomId, reviewer._id);

    if (reviewer._id === entry.userId) {
      throw new Error("You cannot verify or dispute your own entry.");
    }

    if (entry.status !== "pending") {
      throw new Error("This entry has already been finalized.");
    }

    const room = await ctx.db.get(entry.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    const trimmedReason =
      args.action === "dispute" ? (args.disputeReason ?? "").trim() : undefined;
    if (args.action === "dispute" && (!trimmedReason || trimmedReason.length < 3)) {
      throw new Error(
        "Please provide a dispute reason of at least 3 characters."
      );
    }

    const existingVote = await ctx.db
      .query("entryReviews")
      .withIndex("by_entry_and_user", (q) =>
        q.eq("entryId", entry._id).eq("reviewerId", reviewer._id)
      )
      .unique();

    if (existingVote) {
      throw new Error("You have already reviewed this entry.");
    }

    await ctx.db.insert("entryReviews", {
      entryId: entry._id,
      roomId: entry.roomId,
      reviewerId: reviewer._id,
      decision: args.action,
      disputeReason: trimmedReason,
    });

    const [roomMembers, allReviews, author] = await Promise.all([
      ctx.db
        .query("roomMembers")
        .withIndex("by_room", (q) => q.eq("roomId", entry.roomId))
        .collect(),
      ctx.db
        .query("entryReviews")
        .withIndex("by_entry", (q) => q.eq("entryId", entry._id))
        .collect(),
      ctx.db.get(entry.userId),
    ]);

    const authorName = author?.name ?? "A player";
    const peersRequired = Math.max(1, roomMembers.length - 1);

    // Wait until every peer in the room has reviewed before finalizing & purging receipt
    if (allReviews.length < peersRequired) {
      await ctx.db.insert("activityLog", {
        roomId: entry.roomId,
        actorId: reviewer._id,
        entryId: entry._id,
        type: args.action === "verify" ? "verified" : "disputed",
        message: `${reviewer.name} ${
          args.action === "verify" ? "approved" : "called cap on"
        } ${authorName}'s "${entry.title}" (${allReviews.length}/${peersRequired} peers reviewed)`,
      });
      return null;
    }

    // All peers have now reviewed — immediately delete the receipt file from server storage
    const storageIdToDelete = entry.receiptStorageId;
    if (storageIdToDelete) {
      await ctx.storage.delete(storageIdToDelete);
    }

    const approvals = allReviews.filter((r) => r.decision === "verify");
    const disputes = allReviews.filter((r) => r.decision === "dispute");

    // Majority wins; 50/50 ties default to disputed to protect scoreboard integrity
    if (approvals.length > disputes.length) {
      const totalsBefore = await computeVerifiedTotals(ctx, entry.roomId);
      const authorTotalBefore = totalsBefore.get(entry.userId) ?? 0;

      // Determine previous #1 leader before updating
      let prevLeaderId: Id<"users"> | null = null;
      let prevLeaderTotal = 0;
      for (const [uid, tot] of totalsBefore.entries()) {
        if (tot > prevLeaderTotal) {
          prevLeaderTotal = tot;
          prevLeaderId = uid;
        }
      }

      await ctx.db.patch(entry._id, {
        status: "verified",
        reviewedBy: reviewer._id,
        reviewedAt: Date.now(),
        disputeReason: undefined,
        receiptStorageId: undefined,
        receiptPurgedAt: Date.now(),
      });

      const entryAmountFormatted = formatMinorForLog(
        entry.normalizedAmountMinor,
        room.baseCurrency
      );

      const voteSummary =
        peersRequired > 1
          ? ` (${approvals.length}-${disputes.length} majority)`
          : "";

      await ctx.db.insert("activityLog", {
        roomId: entry.roomId,
        actorId: reviewer._id,
        entryId: entry._id,
        type: "verified",
        message: `${authorName}'s ${entryAmountFormatted} entry "${entry.title}" was verified${voteSummary}`,
      });

      const authorTotalAfter = authorTotalBefore + entry.normalizedAmountMinor;
      const authorHandle = author?.username
        ? `@${author.username}`
        : authorName;

      // Notify EVERY room member whom the author just passed (lapped)
      for (const member of roomMembers) {
        if (member.userId === entry.userId) continue;
        const victimTotal = totalsBefore.get(member.userId) ?? 0;
        // Author was behind or tied with this member (who had > 0), and is now strictly ahead
        if (
          victimTotal > 0 &&
          authorTotalBefore <= victimTotal &&
          authorTotalAfter > victimTotal
        ) {
          const victimDoc = await ctx.db.get(member.userId);
          const gapMinor = authorTotalAfter - victimTotal;
          const gapFormatted = formatMinorForLog(gapMinor, room.baseCurrency);
          const tookFirstPlace =
            member.userId === prevLeaderId && authorTotalAfter > prevLeaderTotal;

          const copy = pickOvertakeCopy({
            handle: authorHandle,
            amount: entryAmountFormatted,
            gap: gapFormatted,
            room: room.name,
          });

          await ctx.db.insert("activityLog", {
            roomId: entry.roomId,
            actorId: entry.userId,
            entryId: entry._id,
            type: "overtake",
            message: `${authorHandle} just lapped ${
              victimDoc?.name ?? "a rival"
            } by ${gapFormatted}`,
          });

          if (victimDoc?.email) {
            await ctx.scheduler.runAfter(0, internal.emails.sendOvertakeEmail, {
              to: victimDoc.email,
              recipientName: victimDoc.name,
              newLeaderName: authorName,
              newLeaderHandle: authorHandle,
              entryAmountFormatted,
              gapFormatted,
              roomName: room.name,
              roomId: room._id,
              headline: copy.headline,
              banterLine: copy.body,
              tookFirstPlace,
            });
          }

          await ctx.db.insert("notifications", {
            userId: member.userId,
            type: "overtake",
            title: copy.headline,
            body: copy.body,
            url: `/room/${room._id}`,
            createdAt: Date.now(),
          });

          await ctx.scheduler.runAfter(0, internal.pushActions.sendPushToUser, {
            userId: member.userId,
            title: copy.headline,
            body: copy.body,
            url: `/room/${room._id}`,
            tag: `overtake-${room._id}-${entry._id}`,
          });
        }
      }

      return null;
    }

    // Majority called cap OR 50/50 tie -> mark disputed & notify author
    const isTie = approvals.length === disputes.length;
    const rawReasons = disputes
      .map((d) => d.disputeReason)
      .filter((r): r is string => Boolean(r))
      .join(" | ");
    const finalReason = isTie
      ? `Split vote (${approvals.length}-${disputes.length} tie) — re-submit with clearer proof${
          rawReasons ? `: ${rawReasons}` : ""
        }`
      : rawReasons || trimmedReason || "Disputed by peer majority";

    await ctx.db.patch(entry._id, {
      status: "disputed",
      reviewedBy: reviewer._id,
      reviewedAt: Date.now(),
      disputeReason: finalReason,
      receiptStorageId: undefined,
      receiptPurgedAt: Date.now(),
    });

    await ctx.db.insert("activityLog", {
      roomId: entry.roomId,
      actorId: reviewer._id,
      entryId: entry._id,
      type: "disputed",
      message: `${authorName}'s "${entry.title}" was disputed (${approvals.length} approved, ${disputes.length} called cap): ${finalReason}`,
    });

    if (author?.email) {
      await ctx.scheduler.runAfter(0, internal.emails.sendDisputeEmail, {
        to: author.email,
        recipientName: author.name,
        reviewerName: isTie ? "Arena peers (split vote)" : reviewer.name,
        entryTitle: entry.title,
        entryAmountFormatted: formatMinorForLog(
          entry.normalizedAmountMinor,
          room.baseCurrency
        ),
        disputeReason: finalReason,
        roomName: room.name,
        roomId: room._id,
      });
    }

    const disputeTitle = `Cap called on "${entry.title}"`;
    const disputeBody = `${
      isTie ? "Split vote" : reviewer.name
    } disputed your entry in ${room.name}: ${finalReason}`;

    await ctx.db.insert("notifications", {
      userId: entry.userId,
      type: "dispute",
      title: disputeTitle,
      body: disputeBody,
      url: `/room/${room._id}`,
      createdAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.pushActions.sendPushToUser, {
      userId: entry.userId,
      title: disputeTitle,
      body: disputeBody,
      url: `/room/${room._id}`,
      tag: `dispute-${entry._id}`,
    });

    return null;
  },
});

export const deleteEntry = mutation({
  args: {
    entryId: v.id("entries"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const entry = await ctx.db.get(args.entryId);
    if (!entry) {
      throw new Error("Entry not found.");
    }

    await assertRoomMember(ctx, entry.roomId, user._id);

    if (entry.userId !== user._id) {
      throw new Error("Only the entry author can delete this entry.");
    }

    if (entry.status !== "pending" && entry.status !== "disputed") {
      throw new Error("Verified entries cannot be deleted.");
    }

    if (entry.receiptStorageId) {
      await ctx.storage.delete(entry.receiptStorageId);
    }

    const reviews = await ctx.db
      .query("entryReviews")
      .withIndex("by_entry", (q) => q.eq("entryId", entry._id))
      .collect();
    await Promise.all(reviews.map((r) => ctx.db.delete(r._id)));

    await ctx.db.delete(entry._id);

    return null;
  },
});

export const getAuthorizedReceiptStorageId = internalQuery({
  args: {
    entryId: v.id("entries"),
    clerkId: v.string(),
  },
  returns: v.union(v.id("_storage"), v.null()),
  handler: async (ctx, args) => {
    const entry = await ctx.db.get(args.entryId);
    if (!entry) {
      return null;
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (!user) {
      return null;
    }

    const membership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", entry.roomId).eq("userId", user._id)
      )
      .unique();

    if (!membership) {
      return null;
    }

    return entry.receiptStorageId ?? null;
  },
});

export const listRoomEntries = query({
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

    const rawEntries = await ctx.db
      .query("entries")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .order("desc")
      .collect();

    const userIds = new Set<Id<"users">>();
    for (const entry of rawEntries) {
      userIds.add(entry.userId);
      if (entry.reviewedBy) {
        userIds.add(entry.reviewedBy);
      }
    }

    const userDocs = await Promise.all(
      Array.from(userIds).map((id) => ctx.db.get(id))
    );
    const userMap = new Map(
      userDocs
        .filter((doc): doc is NonNullable<typeof doc> => doc !== null)
        .map((doc) => [doc._id, doc])
    );

    const entries = rawEntries.map((entry) => {
      const author = userMap.get(entry.userId);
      const reviewer = entry.reviewedBy
        ? userMap.get(entry.reviewedBy)
        : undefined;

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
      };
    });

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
      },
      entries,
    };
  },
});
