"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { RankEmblem } from "./rank-emblem";
import { RANKS, type Rank } from "@/lib/academy-badges";

// A brief, earned-feeling moment when a student reaches a new rank: the
// credential emblem stamps in once, then dismisses. Gated on the last rank we
// recorded for this browser, so it fires on advancement and never on a reload.
// No celebration on the first record -- that would fire for everyone at once.
const KEY = "pvx-rank-seen";

export function MilestoneSeal({ rank }: { rank: Rank | null }) {
  const [show, setShow] = useState<Rank | null>(null);

  useEffect(() => {
    if (!rank) return;
    const indexOf = (id: string | null) => RANKS.findIndex((r) => r.id === id);
    let seen: string | null = null;
    try {
      seen = localStorage.getItem(KEY);
    } catch {}
    try {
      localStorage.setItem(KEY, rank.id);
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (seen !== null && indexOf(rank.id) > indexOf(seen)) setShow(rank);
  }, [rank]);

  useEffect(() => {
    if (!show) return;
    const t = window.setTimeout(() => setShow(null), 4200);
    return () => window.clearTimeout(t);
  }, [show]);

  if (!show || typeof document === "undefined") return null;
  return createPortal(
    <div className="ms-seal" role="status" aria-live="polite" onClick={() => setShow(null)}>
      <div className="ms-seal__card">
        <span className="ms-seal__emblem">
          <RankEmblem rank={show} size={76} />
        </span>
        <span className="ms-seal__kicker">Rank earned</span>
        <strong className="ms-seal__title">{show.title}</strong>
        <span className="ms-seal__hint">Tap to dismiss</span>
      </div>
    </div>,
    document.body
  );
}
