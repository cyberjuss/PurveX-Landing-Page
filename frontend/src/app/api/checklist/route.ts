import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";
import { checklistEmail } from "@/lib/lead-emails";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

// Lead magnet: someone asks for the SOC Analyst Starter Checklist. We record
// the signup and email them the checklist from a branded template. The email is
// the deliverable; recording is best-effort. The page keeps a link fallback for
// when email isn't configured.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  if (!email || email.length > 120 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter an email like name@example.com." }, { status: 400 });
  }

  // Record the signup (best-effort — never block delivery on it).
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin
      .from("conversation_holds")
      .insert({ name: "Checklist", email, need: "SOC Analyst Starter Checklist", source: "lead-magnet:soc-checklist" });
    if (error) console.error("[checklist] could not record signup:", error.message);
  }

  const { subject, html } = checklistEmail();
  const emailed = await sendEmail(email, subject, html);

  return NextResponse.json({ ok: true, emailed });
}
