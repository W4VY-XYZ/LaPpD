import { Resend } from "@convex-dev/resend";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { env, internalMutation } from "./_generated/server";

const resend = new Resend(components.resend, {
  testMode: env.RESEND_TEST_MODE !== "false",
});

const DEFAULT_FROM_ADDRESS = "LaPpD <notifications@lappd.w4vy.xyz>";
const REPLY_TO_ADDRESS = ["hello@w4vy.xyz"];

function getFromAddress(): string {
  return env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_ADDRESS;
}

function getLogoUrl(): string {
  return `${getAppBaseUrl()}/lappd-logo.png`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAppBaseUrl(): string {
  return (env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export const sendOvertakeEmail = internalMutation({
  args: {
    to: v.string(),
    recipientName: v.string(),
    newLeaderName: v.string(),
    newLeaderHandle: v.optional(v.string()),
    entryAmountFormatted: v.string(),
    gapFormatted: v.string(),
    roomName: v.string(),
    roomId: v.id("rooms"),
    headline: v.optional(v.string()),
    banterLine: v.optional(v.string()),
    tookFirstPlace: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!args.to) return null;

    const roomUrl = `${getAppBaseUrl()}/room/${args.roomId}`;
    const actor = args.newLeaderHandle || args.newLeaderName;
    const subject =
      args.headline || `${actor} just lapped you in ${args.roomName}`;
    const bodyLine =
      args.banterLine ||
      `${actor} just logged ${args.entryAmountFormatted} and passed you in ${args.roomName}. You are now trailing by ${args.gapFormatted}.`;
    const badgeLabel = args.tookFirstPlace
      ? "DETHRONED FROM #1"
      : "YOU JUST GOT LAPPED";

    const text = [
      `Hey ${args.recipientName},`,
      "",
      bodyLine,
      "",
      `Logged: ${args.entryAmountFormatted} | Current gap: ${args.gapFormatted}`,
      `Open ${args.roomName} to answer back: ${roomUrl}`,
    ].join("\n");

    const html = `
      <div style="background:#09090B;color:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:32px 20px;">
        <div style="max-width:520px;margin:0 auto;background:#111114;border:1px solid #27272A;border-radius:16px;padding:28px;">
          <div style="margin:0 0 18px;display:flex;align-items:center;">
            <img src="${escapeHtml(getLogoUrl())}" width="28" height="28" alt="LaPpD" style="display:inline-block;border-radius:7px;vertical-align:middle;margin-right:10px;" />
            <span style="font-size:13px;font-weight:600;letter-spacing:0.12em;color:#F4F4F5;vertical-align:middle;">LaPpD</span>
          </div>
          <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#F43F5E;font-family:monospace;">${escapeHtml(badgeLabel)}</p>
          <h1 style="margin:0 0 14px;font-size:20px;font-weight:600;color:#F4F4F5;">${escapeHtml(subject)}</h1>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#A1A1AA;">
            ${escapeHtml(bodyLine)}
          </p>
          <div style="background:#09090B;border:1px solid #27272A;border-radius:10px;padding:12px 14px;margin-bottom:20px;">
            <p style="margin:0;font-size:12px;color:#A1A1AA;">
              New entry: <strong style="color:#10B981;font-family:monospace;">${escapeHtml(args.entryAmountFormatted)}</strong>
              &nbsp;&middot;&nbsp;
              Gap to close: <strong style="color:#F43F5E;font-family:monospace;">${escapeHtml(args.gapFormatted)}</strong>
            </p>
          </div>
          <a href="${escapeHtml(roomUrl)}" style="display:inline-block;background:#6366F1;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:500;padding:11px 18px;border-radius:10px;">
            Open ${escapeHtml(args.roomName)}
          </a>
        </div>
      </div>
    `;

    try {
      await resend.sendEmail(ctx, {
        from: getFromAddress(),
        replyTo: REPLY_TO_ADDRESS,
        to: args.to,
        subject,
        html,
        text,
      });
    } catch (err) {
      console.error("Failed to enqueue overtake email:", err);
    }

    return null;
  },
});

export const sendDisputeEmail = internalMutation({
  args: {
    to: v.string(),
    recipientName: v.string(),
    reviewerName: v.string(),
    entryTitle: v.string(),
    entryAmountFormatted: v.string(),
    disputeReason: v.string(),
    roomName: v.string(),
    roomId: v.id("rooms"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!args.to) return null;

    const roomUrl = `${getAppBaseUrl()}/room/${args.roomId}`;
    const subject = `Cap called on "${args.entryTitle}" in ${args.roomName}`;
    const text = [
      `Hey ${args.recipientName},`,
      "",
      `${args.reviewerName} called cap on your ${args.entryAmountFormatted} entry "${args.entryTitle}" in ${args.roomName}.`,
      `Reason: ${args.disputeReason}`,
      "",
      `Open the arena to review, delete, or re-submit with clearer proof: ${roomUrl}`,
    ].join("\n");

    const html = `
      <div style="background:#09090B;color:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:32px 20px;">
        <div style="max-width:520px;margin:0 auto;background:#111114;border:1px solid #27272A;border-radius:16px;padding:28px;">
          <div style="margin:0 0 18px;display:flex;align-items:center;">
            <img src="${escapeHtml(getLogoUrl())}" width="28" height="28" alt="LaPpD" style="display:inline-block;border-radius:7px;vertical-align:middle;margin-right:10px;" />
            <span style="font-size:13px;font-weight:600;letter-spacing:0.12em;color:#F4F4F5;vertical-align:middle;">LaPpD</span>
          </div>
          <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#F43F5E;font-family:monospace;">CAP CALLED</p>
          <h1 style="margin:0 0 14px;font-size:20px;font-weight:600;color:#F4F4F5;">Your entry was disputed</h1>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#A1A1AA;">
            <strong style="color:#F4F4F5;">${escapeHtml(args.reviewerName)}</strong> called cap on your
            <strong style="color:#F4F4F5;font-family:monospace;">${escapeHtml(args.entryAmountFormatted)}</strong>
            entry <strong style="color:#F4F4F5;">"${escapeHtml(args.entryTitle)}"</strong> in ${escapeHtml(args.roomName)}.
          </p>
          <div style="background:#09090B;border:1px solid #3F3F46;border-radius:10px;padding:12px 14px;margin-bottom:20px;">
            <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#A1A1AA;">Reason</p>
            <p style="margin:0;font-size:13px;color:#FDA4AF;">${escapeHtml(args.disputeReason)}</p>
          </div>
          <a href="${escapeHtml(roomUrl)}" style="display:inline-block;background:#6366F1;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:500;padding:11px 18px;border-radius:10px;">
            Inspect Entry in Arena
          </a>
        </div>
      </div>
    `;

    try {
      await resend.sendEmail(ctx, {
        from: getFromAddress(),
        replyTo: REPLY_TO_ADDRESS,
        to: args.to,
        subject,
        html,
        text,
      });
    } catch (err) {
      console.error("Failed to enqueue dispute email:", err);
    }

    return null;
  },
});

export const sendRoomInviteEmail = internalMutation({
  args: {
    to: v.string(),
    inviterName: v.string(),
    roomName: v.string(),
    inviteCode: v.string(),
    baseCurrency: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!args.to) return null;

    const joinUrl = `${getAppBaseUrl()}/join/${encodeURIComponent(args.inviteCode)}`;
    const subject = `${args.inviterName} invited you to "${args.roomName}" on LaPpD`;
    const text = [
      `Hey,`,
      "",
      `${args.inviterName} invited you to join the "${args.roomName}" (${args.baseCurrency}) side-hustle arena on LaPpD.`,
      "",
      `Create your account or sign in to accept the invitation: ${joinUrl}`,
      `Invite code: ${args.inviteCode}`,
      `Note: This invitation expires in 7 days or once the arena fills up.`,
    ].join("\n");

    const html = `
      <div style="background:#09090B;color:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:32px 20px;">
        <div style="max-width:520px;margin:0 auto;background:#111114;border:1px solid #27272A;border-radius:16px;padding:28px;">
          <div style="margin:0 0 18px;display:flex;align-items:center;">
            <img src="${escapeHtml(getLogoUrl())}" width="28" height="28" alt="LaPpD" style="display:inline-block;border-radius:7px;vertical-align:middle;margin-right:10px;" />
            <span style="font-size:13px;font-weight:600;letter-spacing:0.12em;color:#F4F4F5;vertical-align:middle;">LaPpD</span>
          </div>
          <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#6366F1;font-family:monospace;">ARENA INVITATION</p>
          <h1 style="margin:0 0 14px;font-size:20px;font-weight:600;color:#F4F4F5;">You have been invited to compete</h1>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#A1A1AA;">
            <strong style="color:#F4F4F5;">${escapeHtml(args.inviterName)}</strong> invited you to join
            <strong style="color:#F4F4F5;">${escapeHtml(args.roomName)}</strong>
            (<span style="font-family:monospace;color:#F4F4F5;">${escapeHtml(args.baseCurrency)}</span>) on LaPpD.
            Log verified side-hustle receipts and track live standings head-to-head.
          </p>
          <div style="background:#09090B;border:1px solid #27272A;border-radius:10px;padding:12px 14px;margin-bottom:20px;">
            <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#A1A1AA;">Invite Code</p>
            <p style="margin:0;font-size:15px;font-family:monospace;letter-spacing:0.18em;color:#F4F4F5;">${escapeHtml(args.inviteCode)}</p>
          </div>
          <a href="${escapeHtml(joinUrl)}" style="display:inline-block;background:#6366F1;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:500;padding:11px 18px;border-radius:10px;">
            Accept Invitation
          </a>
          <p style="margin:16px 0 0;font-size:11px;color:#71717A;">
            This invitation expires automatically in 7 days or once the arena reaches capacity.
          </p>
        </div>
      </div>
    `;

    try {
      await resend.sendEmail(ctx, {
        from: getFromAddress(),
        replyTo: REPLY_TO_ADDRESS,
        to: args.to,
        subject,
        html,
        text,
      });
    } catch (err) {
      console.error("Failed to enqueue room invite email:", err);
    }

    return null;
  },
});
