"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Loader2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { CurrencyPicker } from "@/components/ui/currency-picker";
import { useDetectedCurrency } from "@/hooks/use-detected-currency";
import { getCurrencyInfo, type CurrencyCode } from "@/lib/currency";
import { generateRoomKeyBase64 } from "@/lib/crypto";

interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
}

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function CreateRoomModal({ open, onClose }: CreateRoomModalProps) {
  const router = useRouter();
  const createRoom = useMutation(api.rooms.createRoom);
  const { currencyCode: detectedCurrency } = useDetectedCurrency();

  const [name, setName] = useState("");
  const [baseCurrency, setBaseCurrency] =
    useState<CurrencyCode>(detectedCurrency);
  const [hasPickedCurrency, setHasPickedCurrency] = useState(false);
  const [ratePerUsd, setRatePerUsd] = useState(() =>
    String(getCurrencyInfo(detectedCurrency).defaultRatePerUsd)
  );
  const [startDate, setStartDate] = useState(() => getTodayIsoDate());
  const [endDate, setEndDate] = useState("");
  const [maxMembers, setMaxMembers] = useState("5");
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStartDate(getTodayIsoDate());
    }
  }, [open]);

  useEffect(() => {
    if (!hasPickedCurrency) {
      setBaseCurrency(detectedCurrency);
      setRatePerUsd(String(getCurrencyInfo(detectedCurrency).defaultRatePerUsd));
    }
  }, [detectedCurrency, hasPickedCurrency]);

  const handleCurrencyChange = (nextCode: string) => {
    setHasPickedCurrency(true);
    setBaseCurrency(nextCode);
    setRatePerUsd(String(getCurrencyInfo(nextCode).defaultRatePerUsd));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedRate = baseCurrency === "USD" ? 1 : Number(ratePerUsd);
    const parsedMax = Number(maxMembers);
    const startsAt = Date.parse(`${startDate}T00:00:00.000Z`);
    const endsAt = Date.parse(`${endDate}T23:59:59.999Z`);

    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      setError(`Enter a valid positive 1 USD to ${baseCurrency} exchange rate.`);
      return;
    }
    if (Number.isNaN(startsAt) || Number.isNaN(endsAt) || endsAt <= startsAt) {
      setError("End date must be after start date.");
      return;
    }

    setSubmitting(true);
    try {
      const roomId = await createRoom({
        name: name.trim(),
        baseCurrency,
        usdToNgnRate: parsedRate,
        startsAt,
        endsAt,
        maxMembers: Number.isInteger(parsedMax) ? parsedMax : 5,
        isOpen,
        receiptKey: generateRoomKeyBase64(),
      });
      onClose();
      router.push(`/room/${roomId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create room. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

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
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-foreground">
                  Create an Arena
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Set the season window, leaderboard currency, and agreed FX
                  rate.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="room-name"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Arena name
                </label>
                <input
                  id="room-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="2027 Hustle War"
                  className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-muted-foreground">
                    Base currency
                  </span>
                  <CurrencyPicker
                    value={baseCurrency}
                    onChange={handleCurrencyChange}
                    suggestedCodes={[detectedCurrency, "USD", "EUR", "GBP"]}
                  />
                </div>

                {baseCurrency !== "USD" ? (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fx-rate"
                      className="block text-xs font-medium text-muted-foreground"
                    >
                      1 USD in {baseCurrency}
                    </label>
                    <input
                      id="fx-rate"
                      type="number"
                      min="0.0001"
                      step="any"
                      required
                      value={ratePerUsd}
                      onChange={(e) => setRatePerUsd(e.target.value)}
                      className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm font-mono tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-muted-foreground">
                      FX Pivot
                    </span>
                    <div className="flex h-10 items-center rounded-xl border border-border bg-muted/60 px-3.5 font-mono text-xs text-muted-foreground">
                      USD base (1:1)
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="start-date"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Season start
                  </label>
                  <input
                    id="start-date"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="end-date"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Season end
                  </label>
                  <input
                    id="end-date"
                    type="date"
                    required
                    min={startDate || undefined}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="max-members"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Squad size limit
                </label>
                <select
                  id="max-members"
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                >
                  <option value="2">2 players (Head-to-Head)</option>
                  <option value="3">3 players</option>
                  <option value="4">4 players</option>
                  <option value="5">5 players (Default squad)</option>
                </select>
              </div>

              <label className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-3 cursor-pointer select-none">
                <div className="space-y-0.5">
                  <span className="block text-xs font-medium text-foreground">
                    List on Open Arenas
                  </span>
                  <span className="block text-[11px] leading-relaxed text-muted-foreground">
                    Allow other players to discover and join this room from Open
                    Arenas until all spots are filled.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isOpen}
                  onChange={(e) => setIsOpen(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-border accent-[#6366F1] shrink-0"
                />
              </label>

              {error && (
                <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 rounded-xl border border-border px-4 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] px-4 text-xs font-medium text-white transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>Launch Arena</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
