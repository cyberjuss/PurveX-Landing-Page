import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, Network, ScanSearch, Star } from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";

// The About page, in the homepage's language: light, hard-cut angled cards,
// one purple accent, the real product on screen, and one dark band for proof.
// The copy is the approved About copy; only the layout changed.

const APPROACH = [
  {
    number: "01",
    Icon: Network,
    title: "Real systems",
    summary: "Build your own domain, with fifteen staff, five departments and real tickets to work",
  },
  {
    number: "02",
    Icon: ScanSearch,
    title: "Analyst judgment",
    summary: "Read the Security log and the evidence before you change anything",
  },
  {
    number: "03",
    Icon: BadgeCheck,
    title: "Proof of skill",
    summary: "Every fix your lab confirms becomes portfolio proof an employer can check",
  },
];

// Facts already stated elsewhere on the site, nothing new.
const FACTS = [
  { big: "50+", small: "analysts trained" },
  { big: "15", small: "staff in every lab domain" },
  { big: "Live", small: "every fix checked on your own domain" },
];

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <div className="ab">
        {/* ── Hero: the line, then the real portal on screen ── */}
        <section className="ab-hero">
          <div className="ab-hero__copy">
            <p className="sp-tag">About PurveX</p>
            <h1>
              Cybersecurity starts with <em>doing the work</em>
            </h1>
            <p className="ab-hero__lead">Hands-on cybersecurity training on a live Active Directory domain you build and defend</p>
            <div className="ab-hero__actions">
              <Link href="/cybersecurity-training#pricing" className="sp-btn sp-btn--prim sp-btn--lg">
                Explore training <ArrowRight size={16} />
              </Link>
              <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--ghost sp-btn--lg">
                Book a call
              </a>
            </div>
          </div>
          <figure className="ab-shot" aria-label="The Range portal">
            <div className="ab-shot__bar" aria-hidden>
              <i />
              <i />
              <i />
              <span>purvex.io/range</span>
            </div>
            <Image src="/portal-poster.jpg" alt="The Range portal: today's ticket at The Desk, a daily review and the Fundamentals phase" width={1280} height={592} priority sizes="(max-width: 900px) 100vw, 560px" />
          </figure>
        </section>

        {/* ── Facts strip ── */}
        <ul className="ab-facts" aria-label="PurveX in numbers">
          {FACTS.map((f) => (
            <li key={f.small}>
              <b>{f.big}</b>
              <span>{f.small}</span>
            </li>
          ))}
        </ul>

        {/* ── Why: the statement on the left, the reason on the right ── */}
        <section className="ab-why" aria-labelledby="ab-why-title">
          <div>
            <p className="sp-tag">Why we built PurveX</p>
            <h2 id="ab-why-title">Cybersecurity needs practice not just theory</h2>
          </div>
          <p className="ab-why__body">
            Entry-level security jobs ask for experience, and most courses hand out a certificate without giving you any. PurveX closes that gap: you build a company network, work the problems a Tier 1 analyst gets from the first alert to the final fix, and leave with work an employer can check.
          </p>
        </section>

        {/* ── How we train: three hard-cut cards ── */}
        <section className="ab-how" aria-labelledby="ab-how-title">
          <div className="ab-head">
            <p className="sp-tag">Our approach</p>
            <h2 id="ab-how-title">How we train</h2>
            <p>Start with the fundamentals. Then investigate real cases and document what you changed.</p>
          </div>
          <ol className="ab-cards">
            {APPROACH.map(({ number, Icon, title, summary }) => (
              <li key={number} className="ab-card">
                <div className="ab-card__top">
                  <span className="ab-card__icon" aria-hidden>
                    <Icon size={20} />
                  </span>
                  <span className="ab-card__n">{number}</span>
                </div>
                <h3>{title}</h3>
                <p>{summary}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Proof: the one dark band ── */}
        <section className="ab-proof" aria-labelledby="ab-proof-title">
          <div className="ab-proof__head">
            <p className="ab-proof__kicker">Who we have trained</p>
            <h2 id="ab-proof-title">50+ analysts trained</h2>
            <p>Through cohorts with schools and workforce programs, and on their own in Range.</p>
            <div className="ab-partners">
              <span>Cohorts with</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/ellington-logo.png" alt="Ellington Cyber Academy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/govtech-logo.png" alt="GovTech Academy" />
            </div>
          </div>
          <figure className="ab-quote">
            <span className="ab-quote__stars" aria-label="5 out of 5 stars">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={16} fill="currentColor" strokeWidth={0} aria-hidden />
              ))}
            </span>
            <blockquote>
              &ldquo;Hands down one of the best services. Our students now work in tech, running their own SOC projects thanks to real hands-on experience.&rdquo;
            </blockquote>
            <figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/kenneth.jpg" alt="" />
              <span>
                <strong>Kenneth Ellington</strong>
                Coach and instructor, Ellington Cyber Academy
              </span>
            </figcaption>
          </figure>
        </section>

        {/* ── Vision: the line, and what a verified portfolio looks like ── */}
        <section className="ab-vision" aria-labelledby="ab-vision-title">
          <div>
            <p className="sp-tag">Our vision</p>
            <h2 id="ab-vision-title">Skills should open doors</h2>
            <p>Practical experience helps teams see what people can do. A verified portfolio gives employers clear examples of your work.</p>
          </div>
          <figure className="ab-shot ab-shot--portfolio" aria-label="A published PurveX portfolio">
            <div className="ab-shot__bar" aria-hidden>
              <i />
              <i />
              <i />
              <span>purvex.io/p/portfolio</span>
            </div>
            <Image src="/marketing/portfolio-example.png" alt="A published PurveX portfolio with hands-on work verified in the student's lab" width={1912} height={1412} sizes="(max-width: 900px) 100vw, 520px" />
          </figure>
        </section>

        {/* ── Close ── */}
        <section className="ab-close" aria-labelledby="ab-close-title">
          <h2 id="ab-close-title">Start with the work</h2>
          <p>Free to start, with no card needed. Schools and teams can plan a cohort in one short call.</p>
          <div className="ab-close__actions">
            <Link href="/range" prefetch={false} className="sp-btn sp-btn--lg">
              Start free <ArrowRight size={16} />
            </Link>
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--ghost sp-btn--lg">
              Book a call
            </a>
          </div>
        </section>
      </div>

      <style>{AB_CSS}</style>
    </SiteChrome>
  );
}

const CUT = (n: number) => `clip-path: polygon(0 0, calc(100% - ${n}px) 0, 100% ${n}px, 100% 100%, 0 100%);`;

const AB_CSS = `
.ab { --ab-line: var(--border); padding-bottom: 24px; }
.ab h1, .ab h2, .ab h3 { color: var(--ink); font-family: var(--font-display); text-wrap: balance; }
.ab-head p:not(.sp-tag), .ab-why__body, .ab-vision p:not(.sp-tag), .ab-close > p { color: var(--ink-soft); line-height: 1.7; }

/* Hero */
.ab-hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); align-items: center; gap: clamp(32px, 5vw, 64px); padding: clamp(56px, 8vw, 96px) 0 clamp(36px, 5vw, 56px); }
.ab-hero h1 { margin: 18px 0 0; font-size: clamp(2.4rem, 5vw, 4rem); font-weight: 700; line-height: 1.05; letter-spacing: -.045em; }
.ab-hero h1 em { font-style: normal; background: var(--grad-accent); -webkit-background-clip: text; background-clip: text; color: transparent; }
.ab-hero__lead { max-width: 520px; margin: 20px 0 0; color: var(--ink-soft); font-size: 1.12rem; line-height: 1.65; }
.ab-hero__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }
/* The hero's main button is filled, as on the other pages; every other button is the shared style. */
.ab-hero__actions .sp-btn--prim { background: #5546e0 !important; background-image: var(--grad-accent) !important; color: #fff !important; border: 0 !important; box-shadow: 0 16px 36px -14px rgba(85,70,224,.55) }
.ab-hero__actions .sp-btn--prim:hover { filter: brightness(1.06); box-shadow: 0 22px 44px -14px rgba(85,70,224,.62) }

/* A screenshot in a plain browser frame, cut like the cards */
.ab-shot { position: relative; margin: 0; background: #fff; border: 1px solid var(--border-strong); box-shadow: 0 40px 80px -46px rgba(42,34,128,.55); ${CUT(18)} }
.ab-shot__bar { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-bottom: 1px solid var(--ab-line); background: #f7f7fb; }
.ab-shot__bar i { width: 9px; height: 9px; border-radius: 50%; background: #d9dbe6; }
.ab-shot__bar span { margin-left: 10px; font-family: var(--font-mono); font-size: .7rem; color: var(--muted); }
.ab-shot img { display: block; width: 100%; height: auto; }

/* Facts */
.ab-facts { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid var(--ab-line); border-bottom: 1px solid var(--ab-line); }
.ab-facts li { display: grid; gap: 4px; padding: 24px clamp(16px, 3vw, 32px); }
.ab-facts li + li { border-left: 1px solid var(--ab-line); }
.ab-facts b { font-family: var(--font-display); font-size: clamp(1.8rem, 3.4vw, 2.5rem); font-weight: 700; letter-spacing: -.04em; line-height: 1; background: var(--grad-accent); -webkit-background-clip: text; background-clip: text; color: transparent; }
.ab-facts span { font-size: .92rem; color: var(--muted); }

/* Why */
.ab-why { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); gap: 28px clamp(32px, 6vw, 80px); align-items: start; padding: clamp(64px, 9vw, 104px) 0 0; }
.ab-why h2, .ab-head h2, .ab-vision h2, .ab-close h2 { margin: 14px 0 0; font-size: clamp(1.75rem, 3.4vw, 2.6rem); font-weight: 700; line-height: 1.12; letter-spacing: -.035em; }
.ab-why__body { margin: 38px 0 0; font-size: 1.06rem; }

/* How we train */
.ab-how { padding: clamp(64px, 9vw, 104px) 0 0; }
.ab-head { max-width: 640px; }
.ab-head p:not(.sp-tag) { margin: 12px 0 0; font-size: 1rem; }
.ab-cards { list-style: none; margin: 32px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.ab-card { position: relative; display: flex; flex-direction: column; min-height: 220px; padding: 26px 24px 24px; background: #fff; border: 1px solid var(--border-strong); ${CUT(18)} transition: border-color .25s var(--ease), transform .25s var(--ease); }
.ab-card:hover { border-color: rgba(106,92,255,.45); transform: translateY(-2px); }
.ab-card__top { display: flex; align-items: center; justify-content: space-between; }
.ab-card__icon { display: grid; place-items: center; width: 44px; height: 44px; color: #fff; background: var(--grad-accent); box-shadow: 0 12px 24px -14px rgba(85,70,224,.8); }
.ab-card__n { font-family: var(--font-mono); font-size: .78rem; font-weight: 700; color: var(--accent-deep); }
.ab-card h3 { margin: 22px 0 0; font-size: 1.2rem; font-weight: 650; letter-spacing: -.02em; }
.ab-card p { margin: 8px 0 0; font-size: .95rem; line-height: 1.6; color: var(--muted); }

/* Proof: the one dark band */
.ab-proof { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 32px clamp(32px, 5vw, 64px); align-items: center; margin: clamp(64px, 9vw, 104px) 0 0; padding: clamp(32px, 5vw, 56px); color: #e9e7ff; background: radial-gradient(120% 140% at 0% 0%, #3a2fa8 0%, #1d1758 45%, #0f0c2e 100%); ${CUT(26)} }
.ab-proof h2 { margin: 12px 0 0; color: #fff; font-family: var(--font-display); font-size: clamp(1.9rem, 3.8vw, 2.8rem); font-weight: 700; letter-spacing: -.04em; line-height: 1.05; }
.ab-proof__head > p:not(.ab-proof__kicker) { margin: 12px 0 0; max-width: 36ch; color: #c9c4f5; line-height: 1.65; }
.ab-proof__kicker { margin: 0; font-family: var(--font-mono); font-size: .72rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: #b3a9ff; }
.ab-partners { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 26px; margin-top: 28px; }
.ab-partners span { font-family: var(--font-mono); font-size: .66rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: #a49ce0; }
.ab-partners img { display: block; height: 40px; width: auto; max-width: 140px; object-fit: contain; padding: 6px 10px; background: #fff; }
.ab-quote { margin: 0; padding: clamp(22px, 3vw, 32px); background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); }
.ab-quote__stars { display: inline-flex; gap: 2px; color: #f5b740; }
.ab-quote blockquote { margin: 12px 0 0; color: #fff; font-family: var(--font-display); font-size: clamp(1.1rem, 1.8vw, 1.35rem); font-weight: 500; line-height: 1.5; letter-spacing: -.01em; }
.ab-quote figcaption { display: flex; align-items: center; gap: 12px; margin-top: 20px; font-size: .88rem; color: #c9c4f5; }
.ab-quote figcaption img { width: 44px; height: 44px; border-radius: 999px; object-fit: cover; border: 2px solid rgba(255,255,255,.3); }
.ab-quote figcaption strong { display: block; color: #fff; font-weight: 650; }

/* Vision */
.ab-vision { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 32px clamp(32px, 6vw, 80px); align-items: center; padding: clamp(64px, 9vw, 104px) 0 0; }
.ab-vision p:not(.sp-tag) { margin: 14px 0 0; max-width: 44ch; font-size: 1.04rem; }

/* Close */
.ab-close { margin: clamp(64px, 9vw, 104px) 0 0; padding: clamp(36px, 5vw, 56px); text-align: center; background: linear-gradient(135deg, #f3f0ff, #fff 65%); border: 1px solid var(--border-strong); ${CUT(22)} }
.ab-close h2 { margin: 0; }
.ab-close > p { max-width: 52ch; margin: 12px auto 0; font-size: 1rem; }
.ab-close__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 26px; }

@media (max-width: 900px) {
  .ab-hero, .ab-why, .ab-proof, .ab-vision { grid-template-columns: minmax(0, 1fr); }
  .ab-why__body { margin-top: 4px; }
  .ab-cards { grid-template-columns: minmax(0, 1fr); }
  .ab-card { min-height: 0; }
}
@media (max-width: 600px) {
  .ab-facts { grid-template-columns: minmax(0, 1fr); }
  .ab-facts li + li { border-left: 0; border-top: 1px solid var(--ab-line); }
}
@media (prefers-reduced-motion: reduce) {
  .ab-card, .ab-card:hover { transition: none; transform: none; }
}
`;
