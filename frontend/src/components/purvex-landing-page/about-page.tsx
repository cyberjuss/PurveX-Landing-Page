"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, GraduationCap, Linkedin, Radar, Search } from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";

/* About. A short summary, not a landing page: what PurveX is, how a student
   goes from a live lab to a portfolio, who's behind it, and one way to reach
   out. The full founder story lives on /about/founder; this page points there. */

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <section className="ab-hero">
        <span className="sp-tag">About</span>
        <h1>Learn cybersecurity on the real thing.</h1>
        <p className="ab-hero__lead">
          PurveX trains the next analysts the way the job actually works — on a live lab, with real cases a
          check grades, and proof employers can verify.
        </p>
        <div className="ab-loop">
          <Link href="/cybersecurity-training" className="ab-loop__step">
            <Radar size={16} aria-hidden /> <span>01</span> Train it
          </Link>
          <ArrowRight size={14} className="ab-loop__arrow" aria-hidden />
          <Link href="/cybersecurity-training" className="ab-loop__step">
            <Search size={16} aria-hidden /> <span>02</span> Prove it
          </Link>
          <ArrowRight size={14} className="ab-loop__arrow" aria-hidden />
          <Link href="/cybersecurity-training" className="ab-loop__step">
            <GraduationCap size={16} aria-hidden /> <span>03</span> Show it
          </Link>
        </div>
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
        <p>Ready to train on the real thing?</p>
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
.ab-hero__lead { margin: 18px 0 0; max-width: 54ch; font-size: 1.12rem; line-height: 1.65; color: var(--ink-soft) }

.ab-loop { display: flex; align-items: center; gap: 12px; margin: 28px 0 0; flex-wrap: wrap }
.ab-loop__step {
  display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; background: #fff;
  border: 1px solid var(--border-strong); font-family: var(--font-display); font-weight: 700; font-size: .94rem;
  color: var(--ink); text-decoration: none; transition: transform .3s var(--ease), border-color .3s var(--ease), color .3s var(--ease);
}
.ab-loop__step svg { color: var(--accent-deep) }
.ab-loop__step span { font-family: var(--font-mono); font-size: .68rem; font-weight: 700; color: var(--accent-deep) }
.ab-loop__step:hover { transform: translateY(-2px); border-color: rgba(106,92,255,.5); color: var(--accent-deep) }
.ab-loop__arrow { color: var(--muted); flex: none }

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
  .ab-loop { gap: 8px }
  .ab-loop__arrow { transform: rotate(90deg) }
  .ab-founder { flex-direction: column }
  .ab-cta { flex-direction: column; align-items: flex-start }
}
`;
