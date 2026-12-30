"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";

export default function SSOCallbackPage() {
  const clerk = useClerk();
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function completeOAuth() {
      try {
        await clerk.handleRedirectCallback({
          signInFallbackRedirectUrl: "/dashboard",
          signUpFallbackRedirectUrl: "/dashboard",
          signInForceRedirectUrl: "/dashboard",
          signUpForceRedirectUrl: "/dashboard",
        });
      } catch {
        if (active) {
          router.replace("/dashboard");
        }
      }
    }

    void completeOAuth();
    return () => {
      active = false;
    };
  }, [clerk, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
      <p className="text-sm">Completing sign-in...</p>
    </div>
  );
}
