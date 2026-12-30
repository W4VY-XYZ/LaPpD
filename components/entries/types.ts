import type { Id } from "@/convex/_generated/dataModel";
import type { CurrencyCode } from "@/lib/currency";

export type EntryStatus = "pending" | "verified" | "disputed";

export interface EnrichedEntry {
  _id: Id<"entries">;
  _creationTime: number;
  roomId: Id<"rooms">;
  userId: Id<"users">;
  title: string;
  category: string;
  originalAmountMinor: number;
  currency: CurrencyCode;
  normalizedAmountMinor: number;
  fxRateUsed: number;
  earnedAt: number;
  status: EntryStatus;
  reviewedAt?: number;
  disputeReason?: string;
  authorName: string;
  authorAvatarUrl?: string;
  reviewerName?: string;
  receiptPurged?: boolean;
  receiptEncrypted?: boolean;
  receiptPurgedAt?: number;
  reviewProgress?: {
    approvedCount: number;
    disputedCount: number;
    totalPeersRequired: number;
    myDecision?: "verify" | "dispute";
  };
}
