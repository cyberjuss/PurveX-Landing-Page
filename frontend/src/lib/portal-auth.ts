"use client";

// Portal identity, backed directly by Supabase Auth. This account is scoped
// to purvex.io only (plan selection, billing, install access) — it is
// never used to authenticate against a customer's own PurveX instance. Each
// self-hosted instance keeps its own separate admin/user accounts, created
// via its own /setup bootstrap wizard, unrelated to this login entirely.

import { supabase } from "@/lib/supabase";
import type { Session, User } from "@supabase/supabase-js";

function requireSupabase() {
  if (!supabase) {
    throw new Error("Sign-in is not configured yet. Try again shortly.");
  }
  return supabase;
}

// Whether this browser has ever had a PurveX account on it. The portal opens
// on "Create your account" until it has, so a first-time visitor is never
// greeted with "Welcome back" and a password field for an account they have
// not made yet. Same question AcademySignIn asks before picking its mode.
const ACCOUNT_SEEN_KEY = "purvex-portal-seen";

export function markPortalAccount(): void {
  try {
    localStorage.setItem(ACCOUNT_SEEN_KEY, "1");
  } catch {}
}

export function hasPortalAccount(): boolean {
  try {
    return localStorage.getItem(ACCOUNT_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export async function signUpWithPassword(email: string, password: string, emailRedirectTo: string): Promise<{ user: User | null; session: Session | null; emailed: boolean }> {
  // Sent by our own branded route (see app/api/signup), not Supabase's default
  // template. The user confirms via the emailed link, so there is no session yet.
  // `emailed` is false when the account was created but the link did not go
  // out, which the page has to say rather than promise mail that never comes.
  const res = await fetch("/api/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, redirectTo: emailRedirectTo }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; emailed?: boolean };
  if (!res.ok) throw new Error(data.error || "Unable to create your account.");
  return { user: null, session: null, emailed: data.emailed !== false };
}

// Goes through /api/login rather than calling Supabase straight from the
// browser, so repeated failures against one address get locked out there --
// Supabase's own rate limits are per IP, not per account, so a patient or
// distributed spray never tripped anything. On success the session Supabase
// issued is handed to this browser's client with setSession, which is what
// signInWithPassword would have done directly; onAuthStateChange fires the
// same either way, so nothing downstream needs to know the difference.
export async function signInWithPassword(email: string, password: string): Promise<{ user: User | null; session: Session | null }> {
  const client = requireSupabase();
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string; session?: Session };
  if (!res.ok || !body.session) throw new Error(body.error || "Unable to sign in. Check your email and password.");
  const { data, error } = await client.auth.setSession({
    access_token: body.session.access_token,
    refresh_token: body.session.refresh_token,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  if (error) throw new Error(error.message);
}

export async function requestPasswordReset(email: string, redirectTo: string): Promise<void> {
  // Sent by our own branded route (see app/api/reset-password), not Supabase's
  // default template. The route always answers ok so it never reveals whether an
  // account exists for that email.
  const res = await fetch("/api/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, redirectTo }),
  });
  if (!res.ok) throw new Error("Unable to send reset email right now. Please try again.");
}

export async function resendConfirmation(email: string, redirectTo: string): Promise<void> {
  // For the account whose signup email never arrived. Sign-in answers "Email
  // not confirmed" until they click a link, and the first one is single-use.
  // The route always answers ok so it never reveals whether an account exists.
  const res = await fetch("/api/resend-confirmation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, redirectTo }),
  });
  if (!res.ok) throw new Error("Unable to send that email right now. Please try again.");
}

/**
 * Records what to call the student, on the account rather than in a table of
 * our own. getAcademyStudent already reads user_metadata on every request, so
 * the name reaches the greeting, the initials and the emails with no extra
 * read and no column to migrate. Best effort: a student who finished the
 * intake should not be told their answers failed to save over a display name.
 */
export async function updateDisplayName(fullName: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.updateUser({ data: { full_name: fullName } });
  if (error) console.error("display name not saved", error.message);
}

export async function updatePassword(newPassword: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  const client = requireSupabase();
  await client.auth.signOut();
}

export async function getCurrentUser(): Promise<User | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export async function hasRecoverySession(): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}
