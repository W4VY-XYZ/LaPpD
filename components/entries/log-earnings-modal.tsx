"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  FileImage,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { CurrencyPicker } from "@/components/ui/currency-picker";
import { useDetectedCurrency } from "@/hooks/use-detected-currency";
import {
  ENTRY_CATEGORIES,
  formatMinorCurrency,
  getDefaultExchangeRate,
  normalizeMinorAmountWithRate,
  parseMajorToMinor,
  type CurrencyCode,
  type EntryCategory,
} from "@/lib/currency";
import { encryptReceiptFile } from "@/lib/crypto";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB

interface LogEarningsModalProps {
  open: boolean;
  onClose: () => void;
  roomId: Id<"rooms">;
  baseCurrency: CurrencyCode;
  usdToNgnRate: number;
  receiptKey?: string;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function LogEarningsModal({
  open,
  onClose,
  roomId,
  baseCurrency,
  usdToNgnRate,
  receiptKey,
}: LogEarningsModalProps) {
  const generateReceiptUploadUrl = useMutation(
    api.entries.generateReceiptUploadUrl
  );
  const ensureRoomReceiptKey = useMutation(api.rooms.ensureRoomReceiptKey);
  const createEntry = useMutation(api.entries.createEntry);
  const { currencyCode: detectedCurrency } = useDetectedCurrency();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<EntryCategory>("freelance");
  const [amountInput, setAmountInput] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>(baseCurrency);
  const [fxRateInput, setFxRateInput] = useState("1");
  const [earnedDate, setEarnedDate] = useState(getTodayIso());
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCurrency(baseCurrency);
    setFxRateInput("1");
  }, [baseCurrency]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleCurrencyChange = (nextCurrency: string) => {
    setCurrency(nextCurrency);
    const defaultRate = getDefaultExchangeRate(
      nextCurrency,
      baseCurrency,
      usdToNgnRate
    );
    setFxRateInput(String(defaultRate));
  };

  const parsedMinor = parseMajorToMinor(amountInput);
  const parsedRate =
    currency.toUpperCase() === baseCurrency.toUpperCase()
      ? 1
      : Number(fxRateInput);
  const normalizedPreviewMinor =
    parsedMinor !== null && Number.isFinite(parsedRate) && parsedRate > 0
      ? normalizeMinorAmountWithRate(
          parsedMinor,
          currency,
          baseCurrency,
          parsedRate
        )
      : null;

  const validateAndSetFile = (candidate: File | null) => {
    if (!candidate) return;
    if (!ALLOWED_IMAGE_TYPES.has(candidate.type)) {
      setError("Receipt must be a PNG, JPEG, or WebP image.");
      return;
    }
    if (candidate.size > MAX_FILE_BYTES) {
      setError("Receipt image must be 2MB or smaller.");
      return;
    }
    setError(null);
    setFile(candidate);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    validateAndSetFile(e.target.files?.[0] ?? null);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndSetFile(e.dataTransfer.files?.[0] ?? null);
  };

  const resetForm = () => {
    setTitle("");
    setCategory("freelance");
    setAmountInput("");
    setCurrency(baseCurrency);
    setFxRateInput("1");
    setEarnedDate(getTodayIso());
    setFile(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (parsedMinor === null) {
      setError("Enter a valid positive amount (up to 2 decimal places).");
      return;
    }
    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      setError("Enter a valid positive FX conversion rate.");
      return;
    }
    if (!file) {
      setError("Upload a proof-of-payment receipt or credit alert image.");
      return;
    }

    const earnedAt = Date.parse(`${earnedDate}T12:00:00.000Z`);
    if (Number.isNaN(earnedAt)) {
      setError("Select a valid earned date.");
      return;
    }

    setSubmitting(true);
    try {
      const activeKey =
        receiptKey || (await ensureRoomReceiptKey({ roomId }));
      const encryptedBlob = await encryptReceiptFile(file, activeKey);

      const uploadUrl = await generateReceiptUploadUrl({ roomId });
      const uploadResponse = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: encryptedBlob,
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload encrypted receipt. Please try again.");
      }

      const { storageId } = (await uploadResponse.json()) as {
        storageId: Id<"_storage">;
      };

      await createEntry({
        roomId,
        title: title.trim(),
        category,
        originalAmountMinor: parsedMinor,
        currency,
        fxRateOverride:
          currency.toUpperCase() === baseCurrency.toUpperCase()
            ? undefined
            : parsedRate,
        earnedAt,
        receiptStorageId: storageId,
        receiptEncrypted: true,
      });

      resetForm();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not log earnings. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-foreground">
                  Log Side-Hustle Earnings
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  New entries start as pending until a peer verifies your
                  receipt.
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
                  htmlFor="entry-title"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Title
                </label>
                <input
                  id="entry-title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Client landing page redesign"
                  className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-category"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Category
                  </label>
                  <select
                    id="entry-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as EntryCategory)
                    }
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    {ENTRY_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-date"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Earned date
                  </label>
                  <input
                    id="entry-date"
                    type="date"
                    required
                    value={earnedDate}
                    onChange={(e) => setEarnedDate(e.target.value)}
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-amount"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Amount ({currency})
                  </label>
                  <input
                    id="entry-amount"
                    type="text"
                    inputMode="decimal"
                    required
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder={currency === "USD" ? "250.00" : "150000"}
                    className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm font-mono tabular-nums text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-muted-foreground">
                    Currency
                  </span>
                  <CurrencyPicker
                    value={currency}
                    onChange={handleCurrencyChange}
                    suggestedCodes={[baseCurrency, detectedCurrency, "USD"]}
                  />
                </div>
              </div>

              {currency.toUpperCase() !== baseCurrency.toUpperCase() && (
                <div className="space-y-2 rounded-xl border border-border bg-background p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="entry-fx"
                      className="text-muted-foreground shrink-0"
                    >
                      Rate: 1 {currency} =
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="entry-fx"
                        type="number"
                        min="0.000001"
                        step="any"
                        required
                        value={fxRateInput}
                        onChange={(e) => setFxRateInput(e.target.value)}
                        className="w-24 h-8 rounded-lg border border-border bg-card px-2 text-right font-mono tabular-nums text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                      <span className="font-mono text-muted-foreground">
                        {baseCurrency}
                      </span>
                    </div>
                  </div>
                  {normalizedPreviewMinor !== null && (
                    <div className="flex items-center justify-between border-t border-border/80 pt-2">
                      <span className="text-muted-foreground">
                        Normalized total ({baseCurrency})
                      </span>
                      <span className="font-mono tabular-nums font-medium text-[#10B981]">
                        {formatMinorCurrency(
                          normalizedPreviewMinor,
                          baseCurrency
                        )}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">
                  Receipt or credit alert (PNG, JPEG, WebP · max 2MB · encrypted
                  before upload)
                </span>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {file && previewUrl ? (
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
                    <img
                      src={previewUrl}
                      alt="Receipt preview"
                      className="h-14 w-14 rounded-lg object-cover border border-border shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">
                        {file.name}
                      </p>
                      <p className="mt-0.5 font-mono tabular-nums text-[11px] text-muted-foreground">
                        {(file.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-[#F43F5E] transition-colors"
                      aria-label="Remove receipt"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-xl border border-dashed p-6 text-center transition-colors ${
                      isDragging
                        ? "border-[#6366F1] bg-[#6366F1]/10"
                        : "border-border bg-background hover:border-ring/50"
                    }`}
                  >
                    <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                      {isDragging ? (
                        <FileImage className="h-4 w-4 text-[#6366F1]" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-foreground">
                      Tap to upload or drop screenshot here
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Encrypted in-browser &amp; auto-deleted once all peers
                      review
                    </p>
                  </div>
                )}
              </div>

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
                      <span>Submit for Verification</span>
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
