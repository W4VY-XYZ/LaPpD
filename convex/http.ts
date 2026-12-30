import { httpRouter } from "convex/server";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

function buildCorsHeaders(request: Request): Headers {
  const headers = new Headers();
  const origin = request.headers.get("Origin");
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }
  headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  headers.set("Access-Control-Max-Age", "86400");
  return headers;
}

http.route({
  path: "/receipt",
  method: "OPTIONS",
  handler: httpAction(async (_ctx, request) => {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(request),
    });
  }),
});

http.route({
  path: "/receipt",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const corsHeaders = buildCorsHeaders(request);

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return new Response(JSON.stringify({ error: "Unauthenticated" }), {
        status: 401,
        headers: {
          ...Object.fromEntries(corsHeaders.entries()),
          "Content-Type": "application/json",
        },
      });
    }

    const url = new URL(request.url);
    const entryId = url.searchParams.get("entryId");
    if (!entryId) {
      return new Response(JSON.stringify({ error: "Missing entryId" }), {
        status: 400,
        headers: {
          ...Object.fromEntries(corsHeaders.entries()),
          "Content-Type": "application/json",
        },
      });
    }

    let storageId: Id<"_storage"> | null = null;
    try {
      storageId = await ctx.runQuery(
        internal.entries.getAuthorizedReceiptStorageId,
        {
          entryId: entryId as Id<"entries">,
          clerkId: identity.subject,
        }
      );
    } catch {
      return new Response(JSON.stringify({ error: "Invalid entryId" }), {
        status: 400,
        headers: {
          ...Object.fromEntries(corsHeaders.entries()),
          "Content-Type": "application/json",
        },
      });
    }

    if (!storageId) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: {
          ...Object.fromEntries(corsHeaders.entries()),
          "Content-Type": "application/json",
        },
      });
    }

    const blob = await ctx.storage.get(storageId);
    if (!blob) {
      return new Response(JSON.stringify({ error: "Receipt not found" }), {
        status: 404,
        headers: {
          ...Object.fromEntries(corsHeaders.entries()),
          "Content-Type": "application/json",
        },
      });
    }

    const responseHeaders = buildCorsHeaders(request);
    responseHeaders.set(
      "Content-Type",
      blob.type || "application/octet-stream"
    );
    responseHeaders.set("Cache-Control", "private, no-store");

    return new Response(blob, {
      status: 200,
      headers: responseHeaders,
    });
  }),
});

export default http;
