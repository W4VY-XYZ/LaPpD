"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  Download,
  Loader2,
  MessageSquare,
  Receipt,
  Trophy,
  UserPlus,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function PwaControls() {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const saveSubscription = useMutation(api.push.saveSubscription);
  const removeSubscription = useMutation(api.push.removeSubscription);
  const notificationsData = useQuery(
    api.notifications.listMyNotifications,
    isAuthenticated ? {} : "skip"
  );
  const markAsRead = useMutation(api.notifications.markAsRead);
  const markAllAsRead = useMutation(api.notifications.markAllAsRead);

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const [panelOpen, setPanelOpen] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setPanelOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Boolean((window.navigator as any).standalone);
    setIsInstalled(standalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(async (reg) => {
          if ("PushManager" in window && "Notification" in window) {
            setPushSupported(true);
            const existing = await reg.pushManager.getSubscription();
            setPushEnabled(Boolean(existing));
          }
        })
        .catch(() => {
          // Service worker registration failed silently
        });
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === "accepted") {
        setIsInstalled(true);
        setInstallPrompt(null);
      }
    } catch {
      // ignore prompt cancellation
    }
  };

  const handleTogglePush = async () => {
    if (!pushSupported || !isAuthenticated) return;
    setPushError(null);
    setPushBusy(true);

    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();

      if (existing) {
        const endpoint = existing.endpoint;
        await existing.unsubscribe();
        await removeSubscription({ endpoint });
        setPushEnabled(false);
        return;
      }

      if (!vapidPublicKey) {
        setPushError("Push notifications are not configured yet.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushError("Notifications are blocked in your browser settings.");
        return;
      }

      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error("Could not read browser push subscription keys.");
      }

      await saveSubscription({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        userAgent: navigator.userAgent.slice(0, 180),
      });

      setPushEnabled(true);
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : "Could not update push notification settings."
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleNotificationClick = async (
    notificationId: Id<"notifications">,
    url: string,
    isUnread: boolean
  ) => {
    if (isUnread) {
      void markAsRead({ notificationId });
    }
    setPanelOpen(false);
    router.push(url);
  };

  const items = notificationsData?.items ?? [];
  const unreadCount = notificationsData?.unreadCount ?? 0;

  const renderIcon = (type: string) => {
    switch (type) {
      case "overtake":
        return <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" />;
      case "chat":
        return <MessageSquare className="h-3.5 w-3.5 text-[#6366F1]" />;
      case "dispute":
        return <AlertTriangle className="h-3.5 w-3.5 text-[#F43F5E]" />;
      case "invite":
        return <UserPlus className="h-3.5 w-3.5 text-[#10B981]" />;
      default:
        return <Receipt className="h-3.5 w-3.5 text-[#6366F1]" />;
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {!isInstalled && installPrompt && (
        <button
          type="button"
          onClick={() => void handleInstall()}
          className="h-8 inline-flex items-center gap-1.5 rounded-full border border-border bg-card hover:bg-secondary px-2.5 text-[11px] font-medium text-foreground transition-colors"
          title="Install LaPpD app on your device"
        >
          <Download className="h-3.5 w-3.5 text-[#6366F1]" />
          <span className="hidden md:inline">Install</span>
        </button>
      )}

      {isAuthenticated && (
        <div ref={panelRef} className="relative">
          <button
            type="button"
            onClick={() => setPanelOpen((prev) => !prev)}
            title="Notifications"
            aria-label="Open notifications"
            className={`relative h-8 w-8 inline-flex items-center justify-center rounded-full border transition-colors ${
              panelOpen || unreadCount > 0
                ? "border-[#6366F1]/50 bg-[#6366F1]/10 text-foreground"
                : "border-border bg-card text-muted-foreground hover:border-ring/50 hover:text-foreground"
            }`}
          >
            {pushEnabled ? (
              <BellRing className="h-3.5 w-3.5 text-[#6366F1]" />
            ) : (
              <Bell className="h-3.5 w-3.5" />
            )}
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F43F5E] px-1 font-mono text-[9px] font-semibold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {panelOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-border bg-card shadow-2xl overflow-hidden z-50"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-medium text-foreground">
                      Notifications
                    </p>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-[#6366F1]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#6366F1]">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllAsRead({})}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                {/* Push Notification Toggle Row */}
                {pushSupported && vapidPublicKey && (
                  <div className="border-b border-border/80 bg-background/60 px-4 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground">
                          Push notifications
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Instant device alerts for overtakes, receipts &amp;
                          chat
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={pushEnabled}
                        disabled={pushBusy}
                        onClick={() => void handleTogglePush()}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${
                          pushEnabled ? "bg-[#6366F1]" : "bg-secondary"
                        }`}
                      >
                        {pushBusy ? (
                          <Loader2 className="mx-auto h-3 w-3 animate-spin text-white" />
                        ) : (
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                              pushEnabled ? "translate-x-4.5" : "translate-x-1"
                            }`}
                          />
                        )}
                      </button>
                    </div>
                    {pushError && (
                      <p className="mt-1.5 text-[11px] text-[#F43F5E]">
                        {pushError}
                      </p>
                    )}
                  </div>
                )}

                {/* Notification Feed */}
                <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                  {items.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <Bell className="mx-auto h-5 w-5 text-muted-foreground/50 mb-2" />
                      <p className="text-xs text-muted-foreground">
                        No notifications yet.
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                        Overtakes, receipt drops, invites, and squad chat alerts
                        show up here.
                      </p>
                    </div>
                  ) : (
                    items.map((notif) => {
                      const isUnread = notif.readAt === undefined;
                      return (
                        <button
                          key={notif._id}
                          type="button"
                          onClick={() =>
                            void handleNotificationClick(
                              notif._id,
                              notif.url,
                              isUnread
                            )
                          }
                          className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/50 ${
                            isUnread ? "bg-[#6366F1]/[0.05]" : ""
                          }`}
                        >
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                            {renderIcon(notif.type)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-xs leading-snug ${
                                  isUnread
                                    ? "font-medium text-foreground"
                                    : "text-foreground/85"
                                }`}
                              >
                                {notif.title}
                              </p>
                              {isUnread && (
                                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6366F1]" />
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground line-clamp-2">
                              {notif.body}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-muted-foreground/70">
                              {formatRelativeTime(notif.createdAt)}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
