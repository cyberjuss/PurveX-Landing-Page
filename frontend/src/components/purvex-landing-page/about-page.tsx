"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";

/* About — our mission. The deep why, each belief paired with an on-brand visual
   so the page reads as a crafted manifesto, not a wall of text. The founder's
   story lives on /about/founder. */

type Kind = "broken" | "shift" | "proof" | "future";

const BELIEFS: { kind: Kind; title: string; body: string }[] = [
  {
    kind: "broken",
    title: "The conventional path is broken",
    body: "For years, the path into technology has rewarded memorizing terminology over performing the work. People complete these programs able to name the tools but not to use them, and employers are left unable to distinguish those who have studied from those who can genuinely do the job.",
  },
  {
    kind: "shift",
    title: "The work has changed, but the training has not",
    body: "Artificial intelligence now writes the queries, summarizes the alerts, and generates the boilerplate, so the routine parts of the role are quickly being automated. What remains is judgment, and judgment is becoming the core of the work. Interpreting what a system is reporting, recognizing when to trust it, and knowing when to challenge it are skills that can only be developed through practice.",
  },
  {
    kind: "proof",
    title: "Skill should be demonstrable",
    body: "A résumé is a claim, and so is a certificate, and in a world where a convincing answer can be produced in seconds, claims carry less and less weight. What endures is evidence, real work performed on real systems under real conditions that others can see for themselves.",
  },
];

function MissionArt({ kind }: { kind: Kind }) {
  if (kind === "broken") {
    // a path into tech that breaks before it arrives
    return (
      <svg className="ab-art__svg" viewBox="0 0 200 150" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
        <path className="ab-art__dim" d="M18 95 H86" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
        <path className="ab-art__line" d="M18 95 H74" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
        <circle className="ab-art__dot" cx="74" cy="95" r="7" fill="currentColor" />
        {/* the gap */}
        <path className="ab-art__break" d="M92 78 l-8 17 l8 17 M108 78 l8 17 l-8 17" stroke="#e5484d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path className="ab-art__dim" d="M116 95 H182" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
        {/* a faded certificate, the thing that didn't get you across */}
        <rect className="ab-art__ghost" x="60" y="34" width="80" height="34" rx="2" stroke="currentColor" strokeWidth="2" />
        <path className="ab-art__ghost" d="M70 46 H118 M70 56 H104" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "shift") {
    // rote tasks automate away; judgment stays
    return (
      <svg className="ab-art__svg" viewBox="0 0 200 150" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
        <g className="ab-art__ghost">
          <rect x="22" y="34" width="86" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="22" y="60" width="86" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="22" y="86" width="86" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
          <path d="M30 42 l3 3 l6 -6 M30 68 l3 3 l6 -6 M30 94 l3 3 l6 -6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {/* judgment — the part that stays, in accent */}
        <circle className="ab-art__line ab-art__ring" cx="156" cy="68" r="26" stroke="currentColor" strokeWidth="3" />
        <circle className="ab-art__dot" cx="156" cy="68" r="7" fill="currentColor" />
        <path className="ab-art__line" d="M156 42 V30 M156 106 V94 M130 68 H118 M182 68 H194" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "proof") {
    // work an employer can press play on
    return (
      <svg className="ab-art__svg" viewBox="0 0 200 150" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
        <rect className="ab-art__line" x="34" y="34" width="132" height="82" rx="4" stroke="currentColor" strokeWidth="3" />
        <path className="ab-art__dim" d="M34 52 H166" stroke="currentColor" strokeWidth="2" />
        <circle className="ab-art__dim" cx="44" cy="43" r="2.4" fill="currentColor" /><circle className="ab-art__dim" cx="52" cy="43" r="2.4" fill="currentColor" /><circle className="ab-art__dim" cx="60" cy="43" r="2.4" fill="currentColor" />
        <path className="ab-art__line ab-art__play" d="M90 70 l26 15 l-26 15 Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        {/* a verified badge */}
        <circle cx="154" cy="104" r="14" fill="#16a34a" />
        <path d="M148 104 l4 4 l8 -8" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  // future — a path that climbs
  return (
    <svg className="ab-art__svg" viewBox="0 0 200 150" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
      <g className="ab-art__ghost">
        <rect x="26" y="96" width="30" height="24" rx="2" stroke="currentColor" strokeWidth="2" />
        <rect x="68" y="78" width="30" height="42" rx="2" stroke="currentColor" strokeWidth="2" />
        <rect x="110" y="56" width="30" height="64" rx="2" stroke="currentColor" strokeWidth="2" />
        <rect x="152" y="34" width="30" height="86" rx="2" stroke="currentColor" strokeWidth="2" />
      </g>
      <path className="ab-art__line ab-art__climb" d="M34 92 L82 72 L124 50 L172 28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path className="ab-art__line" d="M172 28 L158 30 M172 28 L170 42" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="ab-art__dot" cx="34" cy="92" r="6" fill="currentColor" />
    </svg>
  );
}

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <section className="ab-hero">
        <span className="sp-tag">Our mission</span>
        <h1>Closing the gap between learning technology and doing it</h1>
        <p className="ab-hero__lead">
          PurveX exists to close the distance between studying a field and being able to work in it, a distance
          that has never mattered more than it does now.
        </p>
        <p className="ab-hero__by">Built by practitioners who came up through the SOC and now train the next ones.</p>
        <Link href="/about/founder" className="ab-hero__founder">Meet the founder <ArrowRight size={14} /></Link>
      </section>

      <section className="ab-why">
        {BELIEFS.map((b, i) => (
          <div key={b.kind} className={`ab-belief${i % 2 ? " ab-belief--flip" : ""}`} data-r>
            <div className="ab-belief__text">
              <h2>{b.title}</h2>
              <p>{b.body}</p>
            </div>
            <div className={`ab-art ab-art--${b.kind}`}><MissionArt kind={b.kind} /></div>
          </div>
        ))}

        <blockquote className="ab-vision">
          <span className="ab-vision__k">Our vision</span>
          We are building toward a future in which entering technology depends not on whom you know or what you
          can afford, but <em>on whether you can do the work.</em>
        </blockquote>

        <div className="ab-belief" data-r>
          <div className="ab-belief__text">
            <h2>The future we are building toward</h2>
            <p>
              A future in which learning means standing up a real environment and defending it, rather than
              watching a lecture, and in which an employer can see precisely what a candidate is capable of. That
              outcome serves learners, the teams that hire them, and the field as a whole. PurveX exists to help
              bring it about.
            </p>
          </div>
          <div className="ab-art ab-art--future"><MissionArt kind="future" /></div>
        </div>
      </section>

      <section className="ab-close">
        <p className="ab-close__line">If this resonates, start doing the work.</p>
        <div className="ab-close__row">
          <Link href="/cybersecurity-training#pricing" className="ab-close__book">
            Start training <ArrowRight size={16} />
          </Link>
          <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="ab-close__more">
            Book 30 minutes <ArrowRight size={14} />
          </a>
        </div>
      </section>

      <style>{AB_CSS}</style>
    </SiteChrome>
  );
}

const AB_CSS = `
.ab-hero { max-width: 760px; margin: 0 auto; padding: clamp(56px, 8vw, 100px) 0 0 }
.ab-hero h1 {
  margin: 18px 0 0; font-family: var(--font-display); font-weight: 700;
  font-size: clamp(2.1rem, 4.4vw, 3.1rem); line-height: 1.1; letter-spacing: -.04em; color: var(--ink); text-wrap: balance;
}
.ab-hero__lead { margin: 20px 0 0; max-width: 58ch; font-size: 1.18rem; line-height: 1.6; color: var(--ink-soft) }
.ab-hero__by { margin: 22px 0 0; max-width: 54ch; font-size: .95rem; line-height: 1.5; color: var(--muted) }
.ab-hero__founder { display: inline-flex; align-items: center; gap: 7px; margin-top: 16px; padding: 11px 20px; background: #fff; border: 1px solid var(--border-strong); font-family: var(--font-display); font-weight: 650; font-size: .92rem; color: var(--accent-deep); text-decoration: none; transition: border-color .2s var(--ease), transform .2s var(--ease), box-shadow .2s var(--ease) }
.ab-hero__founder:hover { border-color: var(--accent); transform: translateY(-1px); box-shadow: 0 8px 20px -12px rgba(85,70,224,.4) }
.ab-hero__founder svg { transition: transform .2s var(--ease) }
.ab-hero__founder:hover svg { transform: translateX(2px) }

.ab-why { max-width: 1000px; margin: clamp(44px, 6vw, 72px) auto 0 }

/* each belief: text + an on-brand visual, alternating sides */
.ab-belief {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .82fr); gap: 32px 56px; align-items: center;
  margin-top: clamp(40px, 6vw, 64px);
}
.ab-belief:first-child { margin-top: 0 }
.ab-belief--flip .ab-belief__text { order: 2 }
.ab-belief__text h2 {
  margin: 0; font-family: var(--font-display); font-weight: 650; letter-spacing: -.025em; line-height: 1.15;
  font-size: clamp(1.4rem, 2.4vw, 1.75rem); color: var(--ink);
}
.ab-belief__text p { margin: 12px 0 0; max-width: 54ch; font-size: 1.08rem; line-height: 1.7; color: var(--ink-soft); text-wrap: pretty }

.ab-art {
  position: relative; display: grid; place-items: center; aspect-ratio: 4 / 3; padding: 18px;
  background: radial-gradient(rgba(106,92,255,.1) 1px, transparent 1px) 0 0 / 14px 14px, var(--accent-soft);
  border: 1px solid rgba(106,92,255,.2);
  clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%);
}
.ab-art::after { content: ""; position: absolute; top: 0; right: 0; width: 16px; height: 16px; background: var(--accent) }
.ab-art__svg { display: block; width: 100%; height: 100%; color: var(--accent) }
.ab-art__line { color: var(--accent) }
.ab-art__ghost { color: var(--accent); opacity: .3 }
.ab-art__dim { opacity: .35 }
.ab-art__dot { color: var(--accent) }

/* ── motion: reveal on scroll, art comes alive ── */
.ab-belief[data-r] { opacity: 0; transform: translateY(22px); transition: opacity .7s var(--ease), transform .7s var(--ease) }
.ab-belief[data-r].in { opacity: 1; transform: none }
.ab-art__dot { transform-box: fill-box; transform-origin: center; animation: ab-dot 2.4s ease-in-out infinite }
@keyframes ab-dot { 0%, 100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.4); opacity: .6 } }
/* the broken path's dots travel toward the gap */
.ab-art--broken .ab-art__line, .ab-art--broken .ab-art__dim { animation: ab-flow 1.6s linear infinite }
@keyframes ab-flow { to { stroke-dashoffset: -11 } }
/* judgment ring and the play button breathe */
.ab-art__ring, .ab-art__play { transform-box: fill-box; transform-origin: center; animation: ab-breathe 2.8s ease-in-out infinite }
@keyframes ab-breathe { 0%, 100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.07); opacity: .82 } }
/* the climbing line draws itself in as the block scrolls into view */
.ab-art__climb { stroke-dasharray: 230; stroke-dashoffset: 230 }
.ab-belief[data-r].in .ab-art__climb { animation: ab-draw 1.2s var(--ease) .15s forwards }
@keyframes ab-draw { to { stroke-dashoffset: 0 } }
@media (prefers-reduced-motion: reduce) {
  .ab-belief[data-r] { opacity: 1; transform: none; transition: none }
  .ab-art__dot, .ab-art--broken .ab-art__line, .ab-art--broken .ab-art__dim, .ab-art__ring, .ab-art__play { animation: none }
  .ab-art__climb { stroke-dasharray: none; stroke-dashoffset: 0 }
}

.ab-vision {
  max-width: 900px; margin: clamp(56px, 8vw, 104px) auto; padding: 0; border: 0; text-align: center;
  font-family: var(--font-display); font-weight: 600; letter-spacing: -.02em; line-height: 1.28;
  font-size: clamp(1.35rem, 2.6vw, 1.9rem); color: var(--ink); text-wrap: balance;
}
.ab-vision__k { display: block; margin-bottom: 20px; font-family: var(--font-mono); font-size: .72rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--accent-deep) }
.ab-vision em { font-style: normal; color: var(--accent-deep) }

.ab-close {
  max-width: 1000px; margin: clamp(44px, 6vw, 72px) auto 72px; padding-top: 36px; border-top: 1px solid var(--border);
}
.ab-close__line { margin: 0; max-width: 54ch; font-family: var(--font-display); font-size: clamp(1.3rem, 2.2vw, 1.55rem); font-weight: 650; letter-spacing: -.02em; line-height: 1.3; color: var(--ink) }
.ab-close__row { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; margin-top: 26px }
.ab-close__book {
  display: inline-flex; align-items: center; gap: 8px; padding: 13px 24px;
  background: var(--grad-accent, var(--accent-deep)); color: #fff;
  font-family: var(--font-display); font-weight: 650; font-size: .96rem; letter-spacing: -.005em; text-decoration: none;
  box-shadow: 0 10px 24px -10px rgba(85,70,224,.6);
  transition: transform .2s var(--ease), box-shadow .2s var(--ease), filter .2s var(--ease);
}
.ab-close__book:hover { transform: translateY(-2px); filter: brightness(1.06); box-shadow: 0 16px 32px -12px rgba(85,70,224,.7) }
.ab-close__book svg { transition: transform .2s var(--ease) }
.ab-close__book:hover svg { transform: translateX(2px) }
.ab-close__more { display: inline-flex; align-items: center; gap: 6px; font-size: .95rem; font-weight: 650; color: var(--accent-deep); text-decoration: none; transition: gap .25s var(--ease) }
.ab-close__more:hover { gap: 10px }

@media (max-width: 760px) {
  .ab-belief { grid-template-columns: 1fr; gap: 22px }
  .ab-belief--flip .ab-belief__text { order: 0 }
  .ab-art { aspect-ratio: 16 / 9; max-width: 440px }
}
`;
