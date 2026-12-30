"use node";

import * as webpush from "web-push";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

export const sendPushToUser = internalAction({
  args: {
    userId: v.id("users"),
    title: v.string(),
    body: v.string(),
    url: v.optional(v.string()),
    tag: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || "mailto:hello@w4vy.xyz";

    if (!publicKey || !privateKey) {
      return null;
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    const subscriptions = await ctx.runQuery(
      internal.push.getSubscriptionsForUser,
      { userId: args.userId }
    );

    if (subscriptions.length === 0) {
      return null;
    }

    const payload = JSON.stringify({
      title: args.title,
      body: args.body,
      url: args.url ?? "/dashboard",
      tag: args.tag ?? "lappd-notification",
    });

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            payload
          );
        } catch (err) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          // 404 or 410 means the subscription is expired/revoked — prune it
          if (statusCode === 404 || statusCode === 410) {
            await ctx.runMutation(internal.push.deleteSubscriptionById, {
              subscriptionId: sub._id,
            });
          }
        }
      })
    );

    return null;
  },
});
