"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Compass, LayoutGrid, LogOut } from "lucide-react";
import { LappdLogo } from "@/components/brand/lappd-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface AppHeaderProps {
  rightSlot?: React.ReactNode;
}

export function AppHeader({ rightSlot }: AppHeaderProps) {
  const pathname = usePathname();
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

  const isDashboard = pathname === "/dashboard";
  const isArenas = pathname === "/arenas";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4 sm:gap-6">
          <Link href="/dashboard" className="group inline-flex items-center">
            <LappdLogo size={28} wordmarkClassName="tracking-[0.14em]" />
          </Link>

          <nav className="flex items-center gap-1">
            <Link
              href="/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isDashboard
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">My Rooms</span>
            </Link>
            <Link
              href="/arenas"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isArenas
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Open Arenas</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {rightSlot}
          <ThemeToggle />

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card pl-1.5 pr-2.5 py-1 text-xs text-foreground hover:border-ring/50 transition-colors"
            >
              {user?.imageUrl ? (
                <img
                  src={user.imageUrl}
                  alt={displayName}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent font-mono text-[10px] font-medium text-foreground">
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
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card p-1.5 shadow-2xl"
                >
                  <div className="px-2.5 py-2 border-b border-border/80 mb-1">
                    <p className="text-xs font-medium text-foreground truncate">
                      {displayName}
                    </p>
                    {user?.username && (
                      <p className="text-[11px] font-mono text-muted-foreground truncate">
                        @{user.username}
                      </p>
                    )}
                    {email && (
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {email}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOut({ redirectUrl: "/" })}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-muted-foreground hover:bg-secondary hover:text-[#F43F5E] transition-colors"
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
