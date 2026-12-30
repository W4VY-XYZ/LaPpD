import { NextRequest, NextResponse } from "next/server";
import { currencyForCountry } from "@/lib/currency";

export async function GET(request: NextRequest) {
  // Cloudflare Workers injects cf-ipcountry automatically on every edge request
  const cfCountry =
    request.headers.get("cf-ipcountry") ||
    request.headers.get("x-vercel-ip-country");

  let countryCode =
    cfCountry && cfCountry !== "XX" && cfCountry !== "T1"
      ? cfCountry.toUpperCase()
      : null;

  // Fallback for local development using Accept-Language region subtag (e.g. en-NG, en-GB)
  if (!countryCode) {
    const acceptLang = request.headers.get("accept-language") ?? "";
    const match = acceptLang.match(/[a-z]{2}-([A-Z]{2})/);
    if (match?.[1]) {
      countryCode = match[1].toUpperCase();
    }
  }

  const currencyCode = currencyForCountry(countryCode);

  return NextResponse.json(
    {
      countryCode: countryCode ?? "US",
      currencyCode,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=3600",
      },
    }
  );
}
