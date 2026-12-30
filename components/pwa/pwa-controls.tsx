"use client";

import { useEffect, useState } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { Bell, BellRing, Download, Loader2 } from "lucide-react";
import { api } from "@/convex/_generated/api";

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

export function PwaControls() {
  const { isAuthenticated } = useConvexAuth();
  const saveSubscription = useMutation(api.push.saveSubscription);
  const removeSubscription = useMutation(api.push.removeSubscription);

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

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
        setPushError("Notification permission was denied in browser settings.");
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

      {isAuthenticated && pushSupported && vapidPublicKey && (
        <button
          type="button"
          disabled={pushBusy}
          onClick={() => void handleTogglePush()}
          title={
            pushError
              ? pushError
              : pushEnabled
              ? "Push notifications enabled — click to turn off"
              : "Enable instant push notifications for overtakes & invites"
          }
          aria-label={
            pushEnabled
              ? "Disable push notifications"
              : "Enable push notifications"
          }
          className={`relative h-8 w-8 inline-flex items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
            pushEnabled
              ? "border-[#6366F1]/50 bg-[#6366F1]/15 text-[#6366F1]"
              : "border-border bg-card text-muted-foreground hover:border-ring/50 hover:text-foreground"
          }`}
        >
          {pushBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : pushEnabled ? (
            <BellRing className="h-3.5 w-3.5" />
          ) : (
            <Bell className="h-3.5 w-3.5" />
          )}
          {pushEnabled && (
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          )}
        </button>
      )}
    </div>
  );
}
