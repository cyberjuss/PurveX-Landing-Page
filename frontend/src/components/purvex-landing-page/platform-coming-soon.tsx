"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { SiteChrome } from "./chrome";
import { sendHold } from "@/lib/holds";

export default function PlatformComingSoon() {
  const [name, setName] = useState("");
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
      await sendHold({ name: name.trim() || "Waitlist", email: mail, need: "Platform launch waitlist", source: "platform-waitlist" });
      setState("ok");
      setMsg("You're on the list. We'll email you the moment it's ready.");
      setName("");
      setEmail("");
    } catch (err) {
      setState("error");
      setMsg(err instanceof Error ? err.message : "Unable to join right now. Try again.");
    }
  }

  return (
    <SiteChrome active="platform">
      <main className="pcs">
        <div className="pcs__inner">
          <p className="pcs__kicker">PurveX Platform</p>
          <h1 className="pcs__title">Coming soon</h1>
          <p className="pcs__lead">
            Software that runs real attack tests against your SIEM and shows exactly where an alert failed. We're putting
            the finishing touches on it. Join the waitlist and you'll be first in.
          </p>

          {state === "ok" ? (
            <p className="pcs__done">{msg}</p>
          ) : (
            <form className="pcs__form" onSubmit={onSubmit}>
              <input
                className="pcs__field"
                type="text"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (optional)"
                autoComplete="name"
                aria-label="Name"
              />
              <div className="pcs__row">
                <input
                  className="pcs__field"
                  type="email"
                  value={email}
                  maxLength={120}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@work.com"
                  autoComplete="email"
                  aria-label="Email"
                  required
                />
                <button className="pcs__btn" type="submit" disabled={state === "loading"}>
                  {state === "loading" ? "Joining…" : <>Join waitlist <ArrowRight size={15} /></>}
                </button>
              </div>
              {msg && state === "error" && <p className="pcs__err">{msg}</p>}
              <p className="pcs__note">No spam. One email when it launches.</p>
            </form>
          )}
        </div>
      </main>
      <style>{PCS_CSS}</style>
    </SiteChrome>
  );
}

const PCS_CSS = `
.pcs { display: flex; align-items: center; justify-content: center; min-height: calc(100svh - 64px); padding: 56px 20px; background: #0b0b12; color: #f2f2f6; }
.pcs__inner { width: 100%; max-width: 560px; text-align: center; }
.pcs__kicker { margin: 0 0 12px; font-family: ui-monospace, monospace; font-size: 13px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #9a8cff; }
.pcs__title { margin: 0 0 16px; font-family: var(--font-space-grotesk, system-ui, sans-serif); font-size: clamp(40px, 8vw, 68px); font-weight: 650; letter-spacing: -0.03em; line-height: 1.02; }
.pcs__lead { margin: 0 auto 30px; max-width: 480px; font-size: 16.5px; line-height: 1.6; color: #a5a5ae; }
.pcs__form { display: flex; flex-direction: column; gap: 10px; max-width: 460px; margin: 0 auto; text-align: left; }
.pcs__row { display: flex; gap: 10px; }
.pcs__field { flex: 1; min-width: 0; box-sizing: border-box; padding: 13px 14px; border: 1px solid rgba(255,255,255,0.16); background: #121019; color: #f2f2f6; font: inherit; font-size: 15px; border-radius: 0; }
.pcs__field:focus { outline: none; border-color: #9a8cff; }
.pcs__btn { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; padding: 13px 20px; border: 0; background: #9a8cff; color: #0b0b12; font: inherit; font-size: 15px; font-weight: 650; cursor: pointer; transition: filter 150ms ease; }
.pcs__btn:hover { filter: brightness(1.08); }
.pcs__btn:disabled { opacity: 0.6; cursor: default; }
.pcs__err { margin: 2px 0 0; font-size: 13.5px; color: #ff8a8a; }
.pcs__note { margin: 6px 0 0; font-size: 12.5px; color: #74747e; }
.pcs__done { margin: 10px auto 0; max-width: 460px; padding: 16px 18px; border-left: 3px solid #9a8cff; background: #121019; font-size: 15.5px; line-height: 1.5; color: #e8e8ee; text-align: left; }
@media (max-width: 480px) { .pcs__row { flex-direction: column; } .pcs__btn { justify-content: center; } }
`;
