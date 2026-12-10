import "server-only";
import { sendEmail } from "@/lib/email";
import { issueEmail } from "@/lib/newsletter-email";
import { listConfirmed } from "@/lib/newsletter-subscribers";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Sends one approved issue of The Shift to every confirmed subscriber, then
// marks it sent. Sending is deliberate: only an admin action or the monthly
// cron calls this, and only ever on an issue an admin already approved.

const SITE = "https://purvex.io";

export type SendableIssue = { id: string; subject: string; preview: string | null; body_md: string; status: string; sent_at: string | null };

export type SendResult = { ok: boolean; reason?: string; sent: number; failed: number; total: number };

/** Find the next issue to publish: the lowest-numbered approved issue that has
 *  not been sent yet. The monthly cron uses this; nothing is drafted or
 *  approved automatically, so this only ever returns human-reviewed content. */
export async function nextApprovedIssue(): Promise<SendableIssue | null> {
  if (!supabaseAdmin) return null;
  const { data, error } = await supabaseAdmin
    .from("newsletter_issues")
    .select("id, subject, preview, body_md, status, sent_at")
    .eq("status", "approved")
    .is("sent_at", null)
    .order("n", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("[newsletter] next-approved lookup failed:", error.message);
    return null;
  }
  return data as SendableIssue | null;
}

/** Send one issue to all confirmed subscribers. Marks the issue sent when at
 *  least one send succeeded, so a totally failed run can be retried. */
export async function sendIssue(issue: SendableIssue): Promise<SendResult> {
  if (issue.status !== "approved") return { ok: false, reason: "Issue is not approved", sent: 0, failed: 0, total: 0 };
  if (issue.sent_at) return { ok: false, reason: "Issue was already sent", sent: 0, failed: 0, total: 0 };

  const subs = await listConfirmed();
  let sent = 0;
  let failed = 0;
  for (const s of subs) {
    const unsubscribeUrl = `${SITE}/api/newsletter/unsubscribe?token=${encodeURIComponent(s.token)}`;
    const { subject, html } = issueEmail(issue, unsubscribeUrl);
    const ok = await sendEmail(s.email, subject, html);
    if (ok) sent += 1;
    else failed += 1;
  }

  if (sent > 0 && supabaseAdmin) {
    const { error } = await supabaseAdmin
      .from("newsletter_issues")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", issue.id);
    if (error) console.error("[newsletter] marking issue sent failed:", error.message);
  }

  return { ok: sent > 0 || subs.length === 0, sent, failed, total: subs.length };
}
