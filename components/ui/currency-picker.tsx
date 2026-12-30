"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { CURRENCIES, getCurrencyInfo } from "@/lib/currency";

interface CurrencyPickerProps {
  value: string;
  onChange: (code: string) => void;
  suggestedCodes?: string[];
  className?: string;
}

export function CurrencyPicker({
  value,
  onChange,
  suggestedCodes = [],
  className = "",
}: CurrencyPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selected = getCurrencyInfo(value);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  const uniqueSuggested = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const code of suggestedCodes) {
      const upper = code.toUpperCase();
      if (!seen.has(upper)) {
        seen.add(upper);
        list.push(upper);
      }
    }
    return list.map((code) => getCurrencyInfo(code));
  }, [suggestedCodes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full h-10 inline-flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 text-sm text-foreground hover:border-ring/50 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <span className="font-mono font-medium text-xs text-[#6366F1]">
            {selected.symbol}
          </span>
          <span className="font-mono text-xs font-medium">{selected.code}</span>
          <span className="truncate text-xs text-muted-foreground hidden sm:inline">
            {selected.name}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 min-w-[240px] rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search currency (USD, GBP, NGN, Euro...)"
              className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
          </div>

          <div className="max-h-60 overflow-y-auto p-1">
            {!query.trim() && uniqueSuggested.length > 0 && (
              <div className="mb-1 pb-1 border-b border-border/80">
                <p className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Suggested
                </p>
                {uniqueSuggested.map((c) => {
                  const isSelected = c.code === selected.code;
                  return (
                    <button
                      key={`sug-${c.code}`}
                      type="button"
                      onClick={() => {
                        onChange(c.code);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-[#6366F1]/15 text-foreground"
                          : "hover:bg-secondary text-foreground"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="w-8 font-mono font-medium text-[#6366F1]">
                          {c.symbol}
                        </span>
                        <span className="font-mono font-medium">{c.code}</span>
                        <span className="truncate text-muted-foreground">
                          {c.name}
                        </span>
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                No currencies match &ldquo;{query}&rdquo;
              </p>
            ) : (
              filtered.map((c) => {
                const isSelected = c.code === selected.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      onChange(c.code);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? "bg-[#6366F1]/15 text-foreground"
                        : "hover:bg-secondary text-foreground"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-8 font-mono font-medium text-muted-foreground">
                        {c.symbol}
                      </span>
                      <span className="font-mono font-medium">{c.code}</span>
                      <span className="truncate text-muted-foreground">
                        {c.name}
                      </span>
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
