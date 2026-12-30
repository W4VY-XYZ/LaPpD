"use client";

import { useEffect, useRef } from "react";
import { useAuth, useClerk } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";

export default function SSOCallbackPage() {
  const { isLoaded } = useAuth();
  const clerk = useClerk();
  const startedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || !clerk.loaded || startedRef.current) return;
    startedRef.current = true;

    async function completeOAuth() {
      let navigated = false;
      const navigate = async (to: string) => {
        navigated = true;
        try {
          await clerk.session?.getToken();
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          window.location.replace(to);
        }, 120);
      };

      try {
        await clerk.handleRedirectCallback(
          {
            signInForceRedirectUrl: "/dashboard",
            signUpForceRedirectUrl: "/dashboard",
            signInFallbackRedirectUrl: "/dashboard",
            signUpFallbackRedirectUrl: "/dashboard",
            continueSignUpUrl: "/sign-up?oauth=continue",
          },
          navigate
        );

        if (navigated) return;

        // 1. Session activated -> go straight to dashboard
        if (clerk.session) {
          window.location.replace("/dashboard");
          return;
        }

        // 2. OAuth succeeded and returned a verified email, only missing username
        const pendingSignUp = clerk.client?.signUp;
        if (
          pendingSignUp?.status === "missing_requirements" &&
          Boolean(pendingSignUp.emailAddress)
        ) {
          window.location.replace("/sign-up?oauth=continue");
          return;
        }

        // 3. OAuth was canceled or did not complete -> invalidate and return cleanly
        window.location.replace("/sign-up?oauth=failed");
      } catch {
        if (navigated) return;
        if (clerk.session) {
          window.location.replace("/dashboard");
        } else {
          window.location.replace("/sign-up?oauth=failed");
        }
      }
    }

    void completeOAuth();
  }, [isLoaded, clerk]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
      <p className="text-sm">Completing sign-in...</p>
    </div>
  );
}
