"use client";

import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  Trophy,
  UserPlus,
} from "lucide-react";

export interface ActivityItem {
  _id: string;
  _creationTime: number;
  type: "joined" | "logged" | "verified" | "disputed" | "overtake";
  message: string;
  actorName: string;
}

interface ActivityFeedProps {
  items: ActivityItem[];
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(timestamp));
}

function ActivityIcon({ type }: { type: ActivityItem["type"] }) {
  switch (type) {
    case "overtake":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6366F1]/15 text-[#6366F1]">
          <Trophy className="h-3.5 w-3.5" />
        </span>
      );
    case "verified":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#10B981]/15 text-[#10B981]">
          <CheckCircle2 className="h-3.5 w-3.5" />
        </span>
      );
    case "disputed":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F43F5E]/15 text-[#F43F5E]">
          <AlertTriangle className="h-3.5 w-3.5" />
        </span>
      );
    case "logged":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/15 text-[#F59E0B]">
          <FilePlus2 className="h-3.5 w-3.5" />
        </span>
      );
    default:
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#18181C] text-muted-foreground">
          <UserPlus className="h-3.5 w-3.5" />
        </span>
      );
  }
}

export function ActivityFeed({ items }: ActivityFeedProps) {
  return (
    <section className="rounded-2xl border border-border bg-[#111114] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-medium text-foreground">
            Live Activity
          </h2>
        </div>
        <span className="font-mono tabular-nums text-xs text-muted-foreground">
          Latest {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            Quiet in the arena
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Joins, logged receipts, verifications, cap calls, and overtakes
            stream here live.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border/80 max-h-[460px] overflow-y-auto">
          {items.map((item) => (
            <div
              key={item._id}
              className="flex items-start gap-3 px-5 py-3.5"
            >
              <ActivityIcon type={item.type} />
              <div className="min-w-0 flex-1">
                <p className="text-xs leading-relaxed text-foreground">
                  {item.message}
                </p>
                <p className="mt-1 font-mono tabular-nums text-[11px] text-muted-foreground">
                  {formatRelativeTime(item._creationTime)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
