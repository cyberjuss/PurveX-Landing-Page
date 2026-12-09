"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Linkedin } from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";

/* About. A short summary, not a landing page: what PurveX is, how the three
   offers fit together in one sentence, who's behind it, and one way to
   reach out. The full founder story and the consulting offer live on
   /about/founder; this page just points there. */

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <section className="ab-hero">
        <span className="sp-tag">About</span>
        <h1>No team should need to be enterprise-sized to be secure.</h1>
        <p>PurveX helps security teams prove their defenses work, and trains the people who run them.</p>
        <p>
          One loop: <Link href="/platform">Platform</Link> finds the gaps,{" "}
          <Link href="/about/founder#consulting">Consulting</Link> closes them, and{" "}
          <Link href="/cybersecurity-training">Training</Link> builds the analysts who keep them closed.
        </p>
      </section>

      <section className="ab-founder">
        <Image className="ab-founder__photo" src="/Justin.jpg" alt="Justin Duru" width={96} height={96} />
        <div>
          <strong>Justin Duru, founder</strong>
          <p>
            SOC analyst turned instructor and consultant. Tuned Microsoft Sentinel for a federal
            agency, automated response in Splunk SOAR, and taught SOC fundamentals at Ellington
            Cyber Academy before building PurveX.
          </p>
          <div className="ab-founder__links">
            <Link href="/about/founder">Read the full story <ArrowRight size={14} /></Link>
            <a href="https://www.linkedin.com/in/justin-duru-97159a250/" target="_blank" rel="noreferrer">
              <Linkedin size={14} /> LinkedIn
            </a>
          </div>
        </div>
      </section>

      <section className="ab-cta">
        <p>Want to talk through your team, your SIEM, or your training program?</p>
        <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--prim sp-btn--sm">
          Book 30 minutes <ArrowRight size={15} />
        </a>
      </section>

      <style>{AB_CSS}</style>
    </SiteChrome>
  );
}

const AB_CSS = `
.ab-hero { max-width: 640px; margin: 0 auto; padding: clamp(56px, 8vw, 96px) 0 0 }
.ab-hero h1 {
  margin: 18px 0 0; font-family: var(--font-display); font-weight: 600;
  font-size: clamp(1.9rem, 3.6vw, 2.6rem); line-height: 1.18; letter-spacing: -.03em; color: var(--ink);
}
.ab-hero p { margin: 18px 0 0; font-size: 1.05rem; line-height: 1.65; color: var(--ink-soft) }
.ab-hero p a { color: var(--accent-deep); font-weight: 650; text-decoration: none }
.ab-hero p a:hover { text-decoration: underline; text-underline-offset: 3px }

.ab-founder {
  display: flex; gap: 24px; align-items: flex-start; max-width: 640px; margin: 64px auto 0;
  padding-top: 48px; border-top: 1px solid var(--border);
}
.ab-founder__photo { flex: none; width: 96px; height: 96px; object-fit: cover; object-position: center 18% }
.ab-founder strong { display: block; font-family: var(--font-display); font-size: 1.1rem; font-weight: 650; letter-spacing: -.01em; color: var(--ink) }
.ab-founder p { margin: 10px 0 0; max-width: 48ch; font-size: .96rem; line-height: 1.6; color: var(--ink-soft) }
.ab-founder__links { display: flex; flex-wrap: wrap; gap: 10px 20px; margin-top: 16px }
.ab-founder__links a { display: inline-flex; align-items: center; gap: 6px; font-size: .9rem; font-weight: 650; color: var(--accent-deep); text-decoration: none }
.ab-founder__links a:hover { text-decoration: underline; text-underline-offset: 3px }

.ab-cta {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
  max-width: 640px; margin: 48px auto 72px; padding-top: 32px; border-top: 1px solid var(--border);
}
.ab-cta p { margin: 0; font-size: 1rem; color: var(--ink-soft) }

@media (max-width: 560px) {
  .ab-founder { flex-direction: column }
  .ab-cta { flex-direction: column; align-items: flex-start }
}
`;
