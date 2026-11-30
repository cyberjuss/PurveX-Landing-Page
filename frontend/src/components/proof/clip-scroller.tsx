"use client";

import { useRef, type ReactNode } from "react";

// A carousel for four or more clips: the server renders the cards, this wraps
// them with prev/next buttons and arrow-key scrolling so the row is reachable
// without a trackpad and its scrollability is obvious. Fewer clips never use it.
export function ClipScroller({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <div className="pp-clips-wrap">
      <button type="button" className="pp-clips-nav pp-clips-nav--prev" aria-label="Previous clips" onClick={() => scroll(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <ul
        className="pp-clips pp-clips--carousel"
        ref={ref}
        tabIndex={0}
        aria-label="Recorded challenge clips, scroll for more"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            scroll(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            scroll(-1);
          }
        }}
      >
        {children}
      </ul>
      <button type="button" className="pp-clips-nav pp-clips-nav--next" aria-label="More clips" onClick={() => scroll(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
  );
}
