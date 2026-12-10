import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";
import { confirmEmail } from "@/lib/newsletter-email";
import { recordSignup } from "@/lib/newsletter-subscribers";

export const runtime = "nodejs";

// Someone asks for The Shift. Double opt-in: record a pending signup and email
// a confirmation link. They are not on the list until they confirm.

const SITE = "https://purvex.io";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: string; source?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  if (!email || email.length > 120 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter an email like name@example.com." }, { status: 400 });
  }

  const res = await recordSignup(email, (body?.source ?? "newsletter").slice(0, 60));
  if (!res.ok) return NextResponse.json({ error: "Couldn't sign you up right now. Try again shortly." }, { status: 500 });

  // Already confirmed: don't send another link, just say they're set.
  if (res.state === "confirmed") return NextResponse.json({ ok: true, already: true });

  const confirmUrl = `${SITE}/api/newsletter/confirm?token=${encodeURIComponent(res.token)}`;
  const { subject, html } = confirmEmail(confirmUrl);
  await sendEmail(email, subject, html);
  return NextResponse.json({ ok: true });
}
