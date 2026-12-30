import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const syncUser = mutation({
  args: {},
  returns: v.id("users"),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }

    const clerkId = identity.subject;
    const email = identity.email ?? "";
    const name =
      identity.name ??
      identity.nickname ??
      (email ? email.split("@")[0] : "Player");
    const avatarUrl = identity.pictureUrl;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();

    if (existing) {
      const updates: {
        name?: string;
        email?: string;
        avatarUrl?: string;
      } = {};

      if (existing.name !== name) updates.name = name;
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
