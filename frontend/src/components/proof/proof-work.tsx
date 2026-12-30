import { ProofGallery } from "@/components/proof/proof-gallery";
import { itemInTrack } from "@/lib/academy-track";
import type { ProofGroup, Track } from "@/lib/academy-proof";

// The "Hands-on experience" list on the public portfolio. When the student has
// chosen a track (they have work in both SOC and Help Desk), the list shows only
// the work that fits that role, by skill area, with shared work included.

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

export function ProofWork({ items, track }: { items: WorkCard[]; track: Track | null }) {
  const shown = track ? items.filter((it) => itemInTrack(it, track)) : items;

  return (
    <>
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
