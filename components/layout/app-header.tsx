"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Compass,
  LayoutGrid,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Sun,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { LappdLogo } from "@/components/brand/lappd-logo";
import { PwaControls } from "@/components/pwa/pwa-controls";
import {
  useTheme,
  type ThemePreference,
} from "@/components/providers/theme-provider";

interface AppHeaderProps {
  rightSlot?: React.ReactNode;
}

function abbreviateName(raw: string): string {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Account";
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() ?? "";
  return lastInitial ? `${parts[0]} ${lastInitial}.` : parts[0];
}

export function AppHeader({ rightSlot }: AppHeaderProps) {
  const pathname = usePathname();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { isAuthenticated } = useConvexAuth();
  const { preference, setPreference } = useTheme();
  const currentUser = useQuery(
    api.users.current,
    isAuthenticated ? {} : "skip"
  );
  const updateDisplayName = useMutation(api.users.updateDisplayName);

  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
        setEditingName(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const fallbackClerkName = abbreviateName(
    user?.fullName ||
      user?.username ||
      user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
      "Account"
  );
  const displayName = currentUser?.name || fallbackClerkName;
  const email =
    currentUser?.email || user?.primaryEmailAddress?.emailAddress || "";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isDashboard = pathname === "/dashboard";
  const isArenas = pathname === "/arenas";

  const startEditingName = () => {
    setNameDraft(displayName);
    setNameError(null);
    setEditingName(true);
  };

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    setNameError(null);
    const trimmed = nameDraft.trim();
    if (trimmed.length < 2 || trimmed.length > 40) {
      setNameError("Name must be 2-40 characters.");
      return;
    }
    setSavingName(true);
    try {
      await updateDisplayName({ name: trimmed });
      setEditingName(false);
    } catch (err) {
      setNameError(
        err instanceof Error ? err.message : "Could not update name."
      );
    } finally {
      setSavingName(false);
    }
  };

  const themeOptions: Array<{
    value: ThemePreference;
    label: string;
    icon: typeof Sun;
  }> = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "Auto", icon: Monitor },
  ];

  return (
    <header
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className="sticky top-0 z-30 border-b border-border/80 bg-background/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link
            href="/dashboard"
            className="group inline-flex items-center shrink-0"
          >
            <LappdLogo size={28} wordmarkClassName="tracking-[0.14em]" />
          </Link>

          {/* Desktop Navigation (moves into profile menu on small mobile screens to keep header uncluttered) */}
          <nav className="hidden sm:flex items-center gap-1">
            <Link
              href="/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isDashboard
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>My Rooms</span>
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

        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
          <PwaControls />

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-border bg-card pl-1.5 pr-2 sm:pr-2.5 py-1 text-xs text-foreground hover:border-ring/50 transition-colors"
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
                  className="absolute right-0 mt-2 w-64 rounded-xl border border-border bg-card p-2 shadow-2xl z-50"
                >
                  {/* Profile Info + Inline Edit Name */}
                  <div className="px-2 py-2 border-b border-border/80 mb-1.5">
                    {editingName ? (
                      <form onSubmit={handleSaveName} className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={nameDraft}
                            onChange={(e) => setNameDraft(e.target.value)}
                            maxLength={40}
                            autoFocus
                            placeholder="Display name"
                            className="w-full h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                          <button
                            type="submit"
                            disabled={savingName}
                            className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg bg-[#6366F1] text-white hover:bg-[#818CF8] disabled:opacity-50"
                            aria-label="Save name"
                          >
                            {savingName ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingName(false)}
                            className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
                            aria-label="Cancel edit"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {nameError && (
                          <p className="text-[11px] text-[#F43F5E]">
                            {nameError}
                          </p>
                        )}
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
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
                        {isAuthenticated && (
                          <button
                            type="button"
                            onClick={startEditingName}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors shrink-0"
                            title="Edit display name"
                            aria-label="Edit display name"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Mobile Navigation Links */}
                  <div className="sm:hidden border-b border-border/80 pb-1.5 mb-1.5 space-y-0.5">
                    <Link
                      href="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        isDashboard
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span>My Rooms</span>
                    </Link>
                    <Link
                      href="/arenas"
                      onClick={() => setMenuOpen(false)}
                      className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        isArenas
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      }`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>Open Arenas</span>
                    </Link>
                  </div>

                  {/* Theme Switcher inside Profile Menu */}
                  <div className="px-2 py-2 border-b border-border/80 mb-1.5">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
                      Appearance
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-background p-0.5">
                      {themeOptions.map((opt) => {
                        const Icon = opt.icon;
                        const active = preference === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setPreference(opt.value)}
                            className={`h-7 inline-flex items-center justify-center gap-1 rounded-md text-[11px] font-medium transition-colors ${
                              active
                                ? "bg-[#6366F1] text-white"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <Icon className="h-3 w-3" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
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
