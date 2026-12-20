"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Flag, ListChecks, Wrench } from "lucide-react";
import type { TrailLink } from "./trail-dock";

export type WeekStep = {
  label: string;
  kind: "section" | "quiz" | "challenge" | "troubleshooting";
  done: boolean;
  /** "5 min", "8 questions", "Hands-on". */
  meta: string;
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function StepMark({ step, n, on }: { step: WeekStep; n: number; on?: boolean }) {
  if (step.done && !on) return <Check strokeWidth={3} aria-hidden />;
  if (step.kind === "quiz") return <ListChecks aria-hidden />;
  if (step.kind === "challenge") return <Flag aria-hidden />;
  if (step.kind === "troubleshooting") return <Wrench aria-hidden />;
  return <>{pad(n + 1)}</>;
}

/** The bar pinned over the week: back, where you are (opens every chapter), next. */
export function WeekBar({
  steps,
  active,
  onGo,
  prev,
  next,
}: {
  steps: WeekStep[];
  active: number;
  onGo: (i: number) => void;
  prev: TrailLink | null;
  next: TrailLink | null;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const current = steps[active];
  const doneCount = steps.filter((s) => s.done).length;
  if (!current) return null;
  return (
    <div className="ax-wkbar" ref={wrap} data-tour="week-bar">
      <button type="button" className="ax-wkbar__step" onClick={() => prev?.go()} disabled={!prev} aria-label={prev ? `Back: ${prev.label}` : "Back"}>
        <ChevronLeft aria-hidden />
      </button>
      <button
        type="button"
        className="ax-wkbar__where"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="ax-wkbar__n">
          {pad(active + 1)}
          <span>/{pad(steps.length)}</span>
        </span>
        <span className="ax-wkbar__label">{current.label}</span>
        <span className="ax-wkbar__all">
          All chapters <ChevronDown aria-hidden />
        </span>
        <span className="ax-wkbar__meter" aria-hidden>
          <i style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </span>
      </button>
      <button type="button" className="ax-wkbar__next" onClick={() => next?.go()} disabled={!next}>
        <span>{next ? next.label : "Done"}</span>
        <ChevronRight aria-hidden />
      </button>
      {open && (
        <ol className="ax-wkbar__menu">
          {steps.map((s, i) => (
            <li key={`${s.kind}:${s.label}`}>
              <button
                type="button"
                className={`${i === active ? "is-on" : ""}${s.done ? " is-done" : ""}`}
                aria-current={i === active ? "step" : undefined}
                onClick={() => {
                  setOpen(false);
                  onGo(i);
                }}
              >
                <i>
                  <StepMark step={s} n={i} on={i === active} />
                </i>
                <span>{s.label}</span>
                <em>{s.meta}</em>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The week laid out as numbered chapter cards, at the top of the reading. */
export function WeekMap({ steps, active, onGo }: { steps: WeekStep[]; active: number; onGo: (i: number) => void }) {
  const doneCount = steps.filter((s) => s.done).length;
  const left = steps.filter((s) => !s.done).reduce((n, s) => n + (parseInt(s.meta, 10) || 0) * (s.meta.endsWith("min") ? 1 : 0), 0);
  const pct = steps.length ? doneCount / steps.length : 0;
  return (
    <nav className="ax-wkmap" aria-label="This week" data-tour="week-map">
      <header className="ax-wkmap__head">
        <svg className="ax-wkmap__ring" viewBox="0 0 40 40" aria-hidden>
          <circle cx="20" cy="20" r="16" />
          <circle cx="20" cy="20" r="16" className="is-fill" style={{ strokeDasharray: `${pct * 100.5} 100.5` }} />
        </svg>
        <div>
          <h2>This week</h2>
          <p>
            {doneCount} of {steps.length} done{left > 0 ? ` · about ${left} min of reading left` : ""}
          </p>
        </div>
      </header>
      <ol className="ax-wkmap__grid">
        {steps.map((s, i) => (
          <li key={`${s.kind}:${s.label}`} style={{ ["--i" as string]: i }}>
            <button
              type="button"
              onClick={() => onGo(i)}
              className={`ax-wkcard ax-wkcard--${s.kind}${i === active ? " is-on" : ""}${s.done ? " is-done" : ""}`}
              aria-current={i === active ? "step" : undefined}
            >
              <i className="ax-wkcard__n">
                <StepMark step={s} n={i} on={i === active} />
              </i>
              <span className="ax-wkcard__label">{s.label}</span>
              <em className="ax-wkcard__meta">{s.done ? "Done" : s.meta}</em>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
