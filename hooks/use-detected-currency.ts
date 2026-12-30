"use client";

import { useEffect, useState } from "react";

interface DetectedGeo {
  countryCode: string;
  currencyCode: string;
}

const TIMEZONE_FALLBACK: Record<string, DetectedGeo> = {
  "Africa/Lagos": { countryCode: "NG", currencyCode: "NGN" },
  "Africa/Accra": { countryCode: "GH", currencyCode: "GHS" },
  "Africa/Nairobi": { countryCode: "KE", currencyCode: "KES" },
  "Africa/Johannesburg": { countryCode: "ZA", currencyCode: "ZAR" },
  "Africa/Cairo": { countryCode: "EG", currencyCode: "EGP" },
  "Europe/London": { countryCode: "GB", currencyCode: "GBP" },
  "Europe/Paris": { countryCode: "FR", currencyCode: "EUR" },
  "Europe/Berlin": { countryCode: "DE", currencyCode: "EUR" },
  "Europe/Madrid": { countryCode: "ES", currencyCode: "EUR" },
  "Europe/Rome": { countryCode: "IT", currencyCode: "EUR" },
  "Europe/Amsterdam": { countryCode: "NL", currencyCode: "EUR" },
  "Europe/Dublin": { countryCode: "IE", currencyCode: "EUR" },
  "Asia/Kolkata": { countryCode: "IN", currencyCode: "INR" },
  "Asia/Dubai": { countryCode: "AE", currencyCode: "AED" },
  "Asia/Tokyo": { countryCode: "JP", currencyCode: "JPY" },
  "Asia/Singapore": { countryCode: "SG", currencyCode: "SGD" },
  "America/Toronto": { countryCode: "CA", currencyCode: "CAD" },
  "America/Vancouver": { countryCode: "CA", currencyCode: "CAD" },
  "America/Sao_Paulo": { countryCode: "BR", currencyCode: "BRL" },
  "America/Mexico_City": { countryCode: "MX", currencyCode: "MXN" },
  "Australia/Sydney": { countryCode: "AU", currencyCode: "AUD" },
};

let cachedGeo: DetectedGeo | null = null;

function guessFromTimezone(): DetectedGeo {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_FALLBACK[tz]) {
      return TIMEZONE_FALLBACK[tz];
    }
  } catch {
    // ignore
  }
  return { countryCode: "US", currencyCode: "USD" };
}

export function useDetectedCurrency(): DetectedGeo {
  const [geo, setGeo] = useState<DetectedGeo>(
    () => cachedGeo ?? guessFromTimezone()
  );

  useEffect(() => {
    if (cachedGeo) return;
    let active = true;

    fetch("/api/geo")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DetectedGeo | null) => {
        if (!active || !data?.currencyCode) return;
        cachedGeo = data;
        setGeo(data);
      })
      .catch(() => {
        // keep timezone fallback
      });

    return () => {
      active = false;
    };
  }, []);

  return geo;
}
