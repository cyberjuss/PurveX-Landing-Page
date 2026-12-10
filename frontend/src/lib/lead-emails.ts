import "server-only";
import { CHECKLIST_SECTIONS } from "@/lib/soc-checklist";

// The welcome email for the SOC Analyst Starter Checklist lead magnet. Returns
// { subject, html }; the html is inner content that sendEmail wraps in the
// branded shell (see lib/email.ts). Same plain, no-hype voice as the academy
// emails. The checklist is in the email itself, with a link to the web version.

const SITE = "https://purvex.io";
const INK = "#0f172a";
const INK2 = "#334155";
const MUTED = "#8a94a6";
const LINE = "#edeff3";
const ACCENT = "#6a5cff";

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] ?? c);

function item(term: string, note: string): string {
  return (
    `<tr><td style="padding:10px 0;border-bottom:1px solid ${LINE};">` +
    `<strong style="font-size:14.5px;color:${INK};">${esc(term)}</strong>` +
    `<span style="display:block;margin-top:3px;font-size:13.5px;line-height:1.5;color:${INK2};">${esc(note)}</span>` +
    `</td></tr>`
  );
}

function section(title: string, blurb: string | undefined, rows: string): string {
  return (
    `<tr><td style="padding:24px 0 6px;">` +
    `<div style="font-size:17px;font-weight:700;color:${INK};letter-spacing:-0.01em;">${esc(title)}</div>` +
    (blurb ? `<div style="margin-top:3px;font-size:13px;line-height:1.5;color:${MUTED};">${esc(blurb)}</div>` : "") +
    `</td></tr>${rows}`
  );
}

export function checklistEmail(): { subject: string; html: string } {
  const body = CHECKLIST_SECTIONS.map((s) =>
    section(s.title, s.blurb, s.items.map((it) => item(it.term, it.note)).join("")),
  ).join("");
  const url = `${SITE}/resources/soc-starter-checklist`;

  const html =
    // hidden preheader (inbox preview text)
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc("Everything I wish someone had handed me before my first SOC shift.")}</span>` +
    `<h1 style="margin:0 0 22px;font-size:25px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:${INK};">Your SOC Analyst Starter Checklist</h1>` +
    `<p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${INK2};">Hi there,</p>` +
    `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${INK2};">My first day on a SOC team, nobody handed me a map. I pieced it together alert by alert.</p>` +
    `<p style="margin:0 0 8px;font-size:15px;line-height:1.65;color:${INK2};">So here's the one I wish I'd had — the things a Tier 1 analyst needs on day one. Keep it next to your SIEM.</p>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${body}</table>` +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px;"><tr><td style="border-radius:11px;background:${ACCENT};box-shadow:0 2px 8px rgba(106,92,255,0.32);">` +
    `<a href="${url}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">Open the web version</a>` +
    `</td></tr></table>` +
    `<p style="margin:22px 0 0;padding-top:20px;border-top:1px solid ${LINE};font-size:14.5px;line-height:1.65;color:${INK2};">Reading this is one thing. Doing it in a live network under time pressure is another. That's exactly what we train you to do at PurveX — on your own Active Directory lab, with real cases.</p>` +
    `<p style="margin:12px 0 0;font-size:14px;"><a href="${SITE}/cybersecurity-training" style="color:${ACCENT};text-decoration:none;font-weight:650;">See how the training works &rarr;</a></p>` +
    `<p style="margin:26px 0 0;font-size:14.5px;line-height:1.6;color:${INK2};">— Justin<br><span style="color:${MUTED};">Founder, PurveX</span></p>` +
    `<p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:${MUTED};">You're getting this because you asked for the checklist at purvex.io. Not what you wanted? Just ignore this email and you won't hear from us again.</p>`;

  return { subject: "The checklist I wish I had on day one", html };
}
