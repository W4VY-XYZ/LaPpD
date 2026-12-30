import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const syncUser = mutation({
  args: {
    name: v.optional(v.string()),
    username: v.optional(v.string()),
    email: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }

    const clerkId = identity.subject;
    const email = args.email?.trim() || identity.email || "";
    const username = args.username?.trim() || identity.nickname || undefined;
    const name =
      args.name?.trim() ||
      identity.name ||
      username ||
      (email ? email.split("@")[0] : "Player");
    const avatarUrl =
      args.avatarUrl?.trim() || identity.pictureUrl || undefined;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();

    if (existing) {
      const updates: {
        name?: string;
        username?: string;
        email?: string;
        avatarUrl?: string;
      } = {};

      if (existing.name !== name) updates.name = name;
      if (existing.username !== username) updates.username = username;
      if (existing.email !== email) updates.email = email;
      if (existing.avatarUrl !== avatarUrl) updates.avatarUrl = avatarUrl;

      if (Object.keys(updates).length > 0) {
        await ctx.db.patch(existing._id, updates);
      }
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId,
      name,
      username,
      email,
      avatarUrl,
    });
  },
});

export const current = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});
