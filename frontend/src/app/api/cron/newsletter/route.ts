import { hasCronSecret } from "@/lib/cron-auth";
import { NextResponse } from "next/server";
import { brandEmail, sendEmail } from "@/lib/email";
import { nextApprovedIssue, sendIssue } from "@/lib/newsletter-send";

export const runtime = "nodejs";
export const maxDuration = 60;

// Vercel Cron, monthly: ship The Shift. It only ever sends an issue an admin
// already approved -- nothing is drafted, approved, or sent without a human in
// the loop. If no approved issue is queued, it nudges the admins to prepare one
// instead of sending nothing silently.

const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] ?? c);

function adminEmails(): string[] {
  return (process.env.ACADEMY_ADMIN_EMAILS ?? "")
    .split(/[,\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function notifyAdmins(subject: string, bodyHtml: string): Promise<void> {
  for (const to of adminEmails()) {
    await sendEmail(to, subject, brandEmail(bodyHtml)).catch(() => false);
  }
}

export async function GET(request: Request) {
  if (!hasCronSecret(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const issue = await nextApprovedIssue();
  if (!issue) {
    await notifyAdmins(
      "The Shift: no issue queued for this month",
      `<h1 style="margin:0 0 16px;font-size:22px;color:#0f172a;">No issue is queued</h1>` +
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">The monthly send ran, but no approved issue was waiting. Draft the next one and mark it approved so it ships next month.</p>` +
        `<p style="margin:0;font-size:14px;"><a href="https://purvex.io/academy/instructor/newsletter" style="color:#6a5cff;font-weight:600;text-decoration:none;">Open the newsletter review &rarr;</a></p>`,
    );
    return NextResponse.json({ sent: 0, note: "No approved issue queued" });
  }

  const result = await sendIssue(issue);
  await notifyAdmins(
    `The Shift sent: ${issue.subject}`,
    `<h1 style="margin:0 0 16px;font-size:22px;color:#0f172a;">This month's issue shipped</h1>` +
      `<p style="margin:0 0 10px;font-size:15px;line-height:1.6;color:#334155;"><strong>${esc(issue.subject)}</strong></p>` +
      `<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Delivered to ${result.sent} of ${result.total} confirmed subscribers${result.failed ? `, ${result.failed} failed` : ""}.</p>`,
  );
  return NextResponse.json(result);
}
