"use client";

import { useEffect, useRef } from "react";
import { useClerk } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";

export default function SSOCallbackPage() {
  const clerk = useClerk();
  const startedRef = useRef(false);

  useEffect(() => {
    if (!clerk.loaded || startedRef.current) return;
    startedRef.current = true;

    async function completeOAuth() {
      try {
        await clerk.handleRedirectCallback({
          signInForceRedirectUrl: "/dashboard",
          signUpForceRedirectUrl: "/dashboard",
          signInFallbackRedirectUrl: "/dashboard",
          signUpFallbackRedirectUrl: "/dashboard",
          continueSignUpUrl: "/sign-up?oauth=continue",
        });

        // If Clerk finished activating a session without navigating away, force dashboard
        if (clerk.session) {
          window.location.replace("/dashboard");
        }
      } catch {
        window.location.replace(
          clerk.session ? "/dashboard" : "/sign-up?oauth=continue"
        );
      }
    }

    void completeOAuth();
  }, [clerk]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
      <p className="text-sm">Completing sign-in...</p>
    </div>
  );
}
