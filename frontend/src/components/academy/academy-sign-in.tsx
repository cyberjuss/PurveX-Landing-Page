"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import {
  AuthDivider,
  AuthError,
  AuthHeading,
  AuthMinimal,
  BackButton,
  GoogleMark,
  PasswordInput,
  AuthLegalNotice,
} from "@/components/auth/auth-minimal";
import { signInWithGoogle, signInWithPassword, signUpWithPassword } from "@/lib/portal-auth";
import { markAcademyWelcome } from "@/components/academy/academy-welcome";

function errorText(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback;
}

// Whether this browser has been through sign-in before. It is the best
// "first time here" signal available: a brand-new student opens on signup, a
// returning one on sign-in. Set the first time they continue.
const SEEN_KEY = "purvex-range-seen";

export function AcademySignIn({ configured }: { configured: boolean }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const busyRef = useRef(false);

  // Open on the right screen: a brand-new browser on signup, a returning one
  // on sign-in. Without this a first-time student was greeted with "Welcome
  // back" and a password field for an account they had not created yet.
  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {}
    let joining = false;
    try {
      joining = new URLSearchParams(window.location.search).get("join") === "1";
    } catch {}
    // A class join link always means a new student, whatever this browser
    // has done before.
    if (joining || !seen) setMode("signup");
  }, []);

  const markSeen = () => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {}
  };

  const returnTo = () => `${window.location.origin}${window.location.pathname}`;

  async function handleGoogle() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      markSeen();
      markAcademyWelcome();
      await signInWithGoogle(returnTo());
    } catch (err) {
      busyRef.current = false;
      setBusy(false);
      setError(errorText(err, "Could not start Google sign-in"));
    }
  }

  function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!value || !value.includes("@") || !value.includes(".")) {
      setError("Enter a valid email address");
      return;
    }
    markSeen();
    setEmail(value);
    setError(null);
    setStep("password");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busyRef.current) return;
    if (!password) {
      setError("Enter your password");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError("Use at least 8 characters");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      if (mode === "signin") {
        markAcademyWelcome();
        await signInWithPassword(email.trim(), password);
      } else {
        const { session } = await signUpWithPassword(email.trim(), password, returnTo());
        if (session) markAcademyWelcome();
        if (!session) setSentTo(email.trim());
      }
    } catch (err) {
      setError(errorText(err, mode === "signin" ? "Could not sign in" : "Could not create your account"));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function switchMode() {
    setMode(mode === "signin" ? "signup" : "signin");
    setError(null);
  }

  function back() {
    setStep("email");
    setPassword("");
    setError(null);
  }

  if (!configured) {
    return (
      <AuthMinimal product="Range">
        <AuthHeading sub="Email support@purvex.io and we will finish setting it up">Range sign-in is not ready yet</AuthHeading>
      </AuthMinimal>
    );
  }

  if (sentTo) {
    return (
      <AuthMinimal product="Range">
        <AuthHeading
          sub={
            <>
              We sent a confirmation link to <strong className="text-[#10192e]">{sentTo}</strong>. Confirm your email and you will land back in Range, signed in.
            </>
          }
        >
          Check your inbox
        </AuthHeading>
        <button
          type="button"
          className="am-secondary mt-8"
          onClick={() => {
            setSentTo(null);
            setMode("signin");
            back();
          }}
        >
          Back to sign in
        </button>
      </AuthMinimal>
    );
  }

  if (step === "email") {
    return (
      <AuthMinimal product="Range">
        <div key="email" className="am-step">
          <AuthHeading
            sub={
              mode === "signup"
                ? "Free to start, no card needed · One account for your course and your labs"
                : "Sign in with the email you use for Range"
            }
          >
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </AuthHeading>

          <form onSubmit={handleEmail} className="mt-7" noValidate>
            <input
              id="academy-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="am-input"
              aria-label="Email"
              aria-invalid={Boolean(error)}
              disabled={busy}
            />
            <AuthError>{error}</AuthError>
            <button type="submit" className="am-primary mt-4" disabled={busy}>
              Continue
            </button>
          </form>

          <AuthDivider />

          <button type="button" className="am-secondary" onClick={handleGoogle} disabled={busy}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleMark />}
            Continue with Google
          </button>

          {mode === "signup" && <AuthLegalNotice />}

          <p className="mt-8 text-center text-sm text-slate-600">
            {mode === "signin" ? "New to Range? " : "Already have an account? "}
            <button type="button" onClick={switchMode} className="am-link">
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </AuthMinimal>
    );
  }

  return (
    <AuthMinimal product="Range">
      <div key="password" className="am-step">
        <BackButton onClick={back} />
        <AuthHeading
          sub={
            <span className="flex items-center gap-2">
              <span className="truncate">{email}</span>
              <button type="button" onClick={back} className="am-link text-sm">Edit</button>
            </span>
          }
        >
          {mode === "signin" ? "Enter your password" : "Create a password"}
        </AuthHeading>

        <form onSubmit={handleSubmit} className="mt-7" noValidate>
          <PasswordInput
            id="academy-password"
            value={password}
            onChange={setPassword}
            placeholder={mode === "signin" ? "Password" : "At least 8 characters"}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            autoFocus
            invalid={Boolean(error)}
            disabled={busy}
            label="Password"
          />
          <AuthError>{error}</AuthError>
          <button type="submit" className="am-primary mt-4" disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                <span className="sr-only">{mode === "signin" ? "Signing in" : "Creating your account"}</span>
              </>
            ) : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        {mode === "signin" && (
          <p className="mt-6 text-sm">
            <Link href="/forgot-password?next=/range" className="am-link">
              Forgot password?
            </Link>
          </p>
        )}
      </div>
    </AuthMinimal>
  );
}
