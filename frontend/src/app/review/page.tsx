"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { academyFetch, DEV_PREVIEW } from "@/lib/academy-client";

type Stage = "loading" | "signed-out" | "ready";

export default function ReviewPage() {
  const [stage, setStage] = useState<Stage>("loading");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [quote, setQuote] = useState("");
  const [existed, setExisted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await academyFetch("/academy/api/review").catch(() => null);
      if (!active) return;
      if (res && res.ok) {
        const data = await res.json().catch(() => null);
        if (data) {
          setName(data.name ?? "");
          if (data.review) {
            setExisted(true);
            setRole(data.review.role ?? "");
            setRating(data.review.rating ?? 0);
            setQuote(data.review.quote ?? "");
          }
        }
        setStage("ready");
      } else if (res && res.status === 401 && !DEV_PREVIEW) {
        setStage("signed-out");
      } else {
        setStage("ready");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Add the name to show with your review.");
      return;
    }
    if (rating < 1) {
      setError("Pick a star rating.");
      return;
    }
    if (quote.trim().length < 10) {
      setError("Write a sentence or two about your experience.");
      return;
    }
    setBusy(true);
    const res = await academyFetch("/academy/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: name, role, rating, quote }),
    }).catch(() => null);
    setBusy(false);
    if (res && res.ok) {
      setDone(true);
      return;
    }
    const data = res ? await res.json().catch(() => null) : null;
    setError(data?.error ?? "Could not save your review. Try again.");
  }

  return (
    <main className="rv-wrap">
      <div className="rv-card">
        {stage === "loading" && <p className="rv-muted">Loading…</p>}

        {stage === "signed-out" && (
          <>
            <p className="rv-kicker">PurveX Range</p>
            <h1 className="rv-title">Leave a review</h1>
            <p className="rv-lead">Sign in to your Range account first, then come back here to share how the labs have gone.</p>
            <Link className="rv-btn" href="/account/login?next=/review">
              Sign in
            </Link>
          </>
        )}

        {stage === "ready" && !done && (
          <>
            <p className="rv-kicker">PurveX Range</p>
            <h1 className="rv-title">{existed ? "Update your review" : "Leave a review"}</h1>
            <p className="rv-lead">Tell us how the labs have helped. Your review shows on the PurveX site.</p>

            <form className="rv-form" onSubmit={submit}>
              <label className="rv-field">
                <span>Name shown with your review</span>
                <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
              </label>

              <label className="rv-field">
                <span>Your role or track <em>(optional)</em></span>
                <input value={role} maxLength={80} onChange={(e) => setRole(e.target.value)} placeholder="e.g. SOC Analyst track" />
              </label>

              <div className="rv-field">
                <span>Rating</span>
                <div className="rv-stars" role="radiogroup" aria-label="Rating out of 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={"rv-star" + ((hover || rating) >= n ? " is-on" : "")}
                      aria-label={`${n} star${n > 1 ? "s" : ""}`}
                      aria-pressed={rating === n}
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(0)}
                      onClick={() => setRating(n)}
                    >
                      <Star size={28} fill={(hover || rating) >= n ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
              </div>

              <label className="rv-field">
                <span>Your review</span>
                <textarea
                  value={quote}
                  maxLength={400}
                  rows={5}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="What did the labs help you learn or prove?"
                />
                <small className="rv-count">{quote.length}/400</small>
              </label>

              {error && <p className="rv-error">{error}</p>}

              <button className="rv-btn" type="submit" disabled={busy}>
                {busy ? "Saving…" : existed ? "Update review" : "Post review"}
              </button>
            </form>
          </>
        )}

        {stage === "ready" && done && (
          <>
            <p className="rv-kicker">Thank you</p>
            <h1 className="rv-title">Your review is live</h1>
            <p className="rv-lead">It now shows on the PurveX site. You can come back to this page anytime to update it.</p>
            <Link className="rv-btn" href="/#reviews">
              See it on the site
            </Link>
          </>
        )}
      </div>

      <style>{RV_CSS}</style>
    </main>
  );
}

const RV_CSS = `
.rv-wrap { min-height: 100svh; display: flex; align-items: center; justify-content: center; padding: 48px 20px; background: #0b0b12; color: #f2f2f6; font-family: var(--font-space-grotesk, system-ui, sans-serif); }
.rv-card { width: 100%; max-width: 520px; border: 1px solid rgba(255,255,255,0.1); border-left: 3px solid #9a8cff; background: #121019; padding: 32px 30px 34px; }
.rv-kicker { margin: 0 0 6px; font-family: ui-monospace, monospace; font-size: 12.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #9a8cff; }
.rv-title { margin: 0 0 8px; font-size: 26px; font-weight: 650; letter-spacing: -0.01em; }
.rv-lead { margin: 0 0 22px; font-size: 15.5px; line-height: 1.55; color: #a5a5ae; }
.rv-muted { color: #a5a5ae; }
.rv-form { display: flex; flex-direction: column; gap: 18px; }
.rv-field { display: flex; flex-direction: column; gap: 7px; }
.rv-field > span { font-size: 13.5px; font-weight: 600; color: #e8e8ee; }
.rv-field em { font-style: normal; font-weight: 400; color: #74747e; }
.rv-field input, .rv-field textarea { width: 100%; box-sizing: border-box; padding: 11px 12px; border: 1px solid rgba(255,255,255,0.14); background: #0b0b12; color: #f2f2f6; font: inherit; font-size: 15px; border-radius: 0; }
.rv-field input:focus, .rv-field textarea:focus { outline: none; border-color: #9a8cff; }
.rv-field textarea { resize: vertical; line-height: 1.5; }
.rv-count { align-self: flex-end; font-size: 12px; color: #74747e; }
.rv-stars { display: flex; gap: 6px; }
.rv-star { display: inline-flex; padding: 2px; border: 0; background: none; color: #3a3a46; cursor: pointer; transition: color 150ms ease, transform 120ms ease; }
.rv-star:hover { transform: translateY(-1px); }
.rv-star.is-on { color: #f5b544; }
.rv-error { margin: -4px 0 0; font-size: 13.5px; color: #ff8a8a; }
.rv-btn { display: inline-block; align-self: flex-start; margin-top: 4px; padding: 12px 22px; border: 0; background: #9a8cff; color: #0b0b12; font: inherit; font-size: 15px; font-weight: 650; text-decoration: none; cursor: pointer; transition: filter 150ms ease; }
.rv-btn:hover { filter: brightness(1.08); }
.rv-btn:disabled { opacity: 0.6; cursor: default; }
`;
