"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MoreVertical, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __lappdInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type BrowserInstallKind = "ios-safari" | "ios-chrome" | "android-chrome" | "other";

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(true);
  const [browserKind, setBrowserKind] = useState<BrowserInstallKind>("other");
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Boolean((window.navigator as any).standalone);
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent;
    const isIosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isCriOS = /CriOS/i.test(ua);
    const isAndroid = /Android/i.test(ua);

    if (isIosDevice) {
      setBrowserKind(isCriOS ? "ios-chrome" : "ios-safari");
    } else if (isAndroid) {
      setBrowserKind("android-chrome");
    } else {
      setBrowserKind("other");
    }

    // Pick up any early beforeinstallprompt captured before React mounted
    if (window.__lappdInstallPrompt) {
      setDeferredPrompt(window.__lappdInstallPrompt);
    }

    const syncEarlyPrompt = () => {
      if (window.__lappdInstallPrompt) {
        setDeferredPrompt(window.__lappdInstallPrompt);
      }
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__lappdInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      window.__lappdInstallPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      setGuideOpen(false);
    };

    window.addEventListener("lappd-install-ready", syncEarlyPrompt);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("lappd-install-ready", syncEarlyPrompt);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    const promptToUse = deferredPrompt || window.__lappdInstallPrompt;
    if (promptToUse) {
      try {
        await promptToUse.prompt();
        const { outcome } = await promptToUse.userChoice;
        if (outcome === "accepted") {
          window.__lappdInstallPrompt = null;
          setIsInstalled(true);
          setDeferredPrompt(null);
        }
        return;
      } catch {
        // fall through to manual guide
      }
    }
    setGuideOpen(true);
  };

  return {
    isInstalled,
    browserKind,
    isIos: browserKind === "ios-safari" || browserKind === "ios-chrome",
    hasNativePrompt: Boolean(deferredPrompt),
    guideOpen,
    setGuideOpen,
    triggerInstall,
  };
}

export function InstallGuideModal({
  open,
  browserKind,
  onClose,
}: {
  open: boolean;
  browserKind: BrowserInstallKind;
  onClose: () => void;
}) {
  const isIosSafari = browserKind === "ios-safari";
  const isIosChrome = browserKind === "ios-chrome";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6366F1]/15 text-[#6366F1]">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    Add LaPpD to Home Screen
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Full-screen app experience &amp; instant push alerts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                aria-label="Close install guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIosSafari || isIosChrome ? (
              <ol className="space-y-3 text-xs text-muted-foreground">
                <li className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#6366F1]/15 font-mono text-[11px] font-semibold text-[#6366F1]">
                    1
                  </span>
                  <div className="leading-relaxed">
                    Tap the{" "}
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <Share className="h-3.5 w-3.5 text-[#6366F1]" /> Share
                    </span>{" "}
                    button{" "}
                    {isIosChrome
                      ? "in the top-right address bar of Chrome."
                      : "in Safari's bottom toolbar."}
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#6366F1]/15 font-mono text-[11px] font-semibold text-[#6366F1]">
                    2
                  </span>
                  <div className="leading-relaxed">
                    Scroll the share sheet and tap{" "}
                    <span className="font-medium text-foreground">
                      Add to Home Screen
                    </span>
                    .
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#6366F1]/15 font-mono text-[11px] font-semibold text-[#6366F1]">
                    3
                  </span>
                  <div className="leading-relaxed">
                    Tap <span className="font-medium text-foreground">Add</span>{" "}
                    in the top-right corner, then launch LaPpD from your home
                    screen.
                  </div>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-xs text-muted-foreground">
                <li className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#6366F1]/15 font-mono text-[11px] font-semibold text-[#6366F1]">
                    1
                  </span>
                  <div className="leading-relaxed">
                    Tap Chrome&apos;s menu{" "}
                    <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
                      <MoreVertical className="h-3.5 w-3.5" /> (top right)
                    </span>
                    .
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#6366F1]/15 font-mono text-[11px] font-semibold text-[#6366F1]">
                    2
                  </span>
                  <div className="leading-relaxed">
                    Tap{" "}
                    <span className="font-medium text-foreground">
                      Add to Home screen
                    </span>{" "}
                    or{" "}
                    <span className="font-medium text-foreground">
                      Install app
                    </span>
                    , then confirm.
                  </div>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full h-10 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] text-xs font-medium text-white transition-colors"
            >
              Got it
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
