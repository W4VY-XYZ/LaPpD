"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, useSignUp } from "@clerk/nextjs";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Loader2, MailCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";

function SignUpForm() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signUp, errors, fetchStatus } = useSignUp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url") || "/dashboard";

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace(redirectUrl);
    }
  }, [isLoaded, isSignedIn, redirectUrl, router]);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const isLoading = fetchStatus === "fetching";
  const needsEmailVerification =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0;

  const finalizeSession = async () => {
    await signUp.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          return;
        }
        const url = decorateUrl(redirectUrl);
        if (url.startsWith("http")) {
          window.location.href = url;
        } else {
          router.push(url);
        }
      },
    });
  };

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { error } = await signUp.password({
      emailAddress: emailAddress.trim(),
      password,
      username: username.trim(),
      firstName: firstName.trim() || undefined,
      lastName: lastName.trim() || undefined,
    });

    if (error) {
      setLocalError(error.longMessage || error.message);
      return;
    }

    if (signUp.status === "complete") {
      await finalizeSession();
      return;
    }

    if (signUp.unverifiedFields.includes("email_address")) {
      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) {
        setLocalError(sendError.longMessage || sendError.message);
      }
    }
  };

  const handleVerifyEmail = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { error } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });

    if (error) {
      setLocalError(error.longMessage || error.message);
      return;
    }

    if (signUp.status === "complete") {
      await finalizeSession();
    }
  };

  const handleGoogleSignUp = async () => {
    setLocalError(null);
    const { error } = await signUp.sso({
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

  return (
    <AuthShell
      title={needsEmailVerification ? "Check your inbox" : "Create your account"}
      subtitle={
        needsEmailVerification
          ? `Enter the 6-digit verification code sent to ${emailAddress || "your email"}.`
          : "Set up your profile to launch a room or accept an invite."
      }
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={
              redirectUrl !== "/dashboard"
                ? `/sign-in?redirect_url=${encodeURIComponent(redirectUrl)}`
                : "/sign-in"
            }
            className="text-foreground hover:text-[#818CF8] transition-colors font-medium"
          >
            Sign in
          </Link>
        </>
      }
    >
      <AnimatePresence mode="wait">
        {needsEmailVerification ? (
          <motion.form
            key="verify-email"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.25 }}
            onSubmit={handleVerifyEmail}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="code"
                className="block text-xs font-medium text-muted-foreground"
              >
                Email verification code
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
                className="w-full h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-mono tabular-nums tracking-[0.2em] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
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
                <MailCheck className="h-4 w-4" />
              )}
              <span>Verify email</span>
            </button>

            <button
              type="button"
              onClick={() => void signUp.verifications.sendEmailCode()}
              disabled={isLoading}
              className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
            >
              Resend verification code
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="register"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={isLoading}
              className="w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-xl border border-border bg-secondary hover:bg-accent text-sm font-medium text-foreground transition-colors disabled:opacity-50"
            >
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-border" />
              <span className="px-3 text-[11px] uppercase tracking-widest text-muted-foreground">
                or
              </span>
              <div className="flex-1 border-t border-border" />
            </div>

            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="firstName"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    First name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Tunde"
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="lastName"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Last name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Adeyemi"
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="username"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  required
                  minLength={4}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="tundebuilds"
                  className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
                {errors.fields.username && (
                  <p className="text-xs text-[#F43F5E]">
                    {errors.fields.username.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
                {errors.fields.emailAddress && (
                  <p className="text-xs text-[#F43F5E]">
                    {errors.fields.emailAddress.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Password
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                    Min 15 chars
                  </span>
                </div>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={15}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Use a memorable passphrase"
                  className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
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
                    <span>Create account</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div id="clerk-captcha" />
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <SignUpForm />
    </Suspense>
  );
}
