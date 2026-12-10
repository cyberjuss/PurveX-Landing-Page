"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

// Footer signup for "The Shift" (the monthly newsletter). Double opt-in: this
// records a pending signup and triggers a confirmation email; the reader isn't
// on the list until they click it.
export function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "loading") return;
    setState("loading");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "footer" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; already?: boolean };
      if (!res.ok) {
        setState("error");
        setMsg(data.error || "Couldn't sign you up. Try again.");
        return;
      }
      setState("ok");
      setMsg(data.already ? "You're already on the list." : "Almost there — check your inbox to confirm.");
    } catch {
      setState("error");
      setMsg("Couldn't sign you up. Try again.");
    }
  }

  return (
    <div className="sp-news">
      <div className="sp-news__copy">
        <h4>The Shift</h4>
        <p>One real SOC skill in your inbox, once a month. No spam, unsubscribe anytime.</p>
      </div>
      {state === "ok" ? (
        <p className="sp-news__done"><Check size={15} aria-hidden /> {msg}</p>
      ) : (
        <form className="sp-news__form" onSubmit={submit}>
          <input
            type="email"
            required
            maxLength={120}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            aria-label="Your email"
            autoComplete="email"
          />
          <button type="submit" disabled={state === "loading"}>
            {state === "loading" ? "…" : <>Subscribe <ArrowRight size={15} aria-hidden /></>}
          </button>
        </form>
      )}
      {state === "error" && <p className="sp-news__err">{msg}</p>}
    </div>
  );
}
