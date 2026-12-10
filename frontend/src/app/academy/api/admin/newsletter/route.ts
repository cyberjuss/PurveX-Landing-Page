import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { isAcademyAdmin } from "@/lib/academy-classes";
import { getAcademyStudent } from "@/lib/academy-student";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { sendIssue, type SendableIssue } from "@/lib/newsletter-send";
import { confirmedCount } from "@/lib/newsletter-subscribers";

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
  return NextResponse.json({ issues: data ?? [], subscribers: await confirmedCount() });
}

export async function POST(request: Request) {
  const me = await admin(request);
  if (!me) return NextResponse.json({ error: "Only an admin can edit the newsletter" }, { status: 403 });
  if (!supabaseAdmin) return NextResponse.json({ error: "No Supabase service key in the environment" }, { status: 500 });

  const body = (await request.json().catch(() => null)) as
    | { id?: string; action?: string; subject?: string; preview?: string; body_md?: string; status?: string }
    | null;
  if (!body?.id) return NextResponse.json({ error: "Which issue?" }, { status: 400 });

  // Deliberate send: ship this (already approved) issue to confirmed subscribers.
  if (body.action === "send") {
    const { data: issue, error: readErr } = await supabaseAdmin
      .from("newsletter_issues")
      .select("id, subject, preview, body_md, status, sent_at")
      .eq("id", body.id)
      .single();
    if (readErr || !issue) return NextResponse.json({ error: readErr?.message ?? "Issue not found" }, { status: 404 });
    if (issue.status !== "approved") return NextResponse.json({ error: "Approve the issue before sending it." }, { status: 400 });
    if (issue.sent_at) return NextResponse.json({ error: "That issue was already sent." }, { status: 400 });
    const result = await sendIssue(issue as SendableIssue);
    if (!result.ok && result.total === 0) return NextResponse.json({ error: "No confirmed subscribers yet." }, { status: 400 });
    if (!result.ok) return NextResponse.json({ error: result.reason ?? "Send failed" }, { status: 500 });
    return NextResponse.json({ sent: result.sent, failed: result.failed, total: result.total });
  }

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
