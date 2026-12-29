"use client";

import { useState } from "react";
import { ProofGallery } from "@/components/proof/proof-gallery";
import { itemInTrack } from "@/lib/academy-track";
import type { ProofGroup, Track } from "@/lib/academy-proof";

// The "Hands-on experience" list on the public portfolio, with a live toggle
// when the student targets more than one track. Each item is placed by where it
// was earned and the skill area it fits, so a SOC portfolio shows SOC Center
// work and a Help Desk portfolio shows the lab work, with shared work in both.

export type WorkCard = {
  job: string;
  title: string;
  actions: string[];
  verified: boolean;
  group: ProofGroup;
  from: string;
  featured: boolean;
  shots: { src: string; caption: string }[];
};

export function ProofWork({
  items,
  trackChoices,
  defaultTrack,
}: {
  items: WorkCard[];
  trackChoices: { track: Track; label: string }[];
  defaultTrack: Track;
}) {
  const [track, setTrack] = useState<Track>(defaultTrack);
  const multi = trackChoices.length > 1;
  const shown = multi ? items.filter((it) => itemInTrack(it, track)) : items;

  return (
    <>
      {multi && (
        <div className="pp-tracks" role="group" aria-label="Portfolio role">
          {trackChoices.map((c) => (
            <button key={c.track} type="button" aria-pressed={track === c.track} onClick={() => setTrack(c.track)}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      <ul className="pp-jobs">
        {shown.map((it) => (
          <li key={it.job} className={it.shots.length ? "has-shots" : ""}>
            <div className="pp-job">
              <h3>
                {it.title}
                {it.featured && (
                  <span className="pp-featured" title="One of the student's top picks">
                    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="none">
                      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
                    </svg>
                    Top pick
                  </span>
                )}
                {it.verified && (
                  <span className="pp-verified" title="From a lab PurveX built, not a self-report">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
                      <path d="M8.5 12l2.5 2.5 4.5-5" />
                    </svg>
                    Verified by PurveX
                  </span>
                )}
              </h3>
              <ul className="pp-act">
                {it.actions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <ProofGallery title={it.title} shots={it.shots} />
          </li>
        ))}
      </ul>
    </>
  );
}
