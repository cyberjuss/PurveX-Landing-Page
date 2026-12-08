import "server-only";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Student reviews shown in the landing-page "Reviews" section. One review per
// student (upsert on user_id). Auto-published on save; an admin can hide one.
// All access is through the service-role client, so the table has RLS on and
// no policies (see supabase/migrations/0001_academy_reviews.sql).

export type PublicReview = {
  id: string;
  name: string;
  role: string | null;
  rating: number;
  quote: string;
  createdAt: string;
};

export type SaveReviewResult =
  | { ok: true; review: PublicReview }
  | { ok: false; error: string };

const NAME_MAX = 60;
const ROLE_MAX = 80;
const QUOTE_MAX = 400;
const QUOTE_MIN = 10;

type Row = {
  id: string;
  display_name: string;
  role: string | null;
  rating: number;
  quote: string;
  created_at: string;
};

function clean(v: unknown, max: number): string {
  return String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function rowToPublic(r: Row): PublicReview {
  return { id: r.id, name: r.display_name, role: r.role, rating: r.rating, quote: r.quote, createdAt: r.created_at };
}

export async function loadMyReview(userId: string): Promise<PublicReview | null> {
  if (!supabaseAdmin) return null;
  const { data, error } = await supabaseAdmin.from("academy_reviews").select("*").eq("user_id", userId).maybeSingle();
  if (error || !data) return null;
  return rowToPublic(data as Row);
}

export async function saveReview(
  userId: string,
  body: { displayName?: unknown; role?: unknown; rating?: unknown; quote?: unknown },
  fallbackName: string,
): Promise<SaveReviewResult> {
  if (!supabaseAdmin) return { ok: false, error: "Reviews are unavailable right now. Try again later." };
  const displayName = clean(body.displayName, NAME_MAX) || clean(fallbackName, NAME_MAX);
  if (!displayName) return { ok: false, error: "Add the name to show with your review." };
  const role = clean(body.role, ROLE_MAX) || null;
  const rating = Math.round(Number(body.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) return { ok: false, error: "Pick a rating from 1 to 5 stars." };
  const quote = clean(body.quote, QUOTE_MAX);
  if (quote.length < QUOTE_MIN) return { ok: false, error: "Write a sentence or two about your experience." };
  // No links: URLs are the most common spam payload in a public testimonial.
  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|xyz|ru|info|biz|online|site|shop|link)\b/i.test(quote)) {
    return { ok: false, error: "Please remove any links from your review." };
  }

  const row = {
    user_id: userId,
    display_name: displayName,
    role,
    rating,
    quote,
    published: true,
    hidden: false,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabaseAdmin
    .from("academy_reviews")
    .upsert(row, { onConflict: "user_id" })
    .select("*")
    .maybeSingle();
  if (error || !data) return { ok: false, error: "Could not save your review right now. Try again later." };
  return { ok: true, review: rowToPublic(data as Row) };
}

export async function loadPublishedReviews(limit = 24): Promise<PublicReview[]> {
  if (!supabaseAdmin) return [];
  const { data, error } = await supabaseAdmin
    .from("academy_reviews")
    .select("*")
    .eq("published", true)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return (data as Row[]).map(rowToPublic);
}

/** Admin kill switch: hide (or unhide) any review from the public page. */
export async function setReviewHidden(id: string, hidden: boolean): Promise<boolean> {
  if (!supabaseAdmin) return false;
  const { error } = await supabaseAdmin
    .from("academy_reviews")
    .update({ hidden, updated_at: new Date().toISOString() })
    .eq("id", id);
  return !error;
}
