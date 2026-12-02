"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { SiteChrome } from "./chrome";
import { PlatformHero } from "./platform-hero";
import { sendHold } from "@/lib/holds";

/* Platform is not open yet. Show the working demo blurred behind a waitlist
   card instead of the full marketing page -- nothing here should read as a
   live, buyable product until it is. */

function PlatformWaitlist() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const mail = email.trim();
    if (!mail) {
      setState("error");
      setMsg("Enter your email.");
      return;
    }
    setState("loading");
    setMsg("");
    try {
      await sendHold({ name: "Waitlist", email: mail, need: "Platform waitlist", source: "platform-waitlist" });
      setState("ok");
      setMsg("You're on the list. We'll email you when it opens.");
      setEmail("");
    } catch (err) {
      setState("error");
      setMsg(err instanceof Error ? err.message : "Unable to join right now. Try again.");
    }
  }

  return (
    <div className="pxw">
      <span className="sp-tag">Platform</span>
      <h1>
        Prove your alerts <span>actually work</span>
      </h1>
      <p>
        PurveX runs real attack tests in your environment and shows which alerts fired, which
        missed, and why. We are opening it up to a small group first.
      </p>

      {state === "ok" ? (
        <p className="pxw__ok">
          <Check size={16} strokeWidth={3} /> {msg}
        </p>
      ) : (
        <form className="pxw__form" onSubmit={onSubmit}>
          <input
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={state === "loading"}
          />
          <button type="submit" disabled={state === "loading"}>
            {state === "loading" ? "Joining..." : (
              <>
                Join the waitlist <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>
      )}
      {state === "error" && <p className="pxw__err">{msg}</p>}

      <style>{PXW_CSS}</style>
    </div>
  );
}

export default function PlatformPage() {
  return (
    <SiteChrome active="platform">
      <div className="px-teaser">
        <div className="px-teaser__overlay">
          <PlatformWaitlist />
        </div>
        <div className="px-teaser__blur" inert>
          <PlatformHero />
        </div>
      </div>
      <style>{PX_TEASER_CSS}</style>
    </SiteChrome>
  );
}

const PXW_CSS = `
.pxw {
  display: flex; flex-direction: column; align-items: center; gap: 14px; max-width: 480px;
  margin: 0 auto; padding: 44px 36px; text-align: center; background: #fff;
  border: 1px solid var(--border-strong); box-shadow: 0 40px 90px -40px rgba(42,34,128,.5);
}
.pxw h1 {
  margin: 4px 0 0; font-family: var(--font-display); font-weight: 500; letter-spacing: -.04em;
  line-height: 1.08; font-size: clamp(1.8rem, 4vw, 2.4rem); color: var(--ink);
}
.pxw h1 span { color: var(--accent-deep) }
.pxw > p { margin: 0; max-width: 42ch; color: var(--ink-soft); font-size: 1rem; line-height: 1.6 }
.pxw__form { display: flex; width: 100%; gap: 8px; margin-top: 6px }
.pxw__form input {
  flex: 1; min-width: 0; height: 46px; padding: 0 16px; border: 1px solid var(--border-strong);
  background: #fff; color: var(--ink); font: inherit; font-size: .92rem; outline: none;
  transition: border-color .2s;
}
.pxw__form input:focus { border-color: var(--accent) }
.pxw__form button {
  display: inline-flex; align-items: center; gap: 8px; flex: none; height: 46px; padding: 0 18px;
  border: 0; background: var(--accent-deep); color: #fff; font-weight: 650; font-size: .9rem; cursor: pointer;
  transition: background .2s;
}
.pxw__form button:hover:not(:disabled) { background: var(--accent) }
.pxw__form button:disabled { opacity: .7; cursor: default }
.pxw__ok, .pxw__err { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 0; font-size: .92rem; font-weight: 600 }
.pxw__ok { color: var(--green) }
.pxw__err { color: var(--red) }
@media (max-width: 520px) {
  .pxw { padding: 32px 22px }
  .pxw__form { flex-direction: column }
  .pxw__form button { justify-content: center }
}
`;

const PX_TEASER_CSS = `
.px-teaser { position: relative; margin: clamp(28px, 5vw, 56px) 0 80px; min-height: 560px }
.px-teaser__overlay { position: absolute; inset: 0; z-index: 2; display: flex; align-items: center; justify-content: center; padding: 20px }
.px-teaser__blur {
  position: relative; z-index: 1; filter: blur(7px) saturate(.7); opacity: .55; pointer-events: none;
  user-select: none; -webkit-mask-image: linear-gradient(to bottom, #000 65%, transparent 96%);
  mask-image: linear-gradient(to bottom, #000 65%, transparent 96%);
}
@media (max-width: 900px) {
  .px-teaser { min-height: 420px }
}
@media (max-width: 640px) {
  .px-teaser__blur { display: none }
  .px-teaser { min-height: 0; margin-bottom: 40px }
}
`;
