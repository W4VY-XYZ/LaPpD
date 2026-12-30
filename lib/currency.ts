export type CurrencyCode = "NGN" | "USD";

export const ENTRY_CATEGORIES = [
  { value: "freelance", label: "Freelance" },
  { value: "saas", label: "SaaS / Product" },
  { value: "design", label: "Design" },
  { value: "content", label: "Content" },
  { value: "consulting", label: "Consulting" },
  { value: "other", label: "Other" },
] as const;

export type EntryCategory = (typeof ENTRY_CATEGORIES)[number]["value"];

/**
 * Integer-safe string parser converting major units (e.g. "150000" or "125.50")
 * into minor units (kobo / cents) without float precision drift.
 */
export function parseMajorToMinor(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [wholePart, fracPart = ""] = cleaned.split(".");
  const paddedFrac = (fracPart + "00").slice(0, 2);
  const whole = Number.parseInt(wholePart, 10);
  const cents = Number.parseInt(paddedFrac, 10);

  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(cents)) {
    return null;
  }

  const minor = whole * 100 + cents;
  if (!Number.isSafeInteger(minor) || minor <= 0) {
    return null;
  }
  return minor;
}

export function normalizeMinorAmount(
  originalAmountMinor: number,
  entryCurrency: CurrencyCode,
  baseCurrency: CurrencyCode,
  usdToNgnRate: number
): number {
  if (entryCurrency === baseCurrency) {
    return originalAmountMinor;
  }
  if (entryCurrency === "USD" && baseCurrency === "NGN") {
    return Math.round(originalAmountMinor * usdToNgnRate);
  }
  return Math.round(originalAmountMinor / usdToNgnRate);
}

export function formatMinorCurrency(
  amountMinor: number,
  currency: CurrencyCode
): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.round(amountMinor) : 0;
  const isNegative = safeMinor < 0;
  const absMajor = Math.abs(safeMinor) / 100;
  const hasCents = Math.abs(safeMinor) % 100 !== 0;

  if (currency === "NGN") {
    const formatted = new Intl.NumberFormat("en-NG", {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: hasCents ? 2 : 0,
    }).format(absMajor);
    return `${isNegative ? "-" : ""}₦${formatted}`;
  }

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absMajor);
  return `${isNegative ? "-" : ""}$${formatted}`;
}

export function formatSeasonWindow(startsAt: number, endsAt: number): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  if (
    start.getUTCFullYear() === end.getUTCFullYear() &&
    start.getUTCMonth() === 0 &&
    start.getUTCDate() === 1 &&
    end.getUTCMonth() === 11 &&
    end.getUTCDate() === 31
  ) {
    return `${start.getUTCFullYear()} Season`;
  }

  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${fmt.format(start)} - ${fmt.format(end)}`;
}

export function getConvexSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_CONVEX_SITE_URL) {
    return process.env.NEXT_PUBLIC_CONVEX_SITE_URL.replace(/\/$/, "");
  }
  const cloudUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
  return cloudUrl.replace(/\.convex\.cloud\/?$/, ".convex.site");
}
