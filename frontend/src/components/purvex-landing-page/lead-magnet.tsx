"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { sendHold } from "@/lib/holds";

const RESOURCE = "/resources/soc-starter-checklist";

export function LeadMagnet() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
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
      await sendHold({ name: "Checklist", email: mail, need: "SOC Analyst Starter Checklist", source: "lead-magnet:soc-checklist" });
      setState("ok");
      setEmail("");
    } catch (err) {
      setState("error");
      setMsg(err instanceof Error ? err.message : "Unable to send right now. Try again.");
    }
  }

  return (
    <section className="lm" id="free-checklist">
      <div className="lm__inner">
        <p className="lm__kicker">Free resource</p>
        <h2 className="lm__title">The SOC Analyst Starter Checklist</h2>
        <p className="lm__lead">
          The 15 Windows event IDs every analyst should know on day one — what each one means and why it matters. Enter
          your email and it&apos;s yours.
        </p>

        {state === "ok" ? (
          <div className="lm__done">
            <p><CheckCircle2 size={18} /> You&apos;re in. Here&apos;s your checklist:</p>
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
      <style>{LM_CSS}</style>
    </section>
  );
}

const LM_CSS = `
.lm { padding: 112px 0 0; display: flex; justify-content: center; }
.lm__inner { width: 100%; max-width: 620px; text-align: center; border: 1px solid rgba(15,23,42,0.1); border-left: 3px solid var(--accent, #5546e0); background: #fff; padding: 36px 34px 30px; }
.lm__kicker { margin: 0 0 10px; font-family: var(--font-mono, ui-monospace, monospace); font-size: 12.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent, #5546e0); }
.lm__title { margin: 0 0 12px; font-family: var(--font-display, system-ui, sans-serif); font-size: clamp(24px, 4vw, 32px); font-weight: 650; letter-spacing: -0.02em; line-height: 1.1; color: var(--ink, #0f172a); }
.lm__lead { margin: 0 auto 24px; max-width: 500px; font-size: 16px; line-height: 1.6; color: var(--muted, #475569); }
.lm__form { display: flex; gap: 10px; max-width: 480px; margin: 0 auto; flex-wrap: wrap; justify-content: center; }
.lm__field { flex: 1; min-width: 220px; box-sizing: border-box; padding: 13px 14px; border: 1px solid rgba(15,23,42,0.16); background: #fff; color: var(--ink, #0f172a); font: inherit; font-size: 15px; }
.lm__field:focus { outline: none; border-color: var(--accent, #5546e0); }
.lm__btn { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; padding: 13px 22px; border: 0; background: var(--accent, #5546e0); color: #fff; font: inherit; font-size: 15px; font-weight: 650; text-decoration: none; cursor: pointer; }
.lm__btn:hover { filter: brightness(1.07); }
.lm__btn:disabled { opacity: 0.6; cursor: default; }
.lm__done { display: flex; flex-direction: column; align-items: center; gap: 14px; }
.lm__done p { display: inline-flex; align-items: center; gap: 8px; margin: 0; font-size: 16px; font-weight: 600; color: var(--ink, #0f172a); }
.lm__err { flex-basis: 100%; margin: 4px 0 0; font-size: 13.5px; color: #c0362c; }
.lm__note { margin: 16px 0 0; font-size: 12.5px; color: var(--muted, #6b7689); }
`;
