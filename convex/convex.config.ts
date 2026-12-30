import { defineApp } from "convex/server";
import { v } from "convex/values";
import resend from "@convex-dev/resend/convex.config";

const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    RESEND_TEST_MODE: v.optional(v.string()),
    RESEND_FROM_EMAIL: v.optional(v.string()),
    APP_URL: v.optional(v.string()),
  },
});

app.use(resend);

export default app;
