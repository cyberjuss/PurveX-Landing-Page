"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Camera, Linkedin, Server, Sparkles, Wrench } from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";

/* About. One idea: PurveX closes the gap between studying security and doing it.
   A picture on the left, the gap-closers on the right. Simple. The full founder
   story lives on /about/founder. */

const PILLARS = [
  {
    Icon: Server,
    title: "A real lab environment",
    body: "Your own live Active Directory domain to defend — not slides, and not a sandbox you can't really touch.",
  },
  {
    Icon: BookOpen,
    title: "The fundamentals first",
    body: "Start with the basics done right, so every step after it has something solid to stand on.",
  },
  {
    Icon: Wrench,
    title: "Beyond capture-the-flag",
    body: "You make real changes a check reads on your live domain — hardening and fixes, not just finding a flag.",
  },
  {
    Icon: Sparkles,
    title: "An AI coach on every case",
    body: "Guidance when you're stuck that asks the questions a senior analyst would, instead of handing you the answer.",
  },
  {
    Icon: Camera,
    title: "A portfolio to show",
    body: "Capture the work into proof of skill an employer can actually watch you do.",
  },
];

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <section className="ab-hero">
        <span className="sp-tag">About</span>
        <h1>We&apos;re here to help you break into cybersecurity.</h1>
        <p className="ab-hero__lead">
          Breaking in is harder than it should be — certs that don&apos;t match the job, and no real way to prove you
          can do the work. PurveX fixes that by putting you in a real environment, doing the actual work of a SOC
          analyst. Helping you get hired is genuinely the goal.
        </p>
      </section>

      <section className="ab-split">
        <div className="ab-split__media">
          <Image className="ab-split__photo" src="/Justin.jpg" alt="Justin Duru, founder of PurveX" width={520} height={640} />
          <div className="ab-split__cap">
            <strong>Justin Duru</strong>
            <span>Founder — SOC analyst, instructor, consultant</span>
            <div className="ab-split__links">
              <Link href="/about/founder">His story <ArrowRight size={13} /></Link>
              <a href="https://www.linkedin.com/in/justin-duru-97159a250/" target="_blank" rel="noreferrer">
                <Linkedin size={13} /> LinkedIn
              </a>
            </div>
          </div>
        </div>

        <ul className="ab-pillars">
          {PILLARS.map((p) => (
            <li key={p.title}>
              <span className="ab-pillars__ic"><p.Icon size={19} aria-hidden /></span>
              <div>
                <strong>{p.title}</strong>
                <p>{p.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="ab-cta">
        <p>Wherever you&apos;re starting from, we&apos;d love to help you get there. Come see if it&apos;s a fit.</p>
        <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--prim sp-btn--sm">
          Book 30 minutes <ArrowRight size={15} />
        </a>
      </section>

      <style>{AB_CSS}</style>
    </SiteChrome>
  );
}

const AB_CSS = `
.ab-hero { max-width: 720px; margin: 0 auto; padding: clamp(56px, 8vw, 96px) 0 0 }
.ab-hero h1 {
  margin: 18px 0 0; font-family: var(--font-display); font-weight: 700;
  font-size: clamp(1.9rem, 3.6vw, 2.6rem); line-height: 1.16; letter-spacing: -.035em; color: var(--ink); text-wrap: balance;
}
.ab-hero__lead { margin: 18px 0 0; max-width: 56ch; font-size: 1.12rem; line-height: 1.65; color: var(--ink-soft) }

.ab-split {
  display: grid; grid-template-columns: minmax(0, 360px) minmax(0, 1fr); gap: 48px; align-items: start;
  max-width: 1000px; margin: clamp(48px, 7vw, 80px) auto 0;
}
.ab-split__media { position: relative }
.ab-split__photo {
  display: block; width: 100%; height: auto; aspect-ratio: 4 / 5; object-fit: cover; object-position: center 18%;
  border: 1px solid var(--border);
  clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 0 100%);
}
.ab-split__cap { margin-top: 16px }
.ab-split__cap strong { display: block; font-family: var(--font-display); font-size: 1.05rem; font-weight: 700; letter-spacing: -.01em; color: var(--ink) }
.ab-split__cap span { display: block; margin-top: 2px; font-size: .86rem; color: var(--muted) }
.ab-split__links { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-top: 10px }
.ab-split__links a { display: inline-flex; align-items: center; gap: 5px; font-size: .85rem; font-weight: 650; color: var(--accent-deep); text-decoration: none }
.ab-split__links a:hover { text-decoration: underline; text-underline-offset: 3px }

.ab-pillars { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-direction: column; gap: 24px }
.ab-pillars li { display: flex; gap: 16px; align-items: flex-start }
.ab-pillars__ic {
  flex: none; display: grid; place-items: center; width: 42px; height: 42px;
  background: var(--accent-soft); border: 1px solid rgba(106,92,255,.2); color: var(--accent-deep);
  clip-path: polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%);
}
.ab-pillars strong { display: block; font-family: var(--font-display); font-size: 1.08rem; font-weight: 700; letter-spacing: -.015em; color: var(--ink) }
.ab-pillars p { margin: 5px 0 0; max-width: 46ch; font-size: .95rem; line-height: 1.55; color: var(--ink-soft) }

.ab-cta {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
  max-width: 1000px; margin: clamp(48px, 7vw, 80px) auto 72px; padding-top: 32px; border-top: 1px solid var(--border);
}
.ab-cta p { margin: 0; font-size: 1.05rem; font-weight: 600; color: var(--ink) }

@media (max-width: 760px) {
  .ab-split { grid-template-columns: 1fr; gap: 28px }
  .ab-split__media { max-width: 340px }
  .ab-cta { flex-direction: column; align-items: flex-start }
}
`;
