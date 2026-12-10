"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";

/* About — our mission. The deep why: the path into tech is broken, the work has
   changed, skill should be provable, and the future we're building for learners.
   No feature list; the founder's story lives on /about/founder. */

const BELIEFS = [
  {
    title: "The way in is broken",
    body: "For years, the path into tech has meant certifications and courses that reward memorizing terms over doing the work. People finish them able to name the tools but not use them. Employers can't tell who actually studied from who can do the job.",
  },
  {
    title: "The work changed; the training didn't",
    body: "AI now writes the query, summarizes the alert, and generates the boilerplate. The rote parts of the job are being automated away. What's left, and what's becoming the whole job, is judgment: reading what a system is telling you, knowing when to trust it, and knowing when to push back. You only learn that by doing it.",
  },
  {
    title: "Skill should be something you can prove",
    body: "A résumé is a claim. A certificate is a claim. When anyone can generate a polished answer in seconds, claims are worth less and less. What holds up is evidence: real work someone can watch you do, on real systems, under real conditions.",
  },
];

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <section className="ab-hero">
        <span className="sp-tag">Our mission</span>
        <h1>A better way into tech, built on doing.</h1>
        <p className="ab-hero__lead">
          PurveX exists for one reason: to close the distance between learning a field and actually working in
          it. Here&apos;s why that matters more now than ever.
        </p>
      </section>

      <section className="ab-why">
        {BELIEFS.map((b) => (
          <div key={b.title} className="ab-why__block">
            <h2>{b.title}</h2>
            <p>{b.body}</p>
          </div>
        ))}

        <blockquote className="ab-vision">
          We&apos;re building for a future where breaking into tech doesn&apos;t depend on who you know or what you can
          afford, only on whether you can do the work.
        </blockquote>

        <div className="ab-why__block">
          <h2>The future we&apos;re building for</h2>
          <p>
            A future where learning means standing up a real environment and defending it, not watching a video.
            Where an employer can press play and see exactly what you&apos;re capable of. That is better for
            learners, better for the teams that hire them, and better for the whole field. PurveX is how we help
            get there.
          </p>
        </div>
      </section>

      <section className="ab-close">
        <p className="ab-close__line">If that&apos;s the future you want to be part of, come build it with us.</p>
        <div className="ab-close__row">
          <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--prim sp-btn--sm">
            Book 30 minutes <ArrowRight size={15} />
          </a>
          <Link href="/about/founder" className="ab-close__more">
            The founder&apos;s story <ArrowRight size={14} />
          </Link>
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

.ab-why { max-width: 720px; margin: clamp(44px, 6vw, 72px) auto 0 }
.ab-why__block { margin-top: clamp(32px, 4.5vw, 48px) }
.ab-why__block:first-child { margin-top: 0 }
.ab-why__block h2 {
  margin: 0; font-family: var(--font-display); font-weight: 650; letter-spacing: -.025em; line-height: 1.15;
  font-size: clamp(1.4rem, 2.4vw, 1.75rem); color: var(--ink);
}
.ab-why__block p { margin: 12px 0 0; max-width: 66ch; font-size: 1.1rem; line-height: 1.75; color: var(--ink-soft); text-wrap: pretty }

.ab-vision {
  margin: clamp(44px, 6vw, 72px) 0; padding-left: 24px; border-left: 3px solid var(--accent);
  font-family: var(--font-display); font-weight: 500; letter-spacing: -.02em; line-height: 1.3;
  font-size: clamp(1.5rem, 3vw, 2.1rem); color: var(--ink); text-wrap: balance;
}

.ab-close {
  max-width: 720px; margin: clamp(44px, 6vw, 72px) auto 72px; padding-top: 36px; border-top: 1px solid var(--border);
}
.ab-close__line { margin: 0; max-width: 54ch; font-family: var(--font-display); font-size: clamp(1.2rem, 2vw, 1.4rem); font-weight: 600; letter-spacing: -.02em; line-height: 1.35; color: var(--ink) }
.ab-close__row { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; margin-top: 24px }
.ab-close__more { display: inline-flex; align-items: center; gap: 6px; font-size: .95rem; font-weight: 650; color: var(--accent-deep); text-decoration: none; transition: gap .25s var(--ease) }
.ab-close__more:hover { gap: 10px }
`;
