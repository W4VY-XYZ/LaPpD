"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, useClerk, useSignUp } from "@clerk/nextjs";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Loader2, MailCheck, UserCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleIcon } from "@/components/auth/google-icon";

function SignUpForm() {
  const { isLoaded, isSignedIn } = useAuth();
  const clerk = useClerk();
  const { signUp, errors, fetchStatus } = useSignUp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url") || "/dashboard";
  const oauthParam = searchParams.get("oauth");
  const isOAuthContinue = oauthParam === "continue";
  const isOAuthFailed = oauthParam === "failed";

  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      setIsRedirecting(true);
      const timer = window.setTimeout(() => {
        window.location.replace(redirectUrl);
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [isLoaded, isSignedIn, redirectUrl]);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [redirectingToOAuth, setRedirectingToOAuth] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const termsRef = useRef<HTMLLabelElement | null>(null);
  const cleanedStaleRef = useRef(false);

  const flagMissingTerms = () => {
    setTermsError(true);
    termsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const isLoading =
    fetchStatus === "fetching" || redirectingToOAuth || isRedirecting;

  // OAuth truly succeeded only when Clerk redirected back to ?oauth=continue
  // with a verified email already populated and only profile fields (e.g. username) missing.
  const hasVerifiedOAuthSignUp =
    !redirectingToOAuth &&
    isOAuthContinue &&
    signUp.status === "missing_requirements" &&
    signUp.missingFields.length > 0 &&
    Boolean(signUp.emailAddress) &&
    !signUp.unverifiedFields.includes("email_address");

  // Auto-invalidate any stale, canceled, or failed sign-up attempt on load
  useEffect(() => {
    if (!isLoaded || isSignedIn || redirectingToOAuth || cleanedStaleRef.current) {
      return;
    }

    if (isOAuthFailed) {
      cleanedStaleRef.current = true;
      signUp.reset();
      setLocalError("Google sign-up was not completed. Please try again.");
      router.replace("/sign-up");
      return;
    }

    if (isOAuthContinue && !hasVerifiedOAuthSignUp) {
      cleanedStaleRef.current = true;
      signUp.reset();
      router.replace("/sign-up");
      return;
    }

    // Normal visit to /sign-up with a leftover incomplete OAuth sign-up in storage
    if (
      !isOAuthContinue &&
      signUp.status === "missing_requirements" &&
      signUp.missingFields.length > 0
    ) {
      cleanedStaleRef.current = true;
      signUp.reset();
    }
  }, [
    isLoaded,
    isSignedIn,
    redirectingToOAuth,
    isOAuthContinue,
    isOAuthFailed,
    hasVerifiedOAuthSignUp,
    signUp,
    router,
  ]);

  const needsMissingFields = hasVerifiedOAuthSignUp;

  const needsEmailVerification =
    !redirectingToOAuth &&
    signUp.status === "missing_requirements" &&
    signUp.missingFields.length === 0 &&
    signUp.unverifiedFields.includes("email_address");

  const finalizeSession = async () => {
    setIsRedirecting(true);
    let targetUrl = redirectUrl;
    await signUp.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          return;
        }
        targetUrl = decorateUrl(redirectUrl);
      },
    });
    // Flush Clerk's session cookie before requesting server-protected /dashboard
    try {
      await clerk.session?.getToken();
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      window.location.replace(targetUrl);
    }, 150);
  };

  // Auto-finalize if an OAuth round-trip already satisfied every requirement
  useEffect(() => {
    if (signUp.status === "complete" && !isSignedIn) {
      void finalizeSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signUp.status]);

  const handleCompleteMissingFields = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const payload: {
      username?: string;
      firstName?: string;
      lastName?: string;
    } = {};

    if (signUp.missingFields.includes("username")) {
      const cleaned = username.trim();
      if (cleaned.length < 4) {
        setLocalError("Username must be at least 4 characters.");
        return;
      }
      payload.username = cleaned;
    }
    if (signUp.missingFields.includes("first_name") && firstName.trim()) {
      payload.firstName = firstName.trim();
    }
    if (signUp.missingFields.includes("last_name") && lastName.trim()) {
      payload.lastName = lastName.trim();
    }

    const { error } = await signUp.update(payload);
    if (error) {
      setLocalError(error.longMessage || error.message);
      return;
    }

    if (signUp.status === "complete") {
      await finalizeSession();
      return;
    }

    if (
      signUp.missingFields.length === 0 &&
      signUp.unverifiedFields.includes("email_address")
    ) {
      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) {
        setLocalError(sendError.longMessage || sendError.message);
      }
    }
  };

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!acceptedTerms) {
      flagMissingTerms();
      return;
    }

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

    if (!acceptedTerms) {
      flagMissingTerms();
      return;
    }

    setRedirectingToOAuth(true);
    const { error } = await signUp.sso({
      strategy: "oauth_google",
      redirectUrl,
      redirectCallbackUrl: "/sso-callback",
    });
    if (error) {
      setRedirectingToOAuth(false);
      setLocalError(error.longMessage || error.message);
    }
  };

  const globalError =
    localError ||
    errors.global?.[0]?.longMessage ||
    errors.global?.[0]?.message ||
    null;

  const signInHref =
    redirectUrl !== "/dashboard"
      ? `/sign-in?redirect_url=${encodeURIComponent(redirectUrl)}`
      : "/sign-in";

  if (isRedirecting || (isLoaded && isSignedIn)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
        <p className="text-sm">Entering your arena...</p>
      </div>
    );
  }

  if (isOAuthContinue && !isLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
        <p className="text-sm">Setting up your profile...</p>
      </div>
    );
  }

  return (
    <AuthShell
      title={
        needsMissingFields
          ? "Finish setting up your profile"
          : needsEmailVerification
            ? "Check your inbox"
            : "Create your account"
      }
      subtitle={
        needsMissingFields
          ? "Pick a username to finish connecting your Google account."
          : needsEmailVerification
            ? `Enter the 6-digit verification code sent to ${emailAddress || "your email"}.`
            : "Set up your profile to launch an arena or accept an invite."
      }
      topRightPrompt={
        <>
          Already have an account?{" "}
          <Link
            href={signInHref}
            className="text-foreground hover:text-[#6366F1] transition-colors font-medium"
          >
            Sign in
          </Link>
        </>
      }
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={signInHref}
            className="text-foreground hover:text-[#6366F1] transition-colors font-medium"
          >
            Sign in
          </Link>
        </>
      }
    >
      <AnimatePresence mode="wait">
        {needsMissingFields ? (
          <motion.form
            key="missing-fields"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.25 }}
            onSubmit={handleCompleteMissingFields}
            className="space-y-4"
          >
            {signUp.missingFields.includes("username") && (
              <div className="space-y-1.5">
                <label
                  htmlFor="oauth-username"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Username
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    @
                  </span>
                  <input
                    id="oauth-username"
                    type="text"
                    autoComplete="username"
                    required
                    minLength={4}
                    autoFocus
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="johndoe"
                    className="w-full h-11 rounded-xl border border-border bg-card pl-8 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Lowercase letters, numbers, hyphens, and underscores (min 4
                  chars).
                </p>
                {errors.fields.username && (
                  <p className="text-xs text-[#F43F5E]">
                    {errors.fields.username.message}
                  </p>
                )}
              </div>
            )}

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
                  <UserCheck className="h-4 w-4" />
                  <span>Continue to Dashboard</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => signUp.reset()}
              className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
            >
              Start over
            </button>
          </motion.form>
        ) : needsEmailVerification ? (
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
            className="space-y-4"
          >
            {/* Required Terms & Privacy Acceptance */}
            <motion.label
              ref={termsRef}
              animate={
                termsError ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }
              }
              transition={{ duration: 0.32 }}
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 cursor-pointer select-none transition-colors ${
                termsError
                  ? "border-[#F43F5E] bg-[#F43F5E]/10 ring-2 ring-[#F43F5E]/25"
                  : "border-border bg-card/60"
              }`}
            >
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  if (e.target.checked) {
                    setTermsError(false);
                  }
                }}
                className="mt-0.5 h-4 w-4 rounded border-border accent-[#6366F1] shrink-0"
              />
              <span className="text-xs leading-relaxed text-muted-foreground">
                I agree to the{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="text-foreground underline underline-offset-2 hover:text-[#6366F1]"
                >
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link
                  href="/TOS"
                  target="_blank"
                  className="text-foreground underline underline-offset-2 hover:text-[#6366F1]"
                >
                  Terms of Service
                </Link>
                .
                {termsError && (
                  <span className="mt-1 block text-[11px] font-medium text-[#F43F5E]">
                    Please check this box to continue.
                  </span>
                )}
              </span>
            </motion.label>

            <button
              type="button"
              onClick={handleGoogleSignUp}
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
                    placeholder="John"
                    className="w-full h-10 rounded-xl border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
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
                    placeholder="Doe"
                    className="w-full h-10 rounded-xl border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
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
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    @
                  </span>
                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    required
                    minLength={4}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="johndoe"
                    className="w-full h-10 rounded-xl border border-border bg-card pl-8 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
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
                  placeholder="johndoe@domain.com"
                  className="w-full h-10 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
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
                  className="w-full h-10 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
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
