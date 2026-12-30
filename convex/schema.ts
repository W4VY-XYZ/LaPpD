import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const currencyValidator = v.string();
export const entryStatusValidator = v.union(
  v.literal("pending"),
  v.literal("verified"),
  v.literal("disputed")
);

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    customNameSet: v.optional(v.boolean()),
    username: v.optional(v.string()),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_username", ["username"]),

  rooms: defineTable({
    name: v.string(),
    inviteCode: v.string(),
    baseCurrency: currencyValidator,
    usdToNgnRate: v.number(),
    startsAt: v.number(),
    endsAt: v.number(),
    createdBy: v.id("users"),
    maxMembers: v.optional(v.number()),
    isOpen: v.optional(v.boolean()),
    receiptKey: v.optional(v.string()),
  }).index("by_invite_code", ["inviteCode"]),

  roomMembers: defineTable({
    roomId: v.id("rooms"),
    userId: v.id("users"),
    role: v.union(v.literal("owner"), v.literal("member")),
    joinedAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_user", ["userId"])
    .index("by_room_and_user", ["roomId", "userId"]),

  entries: defineTable({
    roomId: v.id("rooms"),
    userId: v.id("users"),
    title: v.string(),
    category: v.string(),
    originalAmountMinor: v.number(),
    currency: currencyValidator,
    normalizedAmountMinor: v.number(),
    fxRateUsed: v.number(),
    earnedAt: v.number(),
    receiptStorageId: v.optional(v.id("_storage")),
    receiptEncrypted: v.optional(v.boolean()),
    receiptPurgedAt: v.optional(v.number()),
    status: entryStatusValidator,
    reviewedBy: v.optional(v.id("users")),
    reviewedAt: v.optional(v.number()),
    disputeReason: v.optional(v.string()),
  })
    .index("by_room", ["roomId"])
    .index("by_room_and_status", ["roomId", "status"])
    .index("by_room_and_user", ["roomId", "userId"])
    .index("by_room_and_earned_at", ["roomId", "earnedAt"]),

  activityLog: defineTable({
    roomId: v.id("rooms"),
    actorId: v.id("users"),
    entryId: v.optional(v.id("entries")),
    type: v.union(
      v.literal("joined"),
      v.literal("logged"),
      v.literal("verified"),
      v.literal("disputed"),
      v.literal("overtake")
    ),
    message: v.string(),
  }).index("by_room", ["roomId"]),

  roomInvites: defineTable({
    roomId: v.id("rooms"),
    inviterId: v.id("users"),
    inviteeId: v.optional(v.id("users")),
    inviteeEmail: v.optional(v.string()),
    expiresAt: v.optional(v.number()),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("declined"),
      v.literal("expired")
    ),
  })
    .index("by_invitee_and_status", ["inviteeId", "status"])
    .index("by_room_and_invitee", ["roomId", "inviteeId"])
    .index("by_room_and_status", ["roomId", "status"]),

  entryReviews: defineTable({
    entryId: v.id("entries"),
    roomId: v.id("rooms"),
    reviewerId: v.id("users"),
    decision: v.union(v.literal("verify"), v.literal("dispute")),
    disputeReason: v.optional(v.string()),
  })
    .index("by_entry", ["entryId"])
    .index("by_entry_and_user", ["entryId", "reviewerId"]),

  pushSubscriptions: defineTable({
    userId: v.id("users"),
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
    userAgent: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_endpoint", ["endpoint"]),

  notifications: defineTable({
    userId: v.id("users"),
    type: v.union(
      v.literal("overtake"),
      v.literal("entry"),
      v.literal("dispute"),
      v.literal("invite"),
      v.literal("chat")
    ),
    title: v.string(),
    body: v.string(),
    url: v.string(),
    readAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId", "createdAt"])
    .index("by_user_unread", ["userId", "readAt"]),

  roomMessages: defineTable({
    roomId: v.id("rooms"),
    userId: v.id("users"),
    body: v.string(),
    replyToId: v.optional(v.id("roomMessages")),
    replyToAuthorName: v.optional(v.string()),
    replyToSnippet: v.optional(v.string()),
    readBy: v.array(v.id("users")),
    allReadAt: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
  }).index("by_room", ["roomId"]),
});
