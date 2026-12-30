"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

const PULL_THRESHOLD = 72;
const MAX_PULL = 110;

function isInsideScrollableElement(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      el.scrollHeight > el.clientHeight &&
      el.scrollTop > 0
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function PullToRefresh() {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const distanceRef = useRef(0);

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      if (refreshing || e.touches.length !== 1) return;
      if (window.scrollY > 0) return;
      if (isInsideScrollableElement(e.target)) return;

      startYRef.current = e.touches[0].clientY;
      startXRef.current = e.touches[0].clientX;
      pullingRef.current = true;
      distanceRef.current = 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!pullingRef.current || startYRef.current === null || startXRef.current === null) {
        return;
      }
      if (window.scrollY > 0) {
        pullingRef.current = false;
        distanceRef.current = 0;
        setPullDistance(0);
        return;
      }

      const dy = e.touches[0].clientY - startYRef.current;
      const dx = Math.abs(e.touches[0].clientX - startXRef.current);

      // Ignore upward swipes or horizontal gestures (like swipe-to-reply in chat)
      if (dy <= 0 || dx > dy) {
        if (distanceRef.current > 0) {
          distanceRef.current = 0;
          setPullDistance(0);
        }
        return;
      }

      // Smooth rubber-band resistance
      const damped = Math.min(MAX_PULL, Math.round(dy * 0.48));
      distanceRef.current = damped;
      setPullDistance(damped);
    };

    const handleTouchEnd = () => {
      if (!pullingRef.current) return;
      pullingRef.current = false;
      startYRef.current = null;
      startXRef.current = null;

      if (distanceRef.current >= PULL_THRESHOLD) {
        setRefreshing(true);
        setPullDistance(56);
        window.setTimeout(() => {
          window.location.reload();
        }, 180);
      } else {
        distanceRef.current = 0;
        setPullDistance(0);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [refreshing]);

  if (pullDistance <= 4 && !refreshing) {
    return null;
  }

  const ready = pullDistance >= PULL_THRESHOLD;
  const rotation = Math.min(360, Math.round((pullDistance / PULL_THRESHOLD) * 240));

  return (
    <div
      aria-live="polite"
      style={{
        top: "env(safe-area-inset-top)",
        transform: `translate(-50%, ${Math.max(12, pullDistance - 12)}px)`,
        transition:
          pullingRef.current && !refreshing
            ? "none"
            : "transform 180ms ease-out",
      }}
      className="fixed left-1/2 z-50 pointer-events-none"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/95 backdrop-blur-md px-3.5 py-1.5 shadow-xl text-xs font-medium text-foreground">
        {refreshing ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366F1]" />
            <span>Refreshing...</span>
          </>
        ) : (
          <>
            <RefreshCw
              style={{ transform: `rotate(${rotation}deg)` }}
              className={`h-3.5 w-3.5 transition-colors ${
                ready ? "text-[#10B981]" : "text-[#6366F1]"
              }`}
            />
            <span className="text-[11px] text-muted-foreground">
              {ready ? "Release to refresh" : "Pull to refresh"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
