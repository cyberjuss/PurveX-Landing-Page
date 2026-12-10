import "server-only";
import { brandEmail } from "@/lib/email";

// Email rendering for "The Shift". Two builders:
//  - confirmEmail: the double-opt-in confirmation (sent on signup).
//  - issueEmail: one monthly issue, with the Markdown body rendered to
//    email-safe inline HTML, a clear call-to-action button, and a real
//    one-click unsubscribe link in the footer.
// Both wrap their content in the shared branded shell (see lib/email.ts).

const SITE = "https://purvex.io";
// Every issue drives to the same conversion: start training for real.
const CTA_URL = `${SITE}/cybersecurity-training`;
const CTA_LABEL = "Start training free";

const INK = "#0f172a";
const INK2 = "#334155";
const MUTED = "#8a94a6";
const ACCENT = "#6a5cff";
const LINE = "#edeff3";

const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] ?? c);

/** Bold and links inside one line of Markdown. Safe: escape first, then format. */
function inline(s: string): string {
  let out = esc(s);
  out = out.replace(/\*\*(.+?)\*\*/g, `<strong style="color:${INK};">$1</strong>`);
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, `<a href="$2" style="color:${ACCENT};text-decoration:underline;">$1</a>`);
  return out;
}

function button(url: string, label: string): string {
  return (
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0;"><tr>` +
    `<td style="border-radius:11px;background:${ACCENT};box-shadow:0 2px 8px rgba(106,92,255,0.32);">` +
    `<a href="${url}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">${esc(label)} &rarr;</a>` +
    `</td></tr></table>`
  );
}

/** The call-to-action block: the issue's ">> " line as a lead, then the button. */
function ctaBlock(text: string): string {
  const lead = text ? `<p style="margin:0 0 14px;font-size:15.5px;line-height:1.6;color:${INK};font-weight:600;">${inline(text)}</p>` : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 6px;border-top:1px solid ${LINE};"><tr><td style="padding-top:22px;">${lead}${button(CTA_URL, CTA_LABEL)}</td></tr></table>`;
}

/** Render the newsletter Markdown body to email-safe inline HTML.
 *  Paragraphs, bold, links, and the ">> " line as a CTA. Always ends with a
 *  call to action, even if the draft forgot the ">> " line. */
function renderBody(md: string): string {
  const blocks = md.trim().split(/\n{2,}/);
  const parts: string[] = [];
  let hasCta = false;
  for (const raw of blocks) {
    const block = raw.trim();
    if (!block) continue;
    if (/^>>\s*/.test(block)) {
      parts.push(ctaBlock(block.replace(/^>>\s*/, "")));
      hasCta = true;
      continue;
    }
    if (/^#{1,6}\s/.test(block)) {
      const text = block.replace(/^#{1,6}\s*/, "");
      parts.push(`<p style="margin:22px 0 10px;font-size:17px;font-weight:700;letter-spacing:-0.01em;color:${INK};">${inline(text)}</p>`);
      continue;
    }
    const html = block.split("\n").map((l) => inline(l)).join("<br>");
    parts.push(`<p style="margin:0 0 18px;font-size:15.5px;line-height:1.7;color:${INK2};">${html}</p>`);
  }
  if (!hasCta) parts.push(ctaBlock(""));
  return parts.join("");
}

/** One monthly issue, ready to send to a confirmed subscriber. */
export function issueEmail(
  issue: { subject: string; preview?: string | null; body_md: string },
  unsubscribeUrl: string,
): { subject: string; html: string } {
  const html =
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(issue.preview ?? "")}</span>` +
    `<h1 style="margin:0 0 22px;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:${INK};">${esc(issue.subject)}</h1>` +
    renderBody(issue.body_md) +
    `<p style="margin:26px 0 0;font-size:14.5px;line-height:1.6;color:${INK2};">&mdash; the PurveX desk</p>` +
    `<p style="margin:22px 0 0;padding-top:18px;border-top:1px solid ${LINE};font-size:12px;line-height:1.6;color:${MUTED};">` +
    `You get The Shift because you asked for it at purvex.io. One email a month, nothing else. ` +
    `<a href="${unsubscribeUrl}" style="color:${MUTED};text-decoration:underline;">Unsubscribe</a> any time.</p>`;
  return { subject: issue.subject, html: brandEmail(html) };
}

/** The double-opt-in confirmation, sent the moment someone subscribes. */
export function confirmEmail(confirmUrl: string): { subject: string; html: string } {
  const html =
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">Confirm your subscription to The Shift.</span>` +
    `<h1 style="margin:0 0 20px;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:${INK};">Confirm your subscription</h1>` +
    `<p style="margin:0 0 16px;font-size:15.5px;line-height:1.7;color:${INK2};">You asked for <strong style="color:${INK};">The Shift</strong>, the monthly email for people training to become SOC analysts. One real skill each issue, taught plainly, with one way to practice it for real.</p>` +
    `<p style="margin:0 0 18px;font-size:15.5px;line-height:1.7;color:${INK2};">Confirm your email and you are on the list.</p>` +
    button(confirmUrl, "Confirm subscription") +
    `<p style="margin:22px 0 0;padding-top:18px;border-top:1px solid ${LINE};font-size:12px;line-height:1.6;color:${MUTED};">If you did not sign up, ignore this email and nothing happens.</p>`;
  return { subject: "Confirm your subscription to The Shift", html: brandEmail(html) };
}
