import { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

const clerkDomain = env.CLERK_FRONTEND_API_URL ?? env.CLERK_JWT_ISSUER_DOMAIN;

if (!clerkDomain) {
  throw new Error(
    "Missing CLERK_FRONTEND_API_URL (or CLERK_JWT_ISSUER_DOMAIN) in Convex environment variables."
  );
}

export default {
  providers: [
    {
      domain: clerkDomain,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
