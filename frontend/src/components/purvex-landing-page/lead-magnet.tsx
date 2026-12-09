"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2 } from "lucide-react";
import { CHECKLIST_SECTIONS } from "@/lib/soc-checklist";

const RESOURCE = "/resources/soc-starter-checklist";

// A teaser of the checklist — the first sections of the day-one Tier 1 playbook.
const PREVIEW = CHECKLIST_SECTIONS.slice(0, 6).map((s) => s.title);
const MORE = CHECKLIST_SECTIONS.length - PREVIEW.length;

export function LeadMagnet() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [emailed, setEmailed] = useState(false);
  const [msg, setMsg] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const mail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setState("error");
      setMsg("Enter an email like name@example.com.");
      return;
    }
    setState("loading");
    setMsg("");
    try {
      const res = await fetch("/api/checklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: mail }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error || "We couldn't send that just now. Please try again in a moment.");
      }
      const d = (await res.json().catch(() => ({}))) as { emailed?: boolean };
      setEmailed(Boolean(d.emailed));
      setState("ok");
      setEmail("");
    } catch (err) {
      setState("error");
      setMsg(err instanceof Error ? err.message : "Unable to send right now. Try again.");
    }
  }

  return (
    <section className="lm" id="free-checklist">
      <div className="lm__card" data-r>
        <div className="lm__copy">
          <p className="lm__kicker">Free resource</p>
          <h2 className="lm__title">The SOC Analyst Starter Checklist</h2>
          <p className="lm__lead">
            Everything a Tier 1 SOC analyst needs on day one — the fundamentals, the tools, the attacks to
            recognize, and how to actually work an alert.
          </p>

          {state === "ok" ? (
            <div className="lm__done">
              <p>
                <CheckCircle2 size={18} />{" "}
                {emailed ? "You're in — check your inbox for the checklist." : "You're in. Here's your checklist:"}
              </p>
              <Link className="lm__btn" href={RESOURCE}>Open the checklist <ArrowRight size={15} /></Link>
            </div>
          ) : (
            <form className="lm__form" onSubmit={onSubmit}>
              <input
                className="lm__field"
                type="email"
                value={email}
                maxLength={120}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@work.com"
                autoComplete="email"
                aria-label="Email"
                required
              />
              <button className="lm__btn" type="submit" disabled={state === "loading"}>
                {state === "loading" ? "Sending…" : <>Get the checklist <ArrowRight size={15} /></>}
              </button>
              {msg && state === "error" && <p className="lm__err">{msg}</p>}
            </form>
          )}
          <p className="lm__note">No spam. Unsubscribe anytime.</p>
        </div>

        {/* The checklist rolls out — a preview of what lands in the inbox. */}
        <div className="lm__preview" aria-hidden="true">
          <div className="lm__sheet">
            <div className="lm__sheet-bar">
              <span /><span /><span />
              <em>soc-analyst-checklist.pdf</em>
            </div>
            <ul className="lm__rows">
              {PREVIEW.map((title, i) => (
                <li key={title}>
                  <span className="lm__id">{String(i + 1).padStart(2, "0")}</span>
                  <span className="lm__label">{title}</span>
                  <Check size={15} className="lm__tick" />
                </li>
              ))}
            </ul>
            <p className="lm__more">+ {MORE} more sections, from phishing to when to escalate</p>
          </div>
        </div>
      </div>
      <style>{LM_CSS}</style>
    </section>
  );
}

const LM_CSS = `
.lm { padding: 96px 0 0; display: flex; justify-content: center; }
.lm__card {
  width: 100%; max-width: 980px; display: grid; grid-template-columns: 1.02fr .98fr; align-items: stretch;
  background: #fff; border: 1px solid var(--border-strong, rgba(15,23,42,0.14)); border-left: 3px solid var(--accent, #5546e0);
  clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 0 100%); overflow: hidden;
}
.lm__copy { padding: 42px 40px 36px; }
.lm__kicker { margin: 0 0 11px; font-family: var(--font-mono, ui-monospace, monospace); font-size: 12.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent-deep, #4a3cd0); }
.lm__title { margin: 0 0 12px; font-family: var(--font-display, system-ui, sans-serif); font-size: clamp(24px, 3.4vw, 32px); font-weight: 700; letter-spacing: -0.03em; line-height: 1.05; color: var(--ink, #0f172a); }
.lm__lead { margin: 0 0 24px; font-size: 16px; line-height: 1.6; color: var(--muted, #475569); }
.lm__form { display: flex; gap: 10px; flex-wrap: wrap; }
.lm__field { flex: 1; min-width: 200px; box-sizing: border-box; padding: 13px 14px; border: 1px solid rgba(15,23,42,0.16); background: #fff; color: var(--ink, #0f172a); font: inherit; font-size: 15px; }
.lm__field:focus { outline: none; border-color: var(--accent, #5546e0); box-shadow: 0 0 0 3px rgba(85,70,224,0.12); }
.lm__btn { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; padding: 13px 22px; border: 0; background: var(--accent, #5546e0); color: #fff; font: inherit; font-size: 15px; font-weight: 650; text-decoration: none; cursor: pointer; transition: filter .2s ease; }
.lm__btn:hover { filter: brightness(1.07); }
.lm__btn:disabled { opacity: 0.6; cursor: default; }
.lm__done { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.lm__done p { display: inline-flex; align-items: center; gap: 8px; margin: 0; font-size: 16px; font-weight: 600; color: var(--ink, #0f172a); }
.lm__err { flex-basis: 100%; margin: 4px 0 0; font-size: 13.5px; color: #c0362c; }
.lm__note { margin: 16px 0 0; font-size: 12.5px; color: var(--muted, #6b7689); }

/* preview — the checklist that rolls out */
.lm__preview { position: relative; display: flex; align-items: center; padding: 30px; background: linear-gradient(160deg, #f5f4ff, #eceeff); border-left: 1px solid var(--border, rgba(15,23,42,0.08)); }
.lm__sheet { width: 100%; background: #fff; border: 1px solid var(--border-strong, rgba(15,23,42,0.14)); box-shadow: 0 24px 54px -34px rgba(42,34,128,0.5); }
.lm__sheet-bar { display: flex; align-items: center; gap: 6px; padding: 11px 14px; border-bottom: 1px solid var(--border, rgba(15,23,42,0.08)); }
.lm__sheet-bar span { width: 9px; height: 9px; border-radius: 50%; background: rgba(15,23,42,0.16); }
.lm__sheet-bar em { margin-left: auto; font-family: var(--font-mono, monospace); font-size: 11px; font-style: normal; color: var(--muted, #6b7689); }
.lm__rows { list-style: none; margin: 0; padding: 6px 0; }
.lm__rows li { display: flex; align-items: center; gap: 12px; padding: 10px 16px; border-bottom: 1px solid rgba(15,23,42,0.05); }
.lm__id { flex: none; font-family: var(--font-mono, monospace); font-size: 12.5px; font-weight: 700; color: var(--accent-deep, #4a3cd0); background: var(--accent-soft, rgba(85,70,224,0.1)); padding: 2px 7px; }
.lm__label { font-size: 14px; color: var(--ink, #0f172a); }
.lm__tick { margin-left: auto; color: #059669; flex: none; }
.lm__more { margin: 0; padding: 12px 16px; font-size: 12px; font-weight: 600; line-height: 1.4; color: var(--muted, #6b7689); border-top: 1px solid var(--border, rgba(15,23,42,0.08)); }

/* roll-out: the sheet rises, then rows print in one by one */
.lm__sheet { opacity: 0; transform: translateY(18px); }
.lm__card.in .lm__sheet { animation: lm-up .6s cubic-bezier(.2,.7,.2,1) both; }
.lm__rows li, .lm__more { opacity: 0; }
.lm__card.in .lm__rows li { animation: lm-row .5s cubic-bezier(.2,.7,.2,1) both; }
.lm__card.in .lm__rows li:nth-child(1) { animation-delay: .30s; }
.lm__card.in .lm__rows li:nth-child(2) { animation-delay: .40s; }
.lm__card.in .lm__rows li:nth-child(3) { animation-delay: .50s; }
.lm__card.in .lm__rows li:nth-child(4) { animation-delay: .60s; }
.lm__card.in .lm__rows li:nth-child(5) { animation-delay: .70s; }
.lm__card.in .lm__rows li:nth-child(6) { animation-delay: .80s; }
.lm__card.in .lm__more { animation: lm-row .5s cubic-bezier(.2,.7,.2,1) .92s both; }
@keyframes lm-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes lm-row { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }

@media (max-width: 760px) {
  .lm__card { grid-template-columns: 1fr; }
  .lm__preview { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .lm__sheet, .lm__rows li, .lm__more { opacity: 1 !important; transform: none !important; animation: none !important; }
}
`;
