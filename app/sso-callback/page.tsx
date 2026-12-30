"use client";

import { useEffect } from "react";
import { useClerk } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";

export default function SSOCallbackPage() {
  const clerk = useClerk();

  useEffect(() => {
    void clerk.handleRedirectCallback({
      signInFallbackRedirectUrl: "/dashboard",
      signUpFallbackRedirectUrl: "/dashboard",
    });
  }, [clerk]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
      <p className="text-sm">Completing sign-in...</p>
    </div>
  );
}
