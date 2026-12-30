# LAPPD — Product & Technical Specification (MVP)

## 1. Product Overview
**Name:** Lappd  
**Concept:** A real-time, head-to-head side-hustle earnings competition tracker. Friends or small squads (2–5 players) create a private "Arena" (Room) for a set time window (e.g., 2027), log non-salary side-hustle income with proof-of-payment receipts, verify or dispute each other's entries ("Verify" vs. "Call Cap"), and track who is winning on a live leaderboard and cumulative race chart.  
**Core Value Prop:** Competitive financial accountability without pooling money in a joint bank account.

### Core User Loop
1. User signs in via Clerk and creates a Room (sets name, date range, base currency `NGN` or `USD`, and agreed `usdToNgnRate`).
2. Creator shares the invite link (`/join/[inviteCode]`) with their friend(s).
3. When a player earns side-hustle income, they log the entry (title, category, amount, currency, earned date) and upload a receipt/credit alert image.
4. New entries start as `pending` and do **not** count toward the official scoreboard yet.
5. Another member of the room inspects the receipt privately and clicks **Verify** (adds to official total) or **Call Cap** (marks `disputed` with a reason). Players can **never** verify their own entries.
6. Verifying an entry updates the live leaderboard, cumulative race chart, and activity feed in real time. If the #1 leader changes, an `overtake` activity event is logged and an email alert is sent to the dethroned leader.

---

## 2. Tech Stack & Strict Guardrails

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| Framework | Next.js (App Router) + TypeScript | Strict mode enabled |
| Styling & UI | Tailwind CSS + shadcn/ui + Lucide Icons | Dark-mode first |
| Auth | Clerk (Core 3) | Integrated with Convex JWT template |
| Backend & DB | Convex | Reactive queries, mutations, HTTP actions, file storage |
| Charts | Recharts (via shadcn/ui chart wrappers) | Cumulative race line chart |
| Transactional Email | `@convex-dev/resend` | Overtake & dispute notifications |
| Deployment | Vercel + Convex Cloud | |

### CRITICAL AGENT GUARDRAILS (DO NOT VIOLATE)
1. **Clerk + Next.js Routing:** Use `proxy.ts` exporting `clerkMiddleware()` with **no** deprecated `createRouteMatcher()`. Enforce auth inside protected layouts/pages with `await auth.protect()`, and always verify `ctx.auth.getUserIdentity()` inside every Convex query, mutation, and HTTP action.
2. **Clerk UI Components:** Use `<Authenticated>`, `<Unauthenticated>`, and `<AuthLoading>` from `convex/react` for Convex-backed views (or Clerk Core 3 `<Show when="signed-in">` / `<Show when="signed-out">`). Do **not** use deprecated `<SignedIn>` / `<SignedOut>`.
3. **Convex Environment Variables:** Do **not** use `process.env` inside `convex/auth.config.ts`. Declare env vars inside `convex/convex.config.ts` and import `env` from `./_generated/server`.
4. **No Raw Public Receipt URLs:** Do **not** return `ctx.storage.getUrl(storageId)` directly to the client for receipts. Receipts contain private bank alerts/invoices and must be served exclusively through an authenticated Convex HTTP action that verifies room membership.
5. **Money Math:** Store all monetary values as integers in **minor units** (kobo for NGN, cents for USD). Never store floats for amounts. Snapshot `fxRateUsed` and `normalizedAmountMinor` on creation so later FX rate edits never rewrite historical totals.
6. **No Emojis in UI Copy:** Strictly zero emojis anywhere in buttons, labels, headings, badges, empty states, or toast messages. Use Lucide icons exclusively.

---

## 3. Design System & Aesthetic Direction
- **Theme:** Dark-mode first, high-contrast, sharp fintech/motorsport telemetry feel (inspired by Linear, Vercel, and Strava analytics).
- **Palette:**
  - App Background: `#09090B` (Zinc 950)
  - Card Surface: `#111114` with `1px solid #27272A` borders
  - Primary Accent: Indigo `#6366F1` (hover `#818CF8`)
  - Status Colors:
    - `verified` / Leading: Emerald (`#10B981`)
    - `pending`: Amber (`#F59E0B`)
    - `disputed` ("Cap Called") / Trailing: Rose (`#F43F5E`)
- **Typography:** Clean sans-serif (`Inter` or `Geist`) for UI, monospace or `tabular-nums` utility class (`font-mono tabular-nums`) on **all** currency figures, deltas, percentages, and timestamps so numbers align vertically.
- **Layout Principles:** Minimal clutter, generous spacing, mobile-responsive (users will frequently upload credit alert screenshots from their phones).

---

## 4. Configuration & Database Schema

### `convex/convex.config.ts`
```ts
import { defineApp } from "convex/server";
import { v } from "convex/values";
import resend from "@convex-dev/resend/convex.config";

const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    RESEND_TEST_MODE: v.optional(v.string()),
    APP_URL: v.optional(v.string()),
  },
});

app.use(resend);

export default app;
```

### `convex/auth.config.ts`
```ts
import { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

export default {
  providers: [
    {
      domain: env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
```

### `convex/schema.ts`
```ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const currencyValidator = v.union(v.literal("NGN"), v.literal("USD"));
export const entryStatusValidator = v.union(
  v.literal("pending"),
  v.literal("verified"),
  v.literal("disputed")
);

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
  }).index("by_clerk_id", ["clerkId"]),

  rooms: defineTable({
    name: v.string(),                 // e.g. "2027 Hustle War"
    inviteCode: v.string(),           // 8-char uppercase alphanumeric slug
    baseCurrency: currencyValidator,  // leaderboard display currency
    usdToNgnRate: v.number(),         // e.g. 1600 (1 USD = 1600 NGN)
    startsAt: v.number(),             // epoch ms (e.g. Jan 1, 2027)
    endsAt: v.number(),               // epoch ms (e.g. Dec 31, 2027)
    createdBy: v.id("users"),
    maxMembers: v.optional(v.number()), // default 5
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
    title: v.string(),                 // e.g. "Client Landing Page"
    category: v.string(),              // "freelance" | "saas" | "design" | "content" | "consulting" | "other"
    originalAmountMinor: v.number(),   // integer: kobo or cents
    currency: currencyValidator,
    normalizedAmountMinor: v.number(), // converted to room.baseCurrency minor units
    fxRateUsed: v.number(),            // snapshot of rate at submission time
    earnedAt: v.number(),              // epoch ms when payment hit
    receiptStorageId: v.id("_storage"),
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
});
```

---

## 5. Business Logic & Normalization Rules

### FX Normalization Formula
Both `NGN` (100 kobo) and `USD` (100 cents) have 100 minor units per major unit. Given `usdToNgnRate` (e.g., `1600` meaning 1 USD = 1600 NGN):
- If `entry.currency === room.baseCurrency`:
  - `normalizedAmountMinor = originalAmountMinor`
  - `fxRateUsed = 1`
- If `entry.currency === "USD"` and `room.baseCurrency === "NGN"`:
  - `normalizedAmountMinor = Math.round(originalAmountMinor * room.usdToNgnRate)`
  - `fxRateUsed = room.usdToNgnRate`
- If `entry.currency === "NGN"` and `room.baseCurrency === "USD"`:
  - `normalizedAmountMinor = Math.round(originalAmountMinor / room.usdToNgnRate)`
  - `fxRateUsed = room.usdToNgnRate`

### Verification & Anti-Cap Rules
- Every entry starts with `status: "pending"`.
- Only a member of the same room where `reviewer._id !== entry.userId` can call `reviewEntry`.
- If `action === "verify"`:
  1. Compute the current `#1` leader of the room (strictly from `verified` entries, requiring total greater than `0`) **before** updating the entry.
  2. Patch entry to `status: "verified"`, `reviewedBy: reviewer._id`, `reviewedAt: Date.now()`, clear `disputeReason`.
  3. Insert a `verified` activity log record.
  4. Recompute the `#1` leader **after** the update.
  5. If there was a previous `#1` leader AND `newLeader.userId !== previousLeader.userId` AND `newLeader.totalMinor > previousLeader.totalMinor`:
     - Insert an `overtake` activity log record.
     - Trigger Resend email to the dethroned leader notifying them of the overtake and current gap.
- If `action === "dispute"`:
  1. Require a non-empty `disputeReason` (min 3 characters).
  2. Patch entry to `status: "disputed"`, `reviewedBy: reviewer._id`, `reviewedAt: Date.now()`, `disputeReason`.
  3. Insert a `disputed` activity log record.
  4. Trigger Resend email to the entry owner notifying them that cap was called with the reason.
- **Deletion / Re-submission:** Entry authors may delete their own entry **only** if `status === "pending"` or `status === "disputed"` (also delete its `receiptStorageId` from `_storage`). Verified entries are immutable in MVP to preserve scoreboard integrity.

### Private Receipt Access Pattern
1. Implement a Convex HTTP route `GET /receipt?entryId=<id>` in `convex/http.ts`.
2. Inside the HTTP action:
   - Validate CORS headers for the frontend origin.
   - Authenticate via `ctx.auth.getUserIdentity()` (frontend passes Clerk JWT `Authorization: Bearer <token>` using `useAuth().getToken({ template: "convex" })`).
   - Run an internal query `internal.entries.getAuthorizedReceiptStorageId` checking that the authenticated user is a member of `entry.roomId`.
   - If unauthorized, return `403`. If authorized, fetch the blob via `ctx.storage.get(storageId)` and stream it back with appropriate `Content-Type`.
3. On the frontend Receipt Modal: fetch the endpoint with the Bearer header, convert to `URL.createObjectURL(blob)`, render in `<img>`, and call `URL.revokeObjectURL()` on modal close/unmount.

---

## 6. Convex Backend Modules (`convex/`)

Create clean, modular files with shared auth helpers:

1. **`convex/lib/auth.ts`**
   - `getAuthenticatedUser(ctx)`: reads `ctx.auth.getUserIdentity()`, looks up `users` via `by_clerk_id`, throws if unauthenticated or unsynced.
   - `assertRoomMember(ctx, roomId, userId)`: checks `roomMembers` via `by_room_and_user`, throws `"Forbidden"` if not found.
2. **`convex/users.ts`**
   - `syncUser` (mutation): idempotently upserts the signed-in Clerk user (`clerkId`, `name`, `email`, `avatarUrl`). Called automatically once on authenticated mount via a `<UserSync />` client component.
   - `current` (query): returns current user doc or `null`.
3. **`convex/rooms.ts`**
   - `createRoom` (mutation): creates room with unique 8-char `inviteCode`, inserts creator into `roomMembers` as `owner`, logs `joined` activity, returns `roomId`.
   - `joinRoom` (mutation): takes `inviteCode`, validates room exists and member count is below `maxMembers` (5), idempotently adds user to `roomMembers`, logs `joined` activity, returns `roomId`.
   - `getRoomPreviewByCode` (query): returns safe public preview (`name`, `baseCurrency`, `memberCount`, `startsAt`, `endsAt`) for the `/join/[inviteCode]` page.
   - `listMyRooms` (query): returns all rooms the user belongs to, along with member count, user's verified total, and current rank.
   - `getRoomDashboard` (query): verifies membership and returns:
     - `room` metadata
     - `members` with enriched user profile, `verifiedTotalMinor`, `pendingTotalMinor`, `verifiedCount`, `rank`, `leadGapMinor` (difference from #1), and `lapMultiplier` (ratio vs #2 or vs current user)
     - `pendingQueue`: all `pending` entries in the room (newest first) with author info
     - `entries`: all entries in the room (newest first) with author & reviewer info
     - `chartSeries`: time-ordered cumulative verified totals per member (computed from `by_room_and_earned_at` filtered to `verified`) ready for Recharts
     - `activity`: latest 30 `activityLog` items
   - `updateFxRate` (mutation): owner-only mutation to update `usdToNgnRate` for future entries.
4. **`convex/entries.ts`**
   - `generateReceiptUploadUrl` (mutation): checks auth + room membership, returns `ctx.storage.generateUploadUrl()`.
   - `createEntry` (mutation): validates membership, positive integer `originalAmountMinor`, valid `receiptStorageId`, computes FX normalization, inserts `pending` entry, logs `logged` activity.
   - `reviewEntry` (mutation): enforces peer-only check, updates status, runs overtake detection, schedules email action if needed.
   - `deleteEntry` (mutation): author-only, only when `pending` or `disputed`, cleans up `_storage`.
   - `getAuthorizedReceiptStorageId` (internalQuery): verifies membership and returns `receiptStorageId`.
5. **`convex/emails.ts`**
   - Initializes `Resend` component from `@convex-dev/resend` with `testMode: env.RESEND_TEST_MODE !== "false"`.
   - `sendOvertakeEmail` (internalMutation/Action): crisp, witty competitive copy (*"[Leader] just logged [Amount] and took #1 in [Room]. You are now trailing by [Gap]."* + button linking to `/room/[roomId]`).
   - `sendDisputeEmail` (internalMutation/Action): alerts author that cap was called on their entry along with the dispute reason.
6. **`convex/http.ts`**
   - Registers `GET /receipt` and `OPTIONS /receipt` CORS preflight handler.

---

## 7. Frontend Routes & UI Architecture

### Routes
- `/` — **Landing Page:** Punchy dark-mode hero ("Track the bag. Verify the receipts. Lap your friends."), a static interactive-looking telemetry preview card, 3-step explanation (Create Arena -> Upload Proof -> Verify or Call Cap), CTA buttons ("Start a Room" / "Sign In").
- `/dashboard` — **Rooms Hub (Protected):** Grid of active rooms showing your rank, total verified earnings, and room base currency. Top actions: **Create Room** dialog + **Join via Code** dialog.
- `/join/[inviteCode]` — **Invite Page:** Shows room preview card (Room Name, Season Dates, Currency, Players). If signed out, prompts Clerk sign-in preserving redirect back to `/join/[inviteCode]`. Clicking **Enter Arena** joins and routes to `/room/[roomId]`.
- `/room/[roomId]` — **Main Arena Dashboard (Protected):**
  1. **Header Bar:** Room title, season badge (e.g., `2027 Season`), FX rate pill (`1 USD = 1,600 NGN`, editable if owner), **Copy Invite Link** button, and primary Indigo **Log Earnings** button.
  2. **Head-to-Head Scoreboard / Leaderboard:**
     - Ranked player cards showing Avatar, Name, **Verified Total** (large `tabular-nums`), Pending Total (muted), entry count, and Gap / Lap indicator (e.g., `+₦240,000 lead` or `Trailing by ₦240,000` or `2.1x lapped`).
     - Visual proportional progress bar comparing players side-by-side.
  3. **Pending Verification Banner / Queue:**
     - Highlighted amber-accented section whenever `pending` entries exist.
     - Each card shows who logged it, title, category, original + normalized amount, and a **View Receipt** button.
     - If `entry.userId !== currentUser._id`: shows **Verify** (emerald) and **Call Cap** (rose, opens small reason modal) buttons.
     - If `entry.userId === currentUser._id`: shows `"Awaiting peer verification"` badge + **Delete** button.
  4. **Cumulative Race Chart (Recharts):**
     - Responsive multi-line `LineChart` (distinct stroke colors per player, starting with `#6366F1` and `#10B981`).
     - Dark custom tooltip showing exact formatted currency amounts per player on each date.
  5. **Bottom Split View (Tabs on Mobile, 2-Column on Desktop):**
     - **Entries Ledger:** Filterable by status (`All`, `Verified`, `Pending`, `Disputed`) and player. Click any row to open the **Receipt Preview Modal** (fetches private blob via Bearer token).
     - **Live Activity Feed:** Real-time stream of joins, logs, verifications, cap calls, and overtakes with relative timestamps.

### Key Modals & Components
- **`LogEarningsModal`:** Form with Title, Category select, Amount input (user types major units like `150000`, frontend converts cleanly to minor units `15000000` using integer-safe string parsing), Currency toggle (`NGN`/`USD`) with live normalized preview based on room FX rate, Date picker (defaults to today), and Drag-and-Drop Receipt Uploader (accepts `image/png`, `image/jpeg`, `image/webp`, max 5MB, client-side validation before uploading to Convex).
- **`ReceiptPreviewModal`:** Securely loads receipt via authenticated `fetch` to Convex HTTP endpoint, displays loading skeleton, image zoom/fit view, metadata summary, and inline Verify / Call Cap actions if pending and viewer is a peer.
- **`CurrencyFormatter` utility (`lib/currency.ts`):** Formats minor units cleanly into `₦1,250,000` or `$1,250.00` (avoiding noisy `.00` on whole NGN amounts when appropriate, always consistent).

---

## 8. Phased Implementation Plan (Execute Sequencially)

**Instruct Antigravity to complete ONE phase at a time, verify types (`npx tsc --noEmit`), and stop before starting the next phase.**

### Phase 1: Project Setup, Auth & Schema
- Configure `proxy.ts` with Clerk Core 3 (`clerkMiddleware()`).
- Wire `ClerkProvider` + `ConvexProviderWithClerk` in `app/layout.tsx` along with `<UserSync />`.
- Create `convex/convex.config.ts`, `convex/auth.config.ts`, `convex/schema.ts`, `convex/lib/auth.ts`, and `convex/users.ts`.
- Verify `npx convex dev` pushes schema cleanly with zero TypeScript errors.

### Phase 2: Rooms & Invite Flow
- Build `convex/rooms.ts` (`createRoom`, `joinRoom`, `getRoomPreviewByCode`, `listMyRooms`, `updateFxRate`).
- Build `/dashboard` (Create Room modal, Join by Code modal, Room Cards) and `/join/[inviteCode]`.
- Test creating a room and joining via invite URL with a second account.

### Phase 3: Entries, Private Receipts & Peer Verification
- Build `convex/entries.ts` and `convex/http.ts` (`GET /receipt` with Bearer auth + CORS).
- Build `LogEarningsModal` (including client-side image size/type check and Convex upload flow) and `ReceiptPreviewModal` (Bearer fetch -> Blob URL).
- Implement `reviewEntry` (strict self-approval block, dispute reason modal, live pending queue).

### Phase 4: Scoreboard, Race Chart & Activity Feed
- Complete `getRoomDashboard` aggregation (leaderboard stats, lead gaps, lap multipliers, cumulative chart series).
- Build the full `/room/[roomId]` UI: Head-to-Head Scoreboard, Recharts Cumulative Race Chart, filterable Entries Ledger, and Live Activity Feed.
- Polish responsive mobile layout and empty states.

### Phase 5: Landing Page & Overtake Emails
- Build `convex/emails.ts` using `@convex-dev/resend` and hook it into `reviewEntry` for overtakes and disputes.
- Build the `/` landing page with Lappd branding and clean telemetry preview.
- Run final production check: `npm run build`, verify zero console errors, zero emojis in UI copy, and verify private receipt access returns `403` for non-members.

---

## 9. Environment Variables Checklist

### `.env.local` (Next.js / Vercel)
```bash
NEXT_PUBLIC_CONVEX_URL=https://<your-deployment>.convex.cloud
NEXT_PUBLIC_CONVEX_SITE_URL=https://<your-deployment>.convex.site
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

### Convex Environment Variables (`npx convex env set ...`)
```bash
CLERK_JWT_ISSUER_DOMAIN=https://<your-clerk-domain>.clerk.accounts.dev
RESEND_API_KEY=re_...
RESEND_TEST_MODE=false   # Set to "true" during local testing
APP_URL=[https://getlappd.com](https://getlappd.com)
```