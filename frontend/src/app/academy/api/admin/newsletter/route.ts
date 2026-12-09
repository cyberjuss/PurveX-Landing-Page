import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { isAcademyAdmin } from "@/lib/academy-classes";
import { getAcademyStudent } from "@/lib/academy-student";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

// Admin-only review of newsletter issues ("The Shift"). The generator
// (scripts/newsletter) upserts drafts here; this route lets an admin read and
// edit them, and mark one approved, before any sender touches the list.

async function admin(request: Request) {
  if (!(await isAcademyUnlocked())) return null;
  const me = await getAcademyStudent(request);
  if (!me || !isAcademyAdmin(me.email)) return null;
  return me;
}

export async function GET(request: Request) {
  const me = await admin(request);
  if (!me) return NextResponse.json({ error: "Only an admin can review the newsletter" }, { status: 403 });
  if (!supabaseAdmin) return NextResponse.json({ error: "No Supabase service key in the environment" }, { status: 500 });

  const { data, error } = await supabaseAdmin
    .from("newsletter_issues")
    .select("id, n, slug, subject, preview, body_md, status, model, updated_at, sent_at")
    .order("n", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ issues: data ?? [] });
}

export async function POST(request: Request) {
  const me = await admin(request);
  if (!me) return NextResponse.json({ error: "Only an admin can edit the newsletter" }, { status: 403 });
  if (!supabaseAdmin) return NextResponse.json({ error: "No Supabase service key in the environment" }, { status: 500 });

  const body = (await request.json().catch(() => null)) as
    | { id?: string; subject?: string; preview?: string; body_md?: string; status?: string }
    | null;
  if (!body?.id) return NextResponse.json({ error: "Which issue?" }, { status: 400 });

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.subject === "string") patch.subject = body.subject;
  if (typeof body.preview === "string") patch.preview = body.preview;
  if (typeof body.body_md === "string") patch.body_md = body.body_md;
  if (body.status) {
    if (!["draft", "approved", "sent"].includes(body.status)) {
      return NextResponse.json({ error: "Bad status" }, { status: 400 });
    }
    // Sending is a separate, deliberate step — the review page never sets 'sent'.
    if (body.status === "sent") return NextResponse.json({ error: "Sending isn't done from here" }, { status: 400 });
    patch.status = body.status;
  }

  const { data, error } = await supabaseAdmin
    .from("newsletter_issues")
    .update(patch)
    .eq("id", body.id)
    .select("id, n, slug, subject, preview, body_md, status, model, updated_at, sent_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ issue: data });
}
