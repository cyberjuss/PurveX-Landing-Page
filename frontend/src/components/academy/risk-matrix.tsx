"use client";

import { useState } from "react";
import "./risk-matrix.css";

// The risk matrix as a clickable grid: likelihood up the side, impact along
// the bottom, and three real items placed where they sit. Pick an item and the
// panel says why it lands there and what you would do about it. The grid's
// colours and the three examples match the static heatmap in the Risk lesson,
// so this makes "risk = likelihood x impact" tactile instead of duplicating it.
type Item = "vpn" | "intern" | "testbox";

type Heat = "good" | "warn" | "bad";

// Rows run High, Medium, Low (top to bottom). Columns run Low, Medium, High
// (left to right). Same shape as the lesson's heatmap.
const CELLS: Heat[][] = [
  ["warn", "bad", "bad"],
  ["good", "warn", "bad"],
  ["good", "good", "warn"],
];

const LIKELIHOOD = ["High", "Medium", "Low"];
const IMPACT = ["Low", "Medium", "High"];

const ITEMS: Record<
  Item,
  { key: Item; name: string; row: number; col: number; verdict: string; detail: string; action: string }
> = {
  vpn: {
    key: "vpn",
    name: "VPN with no MFA",
    row: 0,
    col: 2,
    verdict: "Fix this first",
    detail:
      "Reachable from the internet and guarding everything behind it. Likely to be tried, and costly if it works, so it sits top-right.",
    action: "Turn on MFA now. This is where the first hour and the first dollar go.",
  },
  intern: {
    key: "intern",
    name: "Old intern account",
    row: 1,
    col: 1,
    verdict: "Worth fixing, not first",
    detail:
      "A valid account nobody uses. Someone could find it, but it holds no special access, so likelihood and impact are both middling.",
    action: "Disable it in the next access cleanup.",
  },
  testbox: {
    key: "testbox",
    name: "Isolated test box",
    row: 2,
    col: 0,
    verdict: "Lowest priority",
    detail:
      "Nothing can reach it and it holds nothing. The exact same flaw that is urgent on the VPN barely matters here.",
    action: "Patch it when convenient. The flaw alone is not the risk.",
  },
};

const ORDER: Item[] = ["vpn", "intern", "testbox"];

export function RiskMatrix() {
  const [active, setActive] = useState<Item>("vpn");

  const step = (dir: 1 | -1) => {
    const i = ORDER.indexOf(active);
    setActive(ORDER[(i + dir + ORDER.length) % ORDER.length]);
  };

  const info = ITEMS[active];

  return (
    <div className="rm" role="group" aria-label="The risk matrix, interactive">
      <div className="rm__stage">
        <span className="rm__axis rm__axis--y" aria-hidden="true">
          Likelihood
        </span>
        <div className="rm__plot">
          <div
            className="rm__grid"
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
            {CELLS.map((cols, r) =>
              cols.map((heat, c) => {
                const item = ORDER.find((k) => ITEMS[k].row === r && ITEMS[k].col === c);
                return (
                  <div key={`${r}-${c}`} className={`rm__cell rm__cell--${heat}`}>
                    {item && (
                      <button
                        type="button"
                        className={`rm__dot${item === active ? " is-on" : ""}`}
                        aria-pressed={item === active}
                        aria-label={`${ITEMS[item].name}: ${LIKELIHOOD[r].toLowerCase()} likelihood, ${IMPACT[c].toLowerCase()} impact`}
                        onClick={() => setActive(item)}
                      >
                        <span className="rm__dotname">{ITEMS[item].name}</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
          <div className="rm__ticks rm__ticks--y" aria-hidden="true">
            {LIKELIHOOD.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <div className="rm__ticks rm__ticks--x" aria-hidden="true">
            {IMPACT.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <span className="rm__axis rm__axis--x" aria-hidden="true">
            Impact
          </span>
        </div>
      </div>

      <div className="rm__panel" aria-live="polite">
        <span className="rm__kicker">{info.name}</span>
        <p className="rm__verdict">
          {info.verdict}
          <span className="rm__coords">
            {" "}
            &middot; {LIKELIHOOD[info.row].toLowerCase()} likelihood, {IMPACT[info.col].toLowerCase()} impact
          </span>
        </p>
        <dl className="rm__rows">
          <div className="rm__row">
            <dt>Why here</dt>
            <dd>{info.detail}</dd>
          </div>
          <div className="rm__row">
            <dt>What you do</dt>
            <dd>{info.action}</dd>
          </div>
        </dl>
        <p className="rm__hint" aria-hidden="true">
          Pick an item, or use the arrow keys.
        </p>
      </div>
    </div>
  );
}
