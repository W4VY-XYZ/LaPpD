"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, LayoutGrid, LogOut } from "lucide-react";

interface AppHeaderProps {
  rightSlot?: React.ReactNode;
}

export function AppHeader({ rightSlot }: AppHeaderProps) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const displayName =
    user?.fullName ||
    user?.username ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "Account";
  const email = user?.primaryEmailAddress?.emailAddress || "";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-[#09090B]/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-2.5"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-[#111114] font-mono text-xs font-semibold text-[#6366F1] transition-colors group-hover:border-[#6366F1]/50">
              L
            </span>
            <span className="text-sm font-medium tracking-[0.14em] uppercase text-foreground">
              Lappd
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-[#18181C] hover:text-foreground transition-colors"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Arenas</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {rightSlot}

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-[#111114] pl-1.5 pr-2.5 py-1 text-xs text-foreground hover:border-zinc-700 transition-colors"
            >
              {user?.imageUrl ? (
                <img
                  src={user.imageUrl}
                  alt={displayName}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1C22] font-mono text-[10px] font-medium text-foreground">
                  {initials}
                </span>
              )}
              <span className="hidden sm:inline max-w-[120px] truncate font-medium">
                {displayName}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-[#111114] p-1.5 shadow-2xl"
                >
                  <div className="px-2.5 py-2 border-b border-border/80 mb-1">
                    <p className="text-xs font-medium text-foreground truncate">
                      {displayName}
                    </p>
                    {email && (
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {email}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOut({ redirectUrl: "/" })}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-muted-foreground hover:bg-[#18181C] hover:text-[#F43F5E] transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
