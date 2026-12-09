import "server-only";
import { CHECKLIST_EVENTS, CHECKLIST_LEAD } from "@/lib/soc-checklist";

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
const ACCENT_SOFT = "#eef0ff";

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] ?? c);

function row(id: string, name: string, why: string): string {
  return (
    `<tr><td style="padding:12px 0;border-bottom:1px solid ${LINE};">` +
    `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:${ACCENT};background:${ACCENT_SOFT};padding:2px 7px;margin-right:9px;">${esc(id)}</span>` +
    `<strong style="font-size:14.5px;color:${INK};">${esc(name)}</strong>` +
    `<span style="display:block;margin-top:5px;font-size:13.5px;line-height:1.5;color:${INK2};">${esc(why)}</span>` +
    `</td></tr>`
  );
}

export function checklistEmail(): { subject: string; html: string } {
  const rows = CHECKLIST_EVENTS.map((e) => row(e.id, e.name, e.why)).join("");
  const url = `${SITE}/resources/soc-starter-checklist`;

  const html =
    // hidden preheader (inbox preview text)
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(CHECKLIST_LEAD)}</span>` +
    `<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:${INK};font-weight:700;letter-spacing:-0.02em;">Your SOC Analyst Starter Checklist</h1>` +
    `<p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${INK2};">You asked for it, so here it is. These are the 15 Windows Security event IDs to recognize on day one, with what each one means and why it matters. Keep this next to your SIEM.</p>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table>` +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px;"><tr><td style="border-radius:11px;background:${ACCENT};box-shadow:0 2px 8px rgba(106,92,255,0.32);">` +
    `<a href="${url}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">Open the web version</a>` +
    `</td></tr></table>` +
    `<p style="margin:22px 0 0;padding-top:20px;border-top:1px solid ${LINE};font-size:14.5px;line-height:1.65;color:${INK2};">Reading these on a slide is one thing. Spotting them in a live network under time pressure is the job. That is what PurveX trains you to do, on your own Active Directory lab with real cases.</p>` +
    `<p style="margin:12px 0 0;font-size:14px;"><a href="${SITE}/cybersecurity-training" style="color:${ACCENT};text-decoration:none;font-weight:650;">See how the training works &rarr;</a></p>` +
    `<p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:${MUTED};">You are getting this because you requested the checklist at purvex.io. Not what you wanted? Just ignore this email and you will not hear from us again.</p>`;

  return { subject: "Your SOC Analyst Starter Checklist", html };
}
