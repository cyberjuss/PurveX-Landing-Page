"use client";

import { useState } from "react";
import "./concept-triad.css";

// The CIA triad as a clickable diagram: pick a leg and the panel says what
// that property protects, what its failure is called, and a concrete example
// from the job. The three failures line up with how the lessons name them
// (leak / tampering / outage), so this reinforces the week's vocabulary.
type Leg = "c" | "i" | "a";

const LEGS: Record<
  Leg,
  { key: Leg; mark: string; name: string; protects: string; failure: string; example: string }
> = {
  c: {
    key: "c",
    mark: "C",
    name: "Confidentiality",
    protects: "that only people who are allowed to see information can see it",
    failure: "a leak: someone who should never have a copy now has one",
    example: "An unencrypted laptop is stolen and the thief reads every file on it.",
  },
  i: {
    key: "i",
    mark: "I",
    name: "Integrity",
    protects: "that information is what it should be, and has not been changed",
    failure: "tampering: the data was altered without permission",
    example: "An invoice's bank details are changed in transit, so the money lands in the wrong account.",
  },
  a: {
    key: "a",
    mark: "A",
    name: "Availability",
    protects: "that information and systems are there the moment people need them",
    failure: "an outage: the service is down when it is needed",
    example: "A flood of junk traffic knocks the company site offline during a busy sale.",
  },
};

const ORDER: Leg[] = ["c", "i", "a"];
// The triangle's three edges, drawn once each. The two that touch the chosen
// corner light up; nothing is drawn over anything else.
const EDGES: [Leg, Leg][] = [
  ["c", "i"],
  ["i", "a"],
  ["a", "c"],
];

// Vertex positions in the SVG's own coordinate space (300 x 288). Each letter
// box is centred on its vertex, so the triangle's lines meet the boxes; the
// top label sits above its box and the bottom labels below theirs, which is
// why there is room above C and below I and A.
const W = 300;
const H = 288;
const POS: Record<Leg, { x: number; y: number }> = {
  c: { x: 150, y: 72 },
  i: { x: 254, y: 232 },
  a: { x: 46, y: 232 },
};

export function ConceptTriad() {
  const [active, setActive] = useState<Leg>("c");

  const step = (dir: 1 | -1) => {
    const i = ORDER.indexOf(active);
    setActive(ORDER[(i + dir + ORDER.length) % ORDER.length]);
  };

  const info = LEGS[active];

  return (
    <div className="ct" role="group" aria-label="The CIA triad, interactive">
      <div className="ct__stage">
        <svg viewBox={`0 0 ${W} ${H}`} className="ct__svg" aria-hidden="true">
          <polygon className="ct__tri" points={`${POS.c.x},${POS.c.y} ${POS.i.x},${POS.i.y} ${POS.a.x},${POS.a.y}`} />
          {EDGES.map(([from, to]) => (
            <line
              key={`${from}${to}`}
              className={`ct__edge${from === active || to === active ? " is-on" : ""}`}
              x1={POS[from].x}
              y1={POS[from].y}
              x2={POS[to].x}
              y2={POS[to].y}
            />
          ))}
        </svg>
        <div
          className="ct__nodes"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") {
              e.preventDefault();
              step(1);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
              e.preventDefault();
              step(-1);
            }
          }}
        >
          {ORDER.map((leg) => {
            const p = POS[leg];
            return (
              <button
                key={leg}
                type="button"
                className={`ct__node ct__node--${leg}${leg === active ? " is-on" : ""}`}
                style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
                aria-pressed={leg === active}
                aria-label={LEGS[leg].name}
                onClick={() => setActive(leg)}
              >
                <span className="ct__mark">{LEGS[leg].mark}</span>
                <span className="ct__nodename">{LEGS[leg].name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="ct__panel" aria-live="polite">
        <span className="ct__kicker">{info.name}</span>
        <p className="ct__protects">
          Protects <strong>{info.protects}</strong>.
        </p>
        <dl className="ct__rows">
          <div className="ct__row">
            <dt>When it fails</dt>
            <dd>{info.failure}.</dd>
          </div>
          <div className="ct__row">
            <dt>On the job</dt>
            <dd>{info.example}</dd>
          </div>
        </dl>
        <p className="ct__hint" aria-hidden="true">
          Pick a corner, or use the arrow keys.
        </p>
      </div>
    </div>
  );
}
