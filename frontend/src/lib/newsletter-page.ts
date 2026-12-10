// A tiny branded HTML page for the confirm / unsubscribe landings, where the
// reader arrives from an email link and just needs a clear acknowledgement.

export function resultPage(title: string, body: string, cta?: { href: string; label: string }): string {
  const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] ?? c);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · PurveX</title></head>
<body style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#f4f5f8;color:#0f172a;">
  <div style="max-width:520px;margin:12vh auto 0;padding:40px 30px;background:#ffffff;border:1px solid #e8eaf0;border-radius:14px;text-align:center;box-shadow:0 10px 28px -16px rgba(16,24,40,0.16);">
    <div style="height:3px;width:44px;margin:0 auto 22px;background:#6a5cff;border-radius:2px;"></div>
    <h1 style="margin:0 0 12px;font-size:24px;letter-spacing:-0.02em;color:#0f172a;">${esc(title)}</h1>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#334155;">${esc(body)}</p>
    ${cta ? `<a href="${cta.href}" style="display:inline-block;padding:12px 24px;border-radius:11px;background:#6a5cff;color:#ffffff;font-weight:600;font-size:14px;text-decoration:none;">${esc(cta.label)}</a>` : ""}
  </div>
</body></html>`;
}
