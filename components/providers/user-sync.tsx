"use client";

import { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { useConvexAuth, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

export function UserSync() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { isLoaded: isUserLoaded, user } = useUser();
  const syncUser = useMutation(api.users.syncUser);
  const lastSignatureRef = useRef<string | null>(null);

  const name =
    user?.fullName?.trim() ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.username ||
    undefined;
  const username = user?.username || undefined;
  const email = user?.primaryEmailAddress?.emailAddress || undefined;
  const avatarUrl = user?.imageUrl || undefined;

  useEffect(() => {
    if (isLoading || !isUserLoaded) return;

    if (!isAuthenticated || !user) {
      lastSignatureRef.current = null;
      return;
    }

    const signature = JSON.stringify({
      id: user.id,
      name,
      username,
      email,
      avatarUrl,
    });

    if (lastSignatureRef.current === signature) return;
    lastSignatureRef.current = signature;

    void syncUser({
      name,
      username,
      email,
      avatarUrl,
    }).catch(() => {
      lastSignatureRef.current = null;
    });
  }, [
    isAuthenticated,
    isLoading,
    isUserLoaded,
    user,
    name,
    username,
    email,
    avatarUrl,
    syncUser,
  ]);

  return null;
}
