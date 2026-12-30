import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import { assertRoomMember, getAuthenticatedUser } from "./lib/auth";

const EXPIRE_AFTER_ALL_READ_MS = 24 * 60 * 60 * 1000; // 24 hours after everyone reads it
const MAX_MESSAGE_LENGTH = 1000;

export const listRoomMessages = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, user._id);

    const [members, rawMessages] = await Promise.all([
      ctx.db
        .query("roomMembers")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
      ctx.db
        .query("roomMessages")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .order("asc")
        .collect(),
    ]);

    const now = Date.now();
    const activeMessages = rawMessages.filter(
      (m) => !m.expiresAt || m.expiresAt > now
    );

    const userIds = new Set<Id<"users">>();
    for (const m of activeMessages) {
      userIds.add(m.userId);
    }
    const userDocs = await Promise.all(
      Array.from(userIds).map((id) => ctx.db.get(id))
    );
    const userMap = new Map(
      userDocs
        .filter((d): d is NonNullable<typeof d> => d !== null)
        .map((d) => [d._id, d])
    );

    const totalMembers = members.length;

    return {
      currentUserId: user._id,
      totalMembers,
      messages: activeMessages.map((msg) => {
        const author = userMap.get(msg.userId);
        return {
          _id: msg._id,
          _creationTime: msg._creationTime,
          userId: msg.userId,
          authorName: author?.name ?? "Player",
          authorUsername: author?.username,
          authorAvatarUrl: author?.avatarUrl,
          body: msg.body,
          replyToId: msg.replyToId,
          replyToAuthorName: msg.replyToAuthorName,
          replyToSnippet: msg.replyToSnippet,
          readCount: msg.readBy.length,
          allReadAt: msg.allReadAt,
          expiresAt: msg.expiresAt,
          hasRead: msg.readBy.includes(user._id),
        };
      }),
    };
  },
});

export const sendMessage = mutation({
  args: {
    roomId: v.id("rooms"),
    body: v.string(),
    replyToId: v.optional(v.id("roomMessages")),
  },
  returns: v.id("roomMessages"),
  handler: async (ctx, args) => {
    const sender = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, sender._id);

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Arena not found.");
    }

    const trimmed = args.body.trim();
    if (!trimmed) {
      throw new Error("Message cannot be empty.");
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      throw new Error(`Message must be ${MAX_MESSAGE_LENGTH} characters or less.`);
    }

    let replyToAuthorName: string | undefined;
    let replyToSnippet: string | undefined;
    let replyTargetUserId: Id<"users"> | undefined;

    if (args.replyToId) {
      const targetMsg = await ctx.db.get(args.replyToId);
      if (targetMsg && targetMsg.roomId === args.roomId) {
        const targetAuthor = await ctx.db.get(targetMsg.userId);
        replyTargetUserId = targetMsg.userId;
        replyToAuthorName = targetAuthor?.username
          ? `@${targetAuthor.username}`
          : targetAuthor?.name ?? "Player";
        replyToSnippet =
          targetMsg.body.length > 90
            ? `${targetMsg.body.slice(0, 87)}...`
            : targetMsg.body;
      }
    }

    const members = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    const now = Date.now();
    // If sender is the only member currently in the room, everyone has already read it -> 24h timer starts now
    const allHaveRead = members.length <= 1;
    const allReadAt = allHaveRead ? now : undefined;
    const expiresAt = allHaveRead ? now + EXPIRE_AFTER_ALL_READ_MS : undefined;

    const messageId = await ctx.db.insert("roomMessages", {
      roomId: args.roomId,
      userId: sender._id,
      body: trimmed,
      replyToId: args.replyToId,
      replyToAuthorName,
      replyToSnippet,
      readBy: [sender._id],
      allReadAt,
      expiresAt,
    });

    if (allHaveRead) {
      await ctx.scheduler.runAfter(
        EXPIRE_AFTER_ALL_READ_MS,
        internal.chat.purgeMessage,
        { messageId }
      );
    }

    const senderLabel = sender.username ? `@${sender.username}` : sender.name;
    const snippet =
      trimmed.length > 110 ? `${trimmed.slice(0, 107)}...` : trimmed;

    // Notify all other room members (in-app notification center + Web Push)
    for (const member of members) {
      if (member.userId === sender._id) continue;
      const isDirectReply = replyTargetUserId === member.userId;
      const title = isDirectReply
        ? `${senderLabel} replied to you in ${room.name}`
        : `${senderLabel} in ${room.name}`;

      await ctx.db.insert("notifications", {
        userId: member.userId,
        type: "chat",
        title,
        body: snippet,
        url: `/room/${room._id}?tab=chat`,
        createdAt: now,
      });

      await ctx.scheduler.runAfter(0, internal.pushActions.sendPushToUser, {
        userId: member.userId,
        title,
        body: snippet,
        url: `/room/${room._id}?tab=chat`,
        tag: `chat-${room._id}`,
      });
    }

    return messageId;
  },
});

export const markRoomMessagesRead = mutation({
  args: {
    roomId: v.id("rooms"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    await assertRoomMember(ctx, args.roomId, user._id);

    const [members, messages] = await Promise.all([
      ctx.db
        .query("roomMembers")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
      ctx.db
        .query("roomMessages")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .collect(),
    ]);

    const memberIdSet = new Set(members.map((m) => m.userId));
    const now = Date.now();

    for (const msg of messages) {
      if (msg.readBy.includes(user._id)) continue;

      const updatedReadBy = [...msg.readBy, user._id];
      const patch: {
        readBy: Id<"users">[];
        allReadAt?: number;
        expiresAt?: number;
      } = { readBy: updatedReadBy };

      // Check if every current room member has now read this message
      const everyoneRead = Array.from(memberIdSet).every((mid) =>
        updatedReadBy.includes(mid)
      );

      if (everyoneRead && !msg.allReadAt) {
        patch.allReadAt = now;
        patch.expiresAt = now + EXPIRE_AFTER_ALL_READ_MS;
        await ctx.scheduler.runAfter(
          EXPIRE_AFTER_ALL_READ_MS,
          internal.chat.purgeMessage,
          { messageId: msg._id }
        );
      }

      await ctx.db.patch(msg._id, patch);
    }

    return null;
  },
});

export const purgeMessage = internalMutation({
  args: {
    messageId: v.id("roomMessages"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const msg = await ctx.db.get(args.messageId);
    if (!msg) return null;
    if (msg.expiresAt && msg.expiresAt <= Date.now()) {
      await ctx.db.delete(msg._id);
    }
    return null;
  },
});
