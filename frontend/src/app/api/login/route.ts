import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { clientKey, throttle } from "@/lib/auth-guard";

export const runtime = "nodejs";

// Password sign-in goes through here instead of straight to Supabase from the
// browser, so a brute force against one address can be stopped before the
// password is even checked -- Supabase's own rate limits are per IP, not per
// account, so a spray spread across sources (or just patient) never tripped
// anything.
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

// A Postgres function this code calls that the database has not got yet
// (same check as academy-usage.ts -- the SQL has to be run by hand once).
const missingFunction = (code?: string) => code === "PGRST202" || code === "42883";

// Last resort when Supabase is not configured at all, or the lockout functions
// are not installed yet: per-process, so it is a speed bump rather than a
// guarantee, same tradeoff as the mail throttle in auth-guard.ts.
const memoryFails = new Map<string, { count: number; lockedUntil: number }>();

function minutesLeft(lockedUntil: number): number {
  const ms = lockedUntil - Date.now();
  return ms > 0 ? Math.ceil(ms / 60_000) : 0;
}

function lockedMessage(minutes: number): string {
  return `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

async function checkLocked(email: string): Promise<number> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.rpc("academy_login_locked", { p_email: email });
    if (!error) return data ? minutesLeft(new Date(data).getTime()) : 0;
    if (!missingFunction(error.code)) console.error("academy_login_locked failed", error.code, error.message);
  }
  const row = memoryFails.get(email);
  return row ? minutesLeft(row.lockedUntil) : 0;
}

async function recordFailure(email: string): Promise<number> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.rpc("academy_login_fail", {
      p_email: email,
      p_max: MAX_FAILS,
      p_lock_minutes: LOCK_MINUTES,
    });
    if (!error) return data ? minutesLeft(new Date(data).getTime()) : 0;
    if (!missingFunction(error.code)) console.error("academy_login_fail failed", error.code, error.message);
  }
  const row = memoryFails.get(email) ?? { count: 0, lockedUntil: 0 };
  // A lock that already ran out starts the count over, so serving the
  // cooldown actually buys a fresh set of tries.
  if (row.lockedUntil && row.lockedUntil <= Date.now()) {
    row.count = 0;
    row.lockedUntil = 0;
  }
  row.count += 1;
  if (row.count >= MAX_FAILS) row.lockedUntil = Date.now() + LOCK_MINUTES * 60_000;
  memoryFails.set(email, row);
  return minutesLeft(row.lockedUntil);
}

async function recordSuccess(email: string): Promise<void> {
  memoryFails.delete(email);
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin.rpc("academy_login_success", { p_email: email });
  if (error && !missingFunction(error.code)) console.error("academy_login_success failed", error.code, error.message);
}

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  // Blunts a spray spread across many addresses from one source. The
  // per-email lock below is what actually protects any single account, and
  // is what keeps this loose: ten real people on one office IP should never
  // be the ones who hit it.
  if (!throttle(`login-ip:${clientKey(request)}`, 30, 5 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Wait a few minutes and try again." }, { status: 429 });
  }

  const already = await checkLocked(email);
  if (already > 0) {
    return NextResponse.json({ error: lockedMessage(already) }, { status: 423 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return NextResponse.json({ error: "Sign-in is not configured yet. Try again shortly." }, { status: 503 });
  }

  const client = createClient(url, anonKey);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    const raw = error.message || "";
    // Only a wrong password should ever count against the lock -- an
    // unconfirmed account or a config hiccup is not the student's fault and
    // should not spend their five tries.
    if (/invalid login credentials/i.test(raw)) {
      const left = await recordFailure(email);
      if (left > 0) return NextResponse.json({ error: lockedMessage(left) }, { status: 423 });
      return NextResponse.json({ error: "That email and password do not match." }, { status: 400 });
    }
    if (/email not confirmed/i.test(raw)) {
      return NextResponse.json(
        { error: "Confirm your email first. We sent a link when you signed up." },
        { status: 400 }
      );
    }
    // Anything else is ours, not theirs: a database error, a provider outage,
    // a response that did not parse. Those were being handed to the student
    // word for word, which is how a sign-in screen ends up reading "{}".
    // The student gets something they can act on and the detail stays here.
    console.error("login failed", error.status, raw);
    return NextResponse.json({ error: "Could not sign in. Try again in a moment." }, { status: 400 });
  }

  await recordSuccess(email);
  return NextResponse.json({ session: data.session });
}
