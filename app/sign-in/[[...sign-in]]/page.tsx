"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth, useClerk, useSignIn } from "@clerk/nextjs";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleIcon } from "@/components/auth/google-icon";

type AuthMode = "otp" | "password";
type FlowStep =
  | "credentials"
  | "otp_verify"
  | "mfa_verify"
  | "reset_request"
  | "reset_code"
  | "reset_password";

function SignInForm() {
  const { isLoaded, isSignedIn } = useAuth();
  const clerk = useClerk();
  const { signIn, errors, fetchStatus } = useSignIn();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url") || "/dashboard";

  const [authMode, setAuthMode] = useState<AuthMode>("otp");
  const [step, setStep] = useState<FlowStep>("credentials");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [code, setCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      setIsRedirecting(true);
      const timer = window.setTimeout(() => {
        window.location.replace(redirectUrl);
      }, 80);
      return () => window.clearTimeout(timer);
    }
  }, [isLoaded, isSignedIn, redirectUrl]);

  const isLoading = fetchStatus === "fetching" || isRedirecting;

  const finalizeSession = async () => {
    setIsRedirecting(true);
    let targetUrl = redirectUrl;
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          return;
        }
        targetUrl = decorateUrl(redirectUrl);
      },
    });
    // Ensure Clerk's session cookie is flushed before hitting server-protected /dashboard
    try {
      await clerk.session?.getToken();
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      window.location.replace(targetUrl);
    }, 150);
  };

  // 1. Default: Passwordless OTP sign-in (works with email OR username)
  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const id = identifier.trim();
    if (!id) {
      setLocalError("Enter your email address or username.");
      return;
    }

    const { error: createErr } = await signIn.create({ identifier: id });
    if (createErr) {
      setLocalError(createErr.longMessage || createErr.message);
      return;
    }

    const { error: sendErr } = await signIn.emailCode.sendCode();
    if (sendErr) {
      setLocalError(sendErr.longMessage || sendErr.message);
      return;
    }

    setCode("");
    setStep("otp_verify");
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { error } = await signIn.emailCode.verifyCode({
      code: code.trim(),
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
      setCode("");
      setStep("mfa_verify");
      return;
    }

    if (signIn.status === "complete") {
      await finalizeSession();
    }
  };

  // 2. Alternative: Password sign-in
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
      setCode("");
      setStep("mfa_verify");
      return;
    }

    if (signIn.status === "complete") {
      await finalizeSession();
    }
  };

  // 3. Second-factor / device trust verification
  const handleVerifyMfa = async (e: FormEvent) => {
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

  // 4. Forgot password flow (Clerk native email reset code)
  const handleStartReset = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const id = identifier.trim();
    if (!id) {
      setLocalError("Enter your email address or username.");
      return;
    }

    const { error: createErr } = await signIn.create({ identifier: id });
    if (createErr) {
      setLocalError(createErr.longMessage || createErr.message);
      return;
    }

    const { error: sendErr } =
      await signIn.resetPasswordEmailCode.sendCode();
    if (sendErr) {
      setLocalError(sendErr.longMessage || sendErr.message);
      return;
    }

    setCode("");
    setStep("reset_code");
  };

  const handleVerifyResetCode = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { error } = await signIn.resetPasswordEmailCode.verifyCode({
      code: code.trim(),
    });
    if (error) {
      setLocalError(error.longMessage || error.message);
      return;
    }

    setNewPassword("");
    setStep("reset_password");
  };

  const handleSubmitNewPassword = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (newPassword.length < 15) {
      setLocalError("Password must be at least 15 characters.");
      return;
    }

    const { error } = await signIn.resetPasswordEmailCode.submitPassword({
      password: newPassword,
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

  const resetToCredentials = () => {
    setLocalError(null);
    setCode("");
    setStep("credentials");
    signIn.reset();
  };

  // Prevent any flash of sign-in page or transient errors once signed in / redirecting
  if (isRedirecting || (isLoaded && isSignedIn)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-[#6366F1]" />
        <p className="text-sm">Entering your arena...</p>
      </div>
    );
  }

  const globalError =
    localError ||
    errors.global?.[0]?.longMessage ||
    errors.global?.[0]?.message ||
    null;

  const signUpHref =
    redirectUrl !== "/dashboard"
      ? `/sign-up?redirect_url=${encodeURIComponent(redirectUrl)}`
      : "/sign-up";

  const titleMap: Record<FlowStep, string> = {
    credentials: "Welcome back",
    otp_verify: "Check your inbox",
    mfa_verify: "Verify this device",
    reset_request: "Reset your password",
    reset_code: "Enter reset code",
    reset_password: "Choose a new password",
  };

  const subtitleMap: Record<FlowStep, string> = {
    credentials:
      "Sign in with a one-time email code, your password, or Google.",
    otp_verify:
      "We sent a 6-digit sign-in code to the email linked to your account.",
    mfa_verify: "We sent a 6-digit verification code to your email address.",
    reset_request:
      "Enter your email or username and we'll send you a 6-digit reset code.",
    reset_code: "Enter the 6-digit code we sent to your email address.",
    reset_password: "Set a new passphrase (at least 15 characters).",
  };

  return (
    <AuthShell
      title={titleMap[step]}
      subtitle={subtitleMap[step]}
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
        {step === "otp_verify" || step === "mfa_verify" ? (
          <motion.form
            key={step}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.22 }}
            onSubmit={step === "otp_verify" ? handleVerifyOtp : handleVerifyMfa}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="otp-code"
                className="block text-xs font-medium text-muted-foreground"
              >
                6-digit code
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                autoFocus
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

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={resetToCredentials}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setLocalError(null);
                  if (step === "otp_verify") {
                    void signIn.emailCode.sendCode();
                  } else {
                    void signIn.mfa.sendEmailCode();
                  }
                }}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Resend code
              </button>
            </div>
          </motion.form>
        ) : step === "reset_request" ? (
          <motion.form
            key="reset_request"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.22 }}
            onSubmit={handleStartReset}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="reset-identifier"
                className="block text-xs font-medium text-muted-foreground"
              >
                Email or username
              </label>
              <input
                id="reset-identifier"
                type="text"
                autoComplete="username"
                required
                autoFocus
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="johndoe@domain.com or johndoe"
                className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
              />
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
                  <span>Send reset code</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={resetToCredentials}
              className="w-full inline-flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Back to sign in</span>
            </button>
          </motion.form>
        ) : step === "reset_code" ? (
          <motion.form
            key="reset_code"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.22 }}
            onSubmit={handleVerifyResetCode}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="reset-code"
                className="block text-xs font-medium text-muted-foreground"
              >
                Reset code
              </label>
              <input
                id="reset-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-sm font-mono tabular-nums tracking-[0.2em] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
              />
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
                  <span>Verify reset code</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={resetToCredentials}
              className="w-full inline-flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Start over</span>
            </button>
          </motion.form>
        ) : step === "reset_password" ? (
          <motion.form
            key="reset_password"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.22 }}
            onSubmit={handleSubmitNewPassword}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  New password
                </label>
                <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                  Min 15 chars
                </span>
              </div>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={15}
                autoFocus
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter a new memorable passphrase"
                className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
              />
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
                  <span>Update password &amp; sign in</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="credentials"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.22 }}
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

            {/* Method Toggle: Email OTP (default) vs Password */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("otp");
                  setLocalError(null);
                }}
                className={`h-8 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                  authMode === "otp"
                    ? "bg-[#6366F1] text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Email OTP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("password");
                  setLocalError(null);
                }}
                className={`h-8 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                  authMode === "password"
                    ? "bg-[#6366F1] text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Password</span>
              </button>
            </div>

            <form
              onSubmit={
                authMode === "otp" ? handleRequestOtp : handlePasswordSignIn
              }
              className="space-y-4"
            >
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
                  placeholder="johndoe@domain.com or johndoe"
                  className="w-full h-11 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
                {errors.fields.identifier && (
                  <p className="text-xs text-[#F43F5E]">
                    {errors.fields.identifier.message}
                  </p>
                )}
              </div>

              {authMode === "password" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-xs font-medium text-muted-foreground"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalError(null);
                        setStep("reset_request");
                      }}
                      className="text-[11px] text-[#6366F1] hover:text-[#818CF8] transition-colors font-medium"
                    >
                      Forgot password?
                    </button>
                  </div>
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
                    <span>
                      {authMode === "otp" ? "Send sign-in code" : "Sign in"}
                    </span>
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
