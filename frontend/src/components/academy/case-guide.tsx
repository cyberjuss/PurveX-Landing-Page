"use client";

// "How a case works", as a walkthrough rather than a wall of bullets. Each
// step lights the real control in the console and puts the card beside it,
// the same way the portal's own first-run tours work (tour.tsx / tour.css),
// so the console is explained by pointing at it.
//
// The console is a fixed overlay at z-index 60; the tour layer is 95, so the
// card and the lit outline sit above it.

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Compass, LifeBuoy, ListOrdered, ShieldCheck, Target, type LucideIcon } from "lucide-react";
import { CARD_W, NARROW, PAD, caret, findTarget, place, type Box, type Side } from "./tour";
import "./tour.css";
import "./case-guide.css";

type Step = { sel?: string; icon: LucideIcon; title: string; body: string };

const STEPS: Step[] = [
  {
    sel: ".sm-steps",
    icon: ListOrdered,
    title: "Six steps, in order",
    body: "They run down the left. Each one opens when the one before it is done, and you can go back to any step you have finished.",
  },
  {
    sel: ".sm-dock__mid",
    icon: Target,
    title: "One thing at a time",
    body: "This line always names the one thing to do now. It ticks itself as your work lands, so you never have to work out where you are.",
  },
  {
    sel: ".sm-verified",
    icon: ShieldCheck,
    title: "Range checks your work",
    body: "Your answers come from your own lab and Sentinel logs, and Range verifies them there. Typing a guess is not enough.",
  },
  {
    sel: ".sm-dock__stuck",
    icon: LifeBuoy,
    title: "Stuck? Ask for a hint",
    body: "This button opens the hints for the step you are on, the brief again, and Coach. Coach asks you questions back rather than handing you the answer.",
  },
];

export function CaseGuide({ onClose, started }: { onClose: () => void; started?: boolean }) {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [at, setAt] = useState<{ top: number; left: number; side: Side } | null>(null);
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null);
  const card = useRef<HTMLDivElement>(null);

  // Drop any step whose control is not on screen, so the run never describes
  // something that is not there.
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const live = STEPS.filter((s) => !s.sel || findTarget(s.sel));
      setSteps(live.length ? live : STEPS);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const step = steps?.[i];

  const measure = useCallback(() => {
    if (!step) return;
    const narrow = window.innerWidth < NARROW;
    const el = narrow ? null : findTarget(step.sel);
    if (!el) {
      setBox(null);
      setAt(null);
      setTip(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const b: Box = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
    const ch = card.current?.offsetHeight ?? 220;
    const spot = place(b, CARD_W, ch);
    setBox(b);
    setAt(spot);
    setTip(caret(b, spot, CARD_W, ch));
  }, [step]);

  // Measuring happens on the next frame rather than in the effect body: the
  // card has to be laid out before its height can place it, and the console
  // animates its panels in. The same follow-then-settle the portal tour uses.
  useEffect(() => {
    let raf = 0;
    const until = performance.now() + 600;
    const follow = () => {
      measure();
      if (performance.now() < until) raf = window.requestAnimationFrame(follow);
    };
    raf = window.requestAnimationFrame(follow);
    const onMove = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(measure);
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [measure]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, (steps?.length ?? 1) - 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, steps]);

  if (!steps || !step) return null;
  const last = i === steps.length - 1;
  const Icon = step.icon;

  return createPortal(
    <div className={`tour cg${box ? " tour--lit" : ""}`} role="dialog" aria-modal="true" aria-labelledby="cg-title">
      <div className="tour__scrim" aria-hidden="true" />
      {box && <div className="tour__spot" style={box} aria-hidden="true" />}
      {tip && at && <span className={`tour__tip tour__tip--${at.side}`} style={tip} aria-hidden="true" />}

      <div className="tour__card" ref={card} style={at ? { top: at.top, left: at.left, width: CARD_W } : undefined}>
        <header className="tour__strip">
          <span className="tour__kicker">
            <Compass className="h-3.5 w-3.5" aria-hidden /> Guide
          </span>
          <strong>How a case works</strong>
          <button type="button" className="tour__skip" onClick={onClose}>
            Skip
          </button>
        </header>
        <span className="tour__bar" aria-hidden="true">
          <span style={{ width: `${((i + 1) / steps.length) * 100}%` }} />
        </span>

        <div className="tour__main" key={i} aria-live="polite">
          <div className="tour__head">
            <span className="tour__ic cg__ic" aria-hidden="true">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <h2 id="cg-title">{step.title}</h2>
          </div>
          <p className="tour__lede">{step.body}</p>
        </div>

        <footer className="tour__foot">
          <span className="tour__count">
            {i + 1} of {steps.length}
          </span>
          <span className="tour__dots">
            {steps.map((s, n) => (
              <button
                key={s.title}
                type="button"
                className={n === i ? "is-on" : n < i ? "is-past" : undefined}
                aria-label={`Step ${n + 1}: ${s.title}`}
                onClick={() => setI(n)}
              />
            ))}
          </span>
          <span className="tour__btns">
            {i > 0 && (
              <button type="button" className="tour__back" onClick={() => setI(i - 1)} aria-label="Back">
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <button type="button" className="tour__go" onClick={() => (last ? onClose() : setI(i + 1))}>
              {last ? (started ? "Back to the case" : "Start the case") : "Next"} <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </span>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
