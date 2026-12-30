import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthenticatedUser } from "./lib/auth";

/**
 * Formats a full name like "John Doe" into "John D." for privacy.
 * Leaves single-word names or already-abbreviated names untouched.
 */
function abbreviateFullName(raw: string): string {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Player";
  const first = parts[0];
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() ?? "";
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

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
    const rawName =
      args.name?.trim() ||
      identity.name ||
      username ||
      (email ? email.split("@")[0] : "Player");
    const defaultFormattedName = abbreviateFullName(rawName);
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

      // Respect user-edited custom names; only sync default abbreviated name otherwise
      if (!existing.customNameSet && existing.name !== defaultFormattedName) {
        updates.name = defaultFormattedName;
      }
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
      name: defaultFormattedName,
      customNameSet: false,
      username,
      email,
      avatarUrl,
    });
  },
});

export const updateDisplayName = mutation({
  args: {
    name: v.string(),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const trimmed = args.name.trim().replace(/\s+/g, " ");
    if (trimmed.length < 2 || trimmed.length > 40) {
      throw new Error("Display name must be between 2 and 40 characters.");
    }

    await ctx.db.patch(user._id, {
      name: trimmed,
      customNameSet: true,
    });

    return trimmed;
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
