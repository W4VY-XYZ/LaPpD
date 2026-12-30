"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type TouchEvent,
} from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Clock,
  CornerUpLeft,
  Eye,
  Loader2,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

interface ChatMessageItem {
  _id: Id<"roomMessages">;
  _creationTime: number;
  userId: Id<"users">;
  authorName: string;
  authorUsername?: string;
  authorAvatarUrl?: string;
  body: string;
  replyToId?: Id<"roomMessages">;
  replyToAuthorName?: string;
  replyToSnippet?: string;
  readCount: number;
  allReadAt?: number;
  expiresAt?: number;
  hasRead: boolean;
}

function formatExpiryCountdown(expiresAt: number): string {
  const remainingMs = Math.max(0, expiresAt - Date.now());
  const hours = Math.floor(remainingMs / (60 * 60 * 1000));
  if (hours >= 1) return `Expires in ${hours}h`;
  const mins = Math.max(1, Math.floor(remainingMs / (60 * 1000)));
  return `Expires in ${mins}m`;
}

function formatTimeShort(ts: number): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ts));
}

function SwipeableMessage({
  msg,
  isMine,
  totalMembers,
  onReply,
}: {
  msg: ChatMessageItem;
  isMine: boolean;
  totalMembers: number;
  onReply: (msg: ChatMessageItem) => void;
}) {
  const [swipeX, setSwipeX] = useState(0);
  const startXRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const handleTouchStart = (e: TouchEvent) => {
    startXRef.current = e.touches[0]?.clientX ?? null;
    triggeredRef.current = false;
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (startXRef.current === null) return;
    const dx = (e.touches[0]?.clientX ?? startXRef.current) - startXRef.current;
    // Swipe right to quote-reply
    if (dx > 0) {
      const clamped = Math.min(dx, 64);
      setSwipeX(clamped);
      if (clamped >= 44 && !triggeredRef.current) {
        triggeredRef.current = true;
      }
    }
  };

  const handleTouchEnd = () => {
    if (triggeredRef.current) {
      onReply(msg);
    }
    startXRef.current = null;
    triggeredRef.current = false;
    setSwipeX(0);
  };

  const authorLabel = msg.authorUsername
    ? `@${msg.authorUsername}`
    : msg.authorName;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        transform: swipeX > 0 ? `translateX(${swipeX}px)` : undefined,
        transition: swipeX === 0 ? "transform 160ms ease-out" : "none",
      }}
      className={`group flex flex-col ${isMine ? "items-end" : "items-start"}`}
    >
      <div
        className={`flex items-center gap-1.5 mb-1 px-1 ${
          isMine ? "flex-row-reverse" : "flex-row"
        }`}
      >
        <span className="text-[11px] font-medium text-foreground/80">
          {isMine ? "You" : authorLabel}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">
          {formatTimeShort(msg._creationTime)}
        </span>
      </div>

      <div
        className={`flex items-end gap-1.5 max-w-[88%] ${
          isMine ? "flex-row-reverse" : "flex-row"
        }`}
      >
        <div
          onClick={() => onReply(msg)}
          title="Click or swipe right to quote-reply"
          className={`cursor-pointer rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed transition-colors ${
            isMine
              ? "bg-[#6366F1] text-white rounded-br-sm"
              : "border border-border bg-background text-foreground rounded-bl-sm hover:border-ring/40"
          }`}
        >
          {msg.replyToSnippet && (
            <div
              className={`mb-2 rounded-lg border-l-2 px-2.5 py-1.5 text-[11px] ${
                isMine
                  ? "border-white/60 bg-black/15 text-white/90"
                  : "border-[#6366F1] bg-secondary/70 text-muted-foreground"
              }`}
            >
              <p className="font-medium truncate">
                {msg.replyToAuthorName ?? "Player"}
              </p>
              <p className="truncate opacity-85">{msg.replyToSnippet}</p>
            </div>
          )}

          <p className="whitespace-pre-wrap break-words">{msg.body}</p>
        </div>

        <button
          type="button"
          onClick={() => onReply(msg)}
          className="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-all shrink-0"
          title="Quote & reply"
          aria-label="Quote and reply"
        >
          <CornerUpLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        className={`mt-1 flex items-center gap-2 px-1 font-mono text-[10px] text-muted-foreground/80 ${
          isMine ? "justify-end" : "justify-start"
        }`}
      >
        {msg.expiresAt ? (
          <span className="inline-flex items-center gap-1 text-[#F59E0B]">
            <Clock className="h-2.5 w-2.5" />
            {formatExpiryCountdown(msg.expiresAt)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <Eye className="h-2.5 w-2.5" />
            Seen {Math.min(msg.readCount, totalMembers)}/{totalMembers}
          </span>
        )}
      </div>
    </div>
  );
}

export function RoomChat({
  roomId,
  isVisible = true,
}: {
  roomId: Id<"rooms">;
  isVisible?: boolean;
}) {
  const data = useQuery(api.chat.listRoomMessages, { roomId });
  const sendMessage = useMutation(api.chat.sendMessage);
  const markRoomMessagesRead = useMutation(api.chat.markRoomMessagesRead);

  const [body, setBody] = useState("");
  const [replyTarget, setReplyTarget] = useState<ChatMessageItem | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const messages = data?.messages ?? [];
  const hasUnread = messages.some((m) => !m.hasRead);

  // Automatically mark messages as read only when the user is actively viewing the chat
  useEffect(() => {
    if (isVisible && hasUnread) {
      void markRoomMessagesRead({ roomId });
    }
  }, [isVisible, hasUnread, markRoomMessagesRead, roomId]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSelectReply = (msg: ChatMessageItem) => {
    setReplyTarget(msg);
    inputRef.current?.focus();
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = body.trim();
    if (!trimmed) return;

    setSending(true);
    try {
      await sendMessage({
        roomId,
        body: trimmed,
        replyToId: replyTarget?._id,
      });
      setBody("");
      setReplyTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send message."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[520px] rounded-2xl border border-border bg-card overflow-hidden">
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#6366F1]" />
          <div>
            <h3 className="text-xs font-medium text-foreground">Squad Chat</h3>
            <p className="text-[10px] text-muted-foreground">
              Auto-deletes 24h after everyone reads it. Swipe or tap to reply.
            </p>
          </div>
        </div>
      </div>

      {/* Messages List */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
      >
        {data === undefined ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <MessageSquare className="h-6 w-6 text-muted-foreground/40 mb-2" />
            <p className="text-xs font-medium text-foreground">
              Locker room is quiet
            </p>
            <p className="mt-1 max-w-xs text-[11px] text-muted-foreground leading-relaxed">
              Drop a message to talk trash, hype a receipt, or call someone out.
              Messages stay until everyone reads them, then vanish 24 hours
              later.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <SwipeableMessage
              key={msg._id}
              msg={msg}
              isMine={msg.userId === data.currentUserId}
              totalMembers={data.totalMembers}
              onReply={handleSelectReply}
            />
          ))
        )}
      </div>

      {/* Reply Preview + Input */}
      <div className="border-t border-border bg-background/60 p-3 space-y-2">
        {replyTarget && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
            <div className="min-w-0 border-l-2 border-[#6366F1] pl-2.5">
              <p className="text-[11px] font-medium text-foreground truncate">
                Replying to{" "}
                {replyTarget.authorUsername
                  ? `@${replyTarget.authorUsername}`
                  : replyTarget.authorName}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {replyTarget.body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground shrink-0"
              aria-label="Cancel reply"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {error && <p className="text-[11px] text-[#F43F5E] px-1">{error}</p>}

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={1000}
            placeholder={
              replyTarget
                ? "Write your reply..."
                : "Talk your trash or hype the squad..."
            }
            className="flex-1 h-10 rounded-xl border border-border bg-card px-3.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <button
            type="submit"
            disabled={sending || !body.trim()}
            className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl bg-[#6366F1] hover:bg-[#818CF8] text-white transition-colors disabled:opacity-40"
            aria-label="Send message"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
