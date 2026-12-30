"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, useSignIn } from "@clerk/nextjs";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleIcon } from "@/components/auth/google-icon";

function SignInForm() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn, errors, fetchStatus } = useSignIn();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url") || "/dashboard";

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace(redirectUrl);
    }
  }, [isLoaded, isSignedIn, redirectUrl, router]);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const isLoading = fetchStatus === "fetching";
  const needsVerification =
    signIn.status === "needs_second_factor" ||
    signIn.status === "needs_client_trust";

  const finalizeSession = async () => {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          return;
        }
        const url = decorateUrl(redirectUrl);
        if (url.startsWith("http")) {
          window.location.href = url;
        } else {
          router.replace(url);
        }
      },
    });
  };

  const handlePasswordSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { error } = await signIn.password({
      identifier: identifier.trim(),
      password,
    });

    if (error) {
      setLocalError(error.longMessage || error.message);
      return;
    }

    if (
      signIn.status === "needs_second_factor" ||
      signIn.status === "needs_client_trust"
    ) {
      await signIn.mfa.sendEmailCode();
      return;
    }

    if (signIn.status === "complete") {
      await finalizeSession();
    }
  };

  const handleVerifyCode = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { error } = await signIn.mfa.verifyEmailCode({
      code: code.trim(),
    });

    if (error) {
      setLocalError(error.longMessage || error.message);
      return;
    }

    if (signIn.status === "complete") {
      await finalizeSession();
    }
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    const { error } = await signIn.sso({
      strategy: "oauth_google",
      redirectUrl,
      redirectCallbackUrl: "/sso-callback",
    });
    if (error) {
      setLocalError(error.longMessage || error.message);
    }
  };

  const globalError =
    localError ||
    errors.global?.[0]?.longMessage ||
    errors.global?.[0]?.message ||
    null;

  const signUpHref =
    redirectUrl !== "/dashboard"
      ? `/sign-up?redirect_url=${encodeURIComponent(redirectUrl)}`
      : "/sign-up";

  return (
    <AuthShell
      title={needsVerification ? "Verify this device" : "Welcome back"}
      subtitle={
        needsVerification
          ? "We sent a 6-digit verification code to your email address."
          : "Sign in to your arena to track receipts and live standings."
      }
      topRightPrompt={
        <>
          New to LaPpD?{" "}
          <Link
            href={signUpHref}
            className="text-foreground hover:text-[#6366F1] transition-colors font-medium"
          >
            Create an account
          </Link>
        </>
      }
      footer={
        <>
          New to LaPpD?{" "}
          <Link
            href={signUpHref}
            className="text-foreground hover:text-[#6366F1] transition-colors font-medium"
          >
            Create an account
          </Link>
        </>
      }
    >
      <AnimatePresence mode="wait">
        {needsVerification ? (
          <motion.form
            key="verify"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.25 }}
            onSubmit={handleVerifyCode}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="code"
                className="block text-xs font-medium text-muted-foreground"
              >
                Verification code
              </label>
              <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-sm font-mono tabular-nums tracking-[0.2em] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
              />
              {errors.fields.code && (
                <p className="text-xs text-[#F43F5E]">
                  {errors.fields.code.message}
                </p>
              )}
            </div>

            {globalError && (
              <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                {globalError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] text-sm font-medium text-white transition-colors disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>Verify and continue</span>
            </button>

            <button
              type="button"
              onClick={() => signIn.reset()}
              className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
            >
              Use a different account
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="credentials"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-sm font-medium text-foreground transition-colors disabled:opacity-50"
            >
              <GoogleIcon className="h-4 w-4 shrink-0" />
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-border" />
              <span className="px-3 text-[11px] uppercase tracking-widest text-muted-foreground">
                or
              </span>
              <div className="flex-1 border-t border-border" />
            </div>

            <form onSubmit={handlePasswordSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="identifier"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Email or username
                </label>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="johndoe@domain.com"
                  className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
                {errors.fields.identifier && (
                  <p className="text-xs text-[#F43F5E]">
                    {errors.fields.identifier.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
                {errors.fields.password && (
                  <p className="text-xs text-[#F43F5E]">
                    {errors.fields.password.message}
                  </p>
                )}
              </div>

              {globalError && (
                <p className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                  {globalError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6366F1] hover:bg-[#818CF8] text-sm font-medium text-white transition-colors disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
