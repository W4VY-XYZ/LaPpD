"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";

export function ThemeToggle() {
  const { preference, cycleTheme } = useTheme();

  const label =
    preference === "system"
      ? "Theme: System (click to switch to Light)"
      : preference === "light"
        ? "Theme: Light (click to switch to Dark)"
        : "Theme: Dark (click to switch to System)";

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={label}
      aria-label={label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground hover:border-ring/50 transition-colors"
    >
      {preference === "system" ? (
        <Monitor className="h-3.5 w-3.5" />
      ) : preference === "light" ? (
        <Sun className="h-3.5 w-3.5" />
      ) : (
        <Moon className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
