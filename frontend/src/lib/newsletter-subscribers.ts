import "server-only";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Subscriber list for "The Shift" (the monthly newsletter). Double opt-in:
// a signup lands as `pending` and only becomes `confirmed` once the reader
// clicks the link in the confirmation email. We only ever send to `confirmed`.
// RLS is on with no policies, so every read and write here goes through the
// service role — subscriber emails never reach the browser.

export type SubscribeResult =
  | { ok: true; state: "new" | "pending" | "confirmed"; token: string }
  | { ok: false };

const newToken = () => randomBytes(24).toString("base64url");

/** Record (or re-record) a signup. Returns a token for the confirm link and
 *  the subscriber's current state, so the caller can decide what email to send. */
export async function recordSignup(email: string, source: string): Promise<SubscribeResult> {
  if (!supabaseAdmin) return { ok: false };
  const addr = email.trim().toLowerCase();

  const { data: existing, error: readErr } = await supabaseAdmin
    .from("newsletter_subscribers")
    .select("status, token")
    .eq("email", addr)
    .maybeSingle();
  if (readErr) {
    console.error("[newsletter] subscriber read failed:", readErr.message);
    return { ok: false };
  }

  if (existing) {
    if (existing.status === "confirmed") return { ok: true, state: "confirmed", token: String(existing.token) };
    // Pending or previously unsubscribed: refresh the token and re-send the
    // confirm link so a resubscribe always works.
    const token = newToken();
    const { error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .update({ status: "pending", token, source, unsubscribed_at: null, confirmed_at: null })
      .eq("email", addr);
    if (error) {
      console.error("[newsletter] subscriber refresh failed:", error.message);
      return { ok: false };
    }
    return { ok: true, state: "pending", token };
  }

  const token = newToken();
  const { error } = await supabaseAdmin
    .from("newsletter_subscribers")
    .insert({ email: addr, status: "pending", token, source });
  if (error) {
    console.error("[newsletter] subscriber insert failed:", error.message);
    return { ok: false };
  }
  return { ok: true, state: "new", token };
}

/** Confirm a double-opt-in. Returns the confirmed email, or null if the token is unknown. */
export async function confirmSubscriber(token: string): Promise<string | null> {
  if (!supabaseAdmin || !token) return null;
  const { data, error } = await supabaseAdmin
    .from("newsletter_subscribers")
    .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
    .eq("token", token)
    .neq("status", "unsubscribed")
    .select("email")
    .maybeSingle();
  if (error) {
    console.error("[newsletter] confirm failed:", error.message);
    return null;
  }
  return data ? String(data.email) : null;
}

/** One-click unsubscribe by token. Idempotent. */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  if (!supabaseAdmin || !token) return false;
  const { error } = await supabaseAdmin
    .from("newsletter_subscribers")
    .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
    .eq("token", token);
  if (error) {
    console.error("[newsletter] unsubscribe failed:", error.message);
    return false;
  }
  return true;
}

export type Confirmed = { email: string; token: string };

/** Every confirmed subscriber, with their token for a per-email unsubscribe link. */
export async function listConfirmed(): Promise<Confirmed[]> {
  if (!supabaseAdmin) return [];
  const { data, error } = await supabaseAdmin
    .from("newsletter_subscribers")
    .select("email, token")
    .eq("status", "confirmed");
  if (error) {
    console.error("[newsletter] confirmed list failed:", error.message);
    return [];
  }
  return (data ?? []).map((r) => ({ email: String(r.email), token: String(r.token) }));
}

export async function confirmedCount(): Promise<number> {
  if (!supabaseAdmin) return 0;
  const { count, error } = await supabaseAdmin
    .from("newsletter_subscribers")
    .select("*", { count: "exact", head: true })
    .eq("status", "confirmed");
  if (error) return 0;
  return count ?? 0;
}
