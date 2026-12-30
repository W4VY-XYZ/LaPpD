export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  defaultRatePerUsd: number;
  zeroDecimal?: boolean;
}

export const CURRENCIES: readonly CurrencyInfo[] = [
  { code: "USD", name: "US Dollar", symbol: "$", defaultRatePerUsd: 1 },
  { code: "EUR", name: "Euro", symbol: "€", defaultRatePerUsd: 0.92 },
  { code: "GBP", name: "British Pound", symbol: "£", defaultRatePerUsd: 0.79 },
  { code: "NGN", name: "Nigerian Naira", symbol: "₦", defaultRatePerUsd: 1600 },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$", defaultRatePerUsd: 1.38 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", defaultRatePerUsd: 1.54 },
  { code: "INR", name: "Indian Rupee", symbol: "₹", defaultRatePerUsd: 84 },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "₵", defaultRatePerUsd: 15.5 },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh", defaultRatePerUsd: 129 },
  { code: "ZAR", name: "South African Rand", symbol: "R", defaultRatePerUsd: 18.2 },
  { code: "EGP", name: "Egyptian Pound", symbol: "E£", defaultRatePerUsd: 49 },
  { code: "MAD", name: "Moroccan Dirham", symbol: "MAD", defaultRatePerUsd: 10 },
  { code: "XOF", name: "West African CFA Franc", symbol: "CFA", defaultRatePerUsd: 605, zeroDecimal: true },
  { code: "XAF", name: "Central African CFA Franc", symbol: "FCFA", defaultRatePerUsd: 605, zeroDecimal: true },
  { code: "AED", name: "UAE Dirham", symbol: "AED", defaultRatePerUsd: 3.67 },
  { code: "SAR", name: "Saudi Riyal", symbol: "SAR", defaultRatePerUsd: 3.75 },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", defaultRatePerUsd: 153, zeroDecimal: true },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", defaultRatePerUsd: 7.25 },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF", defaultRatePerUsd: 0.88 },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", defaultRatePerUsd: 1.34 },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", defaultRatePerUsd: 7.78 },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$", defaultRatePerUsd: 1.67 },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", defaultRatePerUsd: 5.8 },
  { code: "MXN", name: "Mexican Peso", symbol: "MX$", defaultRatePerUsd: 20.1 },
  { code: "ARS", name: "Argentine Peso", symbol: "ARS", defaultRatePerUsd: 1000 },
  { code: "COP", name: "Colombian Peso", symbol: "COP", defaultRatePerUsd: 4350 },
  { code: "CLP", name: "Chilean Peso", symbol: "CLP", defaultRatePerUsd: 960, zeroDecimal: true },
  { code: "KRW", name: "South Korean Won", symbol: "₩", defaultRatePerUsd: 1390, zeroDecimal: true },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp", defaultRatePerUsd: 15800 },
  { code: "PHP", name: "Philippine Peso", symbol: "₱", defaultRatePerUsd: 58.5 },
  { code: "THB", name: "Thai Baht", symbol: "฿", defaultRatePerUsd: 34.5 },
  { code: "VND", name: "Vietnamese Dong", symbol: "₫", defaultRatePerUsd: 25400, zeroDecimal: true },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", defaultRatePerUsd: 4.45 },
  { code: "TRY", name: "Turkish Lira", symbol: "₺", defaultRatePerUsd: 34.5 },
  { code: "PLN", name: "Polish Zloty", symbol: "zł", defaultRatePerUsd: 4.05 },
  { code: "SEK", name: "Swedish Krona", symbol: "kr", defaultRatePerUsd: 10.8 },
  { code: "NOK", name: "Norwegian Krone", symbol: "kr", defaultRatePerUsd: 11.0 },
  { code: "DKK", name: "Danish Krone", symbol: "kr", defaultRatePerUsd: 6.9 },
  { code: "CZK", name: "Czech Koruna", symbol: "Kč", defaultRatePerUsd: 23.8 },
  { code: "HUF", name: "Hungarian Forint", symbol: "Ft", defaultRatePerUsd: 380 },
  { code: "RON", name: "Romanian Leu", symbol: "lei", defaultRatePerUsd: 4.6 },
  { code: "ILS", name: "Israeli New Shekel", symbol: "₪", defaultRatePerUsd: 3.75 },
  { code: "PKR", name: "Pakistani Rupee", symbol: "Rs", defaultRatePerUsd: 278 },
  { code: "BDT", name: "Bangladeshi Taka", symbol: "৳", defaultRatePerUsd: 120 },
  { code: "LKR", name: "Sri Lankan Rupee", symbol: "Rs", defaultRatePerUsd: 295 },
  { code: "UAH", name: "Ukrainian Hryvnia", symbol: "₴", defaultRatePerUsd: 41.5 },
  { code: "TWD", name: "New Taiwan Dollar", symbol: "NT$", defaultRatePerUsd: 32.2 },
  { code: "TZS", name: "Tanzanian Shilling", symbol: "TSh", defaultRatePerUsd: 2650 },
  { code: "UGX", name: "Ugandan Shilling", symbol: "USh", defaultRatePerUsd: 3700, zeroDecimal: true },
  { code: "RWF", name: "Rwandan Franc", symbol: "RF", defaultRatePerUsd: 1360, zeroDecimal: true },
] as const;

export type CurrencyCode = string;

const CURRENCY_MAP = new Map<string, CurrencyInfo>(
  CURRENCIES.map((c) => [c.code, c])
);

export function getCurrencyInfo(code: string): CurrencyInfo {
  const upper = code.toUpperCase();
  return (
    CURRENCY_MAP.get(upper) ?? {
      code: upper,
      name: upper,
      symbol: upper,
      defaultRatePerUsd: 1,
    }
  );
}

export const COUNTRY_TO_CURRENCY: Record<string, string> = {
  US: "USD",
  NG: "NGN",
  GB: "GBP",
  UK: "GBP",
  CA: "CAD",
  AU: "AUD",
  IN: "INR",
  GH: "GHS",
  KE: "KES",
  ZA: "ZAR",
  EG: "EGP",
  MA: "MAD",
  AE: "AED",
  SA: "SAR",
  JP: "JPY",
  CN: "CNY",
  CH: "CHF",
  SG: "SGD",
  HK: "HKD",
  NZ: "NZD",
  BR: "BRL",
  MX: "MXN",
  AR: "ARS",
  CO: "COP",
  CL: "CLP",
  KR: "KRW",
  ID: "IDR",
  PH: "PHP",
  TH: "THB",
  VN: "VND",
  MY: "MYR",
  TR: "TRY",
  PL: "PLN",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  CZ: "CZK",
  HU: "HUF",
  RO: "RON",
  IL: "ILS",
  PK: "PKR",
  BD: "BDT",
  LK: "LKR",
  UA: "UAH",
  TW: "TWD",
  TZ: "TZS",
  UG: "UGX",
  RW: "RWF",
  // Eurozone
  DE: "EUR",
  FR: "EUR",
  ES: "EUR",
  IT: "EUR",
  NL: "EUR",
  BE: "EUR",
  PT: "EUR",
  IE: "EUR",
  AT: "EUR",
  FI: "EUR",
  GR: "EUR",
  LU: "EUR",
  SK: "EUR",
  SI: "EUR",
  EE: "EUR",
  LV: "EUR",
  LT: "EUR",
  CY: "EUR",
  MT: "EUR",
  HR: "EUR",
  // CFA zones
  SN: "XOF",
  CI: "XOF",
  BJ: "XOF",
  TG: "XOF",
  BF: "XOF",
  ML: "XOF",
  NE: "XOF",
  CM: "XAF",
  GA: "XAF",
  CG: "XAF",
  TD: "XAF",
};

export function currencyForCountry(countryCode?: string | null): string {
  if (!countryCode) return "USD";
  return COUNTRY_TO_CURRENCY[countryCode.trim().toUpperCase()] ?? "USD";
}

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

/**
 * Default conversion multiplier: how many units of `baseCurrency` equal 1 unit of `entryCurrency`.
 * Respects the room's agreed `baseRatePerUsd` (1 USD = X baseCurrency) when applicable.
 */
export function getDefaultExchangeRate(
  entryCurrency: CurrencyCode,
  baseCurrency: CurrencyCode,
  roomRatePerUsd: number
): number {
  const from = entryCurrency.toUpperCase();
  const to = baseCurrency.toUpperCase();
  if (from === to) return 1;

  const fromPerUsd =
    from === "USD"
      ? 1
      : from === to
        ? roomRatePerUsd
        : getCurrencyInfo(from).defaultRatePerUsd;

  const toPerUsd =
    to === "USD"
      ? 1
      : roomRatePerUsd > 0
        ? roomRatePerUsd
        : getCurrencyInfo(to).defaultRatePerUsd;

  if (from === "USD") {
    return toPerUsd;
  }
  if (to === "USD") {
    // When base is USD and entry is e.g. NGN, use roomRatePerUsd if entry is NGN, else catalog
    const denom = from === "NGN" && roomRatePerUsd > 1 ? roomRatePerUsd : fromPerUsd;
    return Number((1 / denom).toFixed(6));
  }

  return Number((toPerUsd / fromPerUsd).toFixed(4));
}

/**
 * Converts `originalAmountMinor` in `entryCurrency` into `baseCurrency` minor units
 * using `rateToBase` (units of baseCurrency per 1 unit of entryCurrency).
 */
export function normalizeMinorAmountWithRate(
  originalAmountMinor: number,
  entryCurrency: CurrencyCode,
  baseCurrency: CurrencyCode,
  rateToBase: number
): number {
  if (entryCurrency.toUpperCase() === baseCurrency.toUpperCase()) {
    return originalAmountMinor;
  }
  return Math.round(originalAmountMinor * rateToBase);
}

export function normalizeMinorAmount(
  originalAmountMinor: number,
  entryCurrency: CurrencyCode,
  baseCurrency: CurrencyCode,
  usdToNgnRate: number
): number {
  const rate = getDefaultExchangeRate(entryCurrency, baseCurrency, usdToNgnRate);
  return normalizeMinorAmountWithRate(
    originalAmountMinor,
    entryCurrency,
    baseCurrency,
    rate
  );
}

export function formatMinorCurrency(
  amountMinor: number,
  currency: CurrencyCode
): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.round(amountMinor) : 0;
  const isNegative = safeMinor < 0;
  const absMajor = Math.abs(safeMinor) / 100;
  const hasCents = Math.abs(safeMinor) % 100 !== 0;
  const info = getCurrencyInfo(currency);

  const showDecimals = info.zeroDecimal
    ? false
    : info.code === "NGN" || info.code === "KES" || info.code === "GHS" || info.code === "INR"
      ? hasCents
      : true;

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(absMajor);

  const needsSpace = /^[A-Z]{2,}$/.test(info.symbol);
  return `${isNegative ? "-" : ""}${info.symbol}${needsSpace ? " " : ""}${formatted}`;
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
