import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteChrome } from "./chrome";

const APPROACH = [
  {
    number: "01",
    title: "Real systems",
    summary: "Build and investigate in hands-on labs",
  },
  {
    number: "02",
    title: "Analyst judgment",
    summary: "Read alerts and evidence before deciding what to do",
  },
  {
    number: "03",
    title: "Proof of skill",
    summary: "Show your skills through completed work",
  },
];

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <div className="about-page">
        <section className="about-hero">
          <p className="sp-tag">About PurveX</p>
          <h1>Cybersecurity starts with doing the work</h1>
          <p className="about-hero__lead">
            Hands-on cybersecurity training on real systems
          </p>
          <div className="about-hero__actions">
            <Link href="/cybersecurity-training#pricing" className="sp-btn sp-btn--prim sp-btn--lg">
              Explore training <ArrowRight size={16} />
            </Link>
          </div>
          <div className="about-hero__visual" role="img" aria-label="Animated illustration showing an alert being investigated and verified">
            <svg viewBox="0 0 280 240" fill="none" aria-hidden="true">
              <rect className="about-visual__panel" x="20" y="20" width="240" height="200" rx="14" />
              <path className="about-visual__line" d="M76 82v76h128V82" />
              <circle className="about-visual__node about-visual__node--one" cx="76" cy="82" r="18" />
              <circle className="about-visual__node about-visual__node--two" cx="140" cy="158" r="18" />
              <circle className="about-visual__node about-visual__node--three" cx="204" cy="82" r="18" />
              <path className="about-visual__mark" d="m70 82 4 4 8-9m50 81 4 4 8-9m50-71 4 4 8-9" />
              <path className="about-visual__detail" d="M59 48h72M59 57h45m71-9h21" />
              <circle className="about-visual__pulse" cx="140" cy="158" r="28" />
            </svg>
          </div>
        </section>

        <section className="about-why" aria-labelledby="about-why-title">
          <div className="about-why__intro">
            <p className="sp-tag">Why we built PurveX</p>
            <h2 id="about-why-title">Cybersecurity needs practice not just theory</h2>
          </div>
          <p>
            Practice the work in a safe environment before you face it on the job. Set up systems and investigate security cases from the first alert to the final fix.
          </p>
        </section>

        <section className="about-approach" aria-labelledby="about-approach-title">
          <div className="about-approach__head">
            <p className="sp-tag">Our approach</p>
            <h2 id="about-approach-title">How we train</h2>
            <p className="about-approach__intro">Start with the fundamentals. Then investigate real cases and document what you changed.</p>
          </div>
          <div className="about-approach__list">
            {APPROACH.map((item) => (
              <article className="about-approach__item" key={item.number}>
                <span className="about-approach__number">{item.number}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="about-vision">
          <p className="sp-tag">Our vision</p>
          <h2>Skills should open doors</h2>
          <p>Practical experience helps teams see what people can do. A verified portfolio gives employers clear examples of your work.</p>
          <Link href="/range" prefetch={false} className="sp-btn sp-btn--lg about-link">
            See how Range works <ArrowRight size={15} />
          </Link>
        </section>
      </div>

      <style>{`
        .about-page { --about-line: var(--border); }
        .about-hero { display: grid; grid-template-columns: minmax(0, 1fr) 280px; align-items: center; column-gap: clamp(36px, 7vw, 88px); max-width: 980px; padding: clamp(64px, 9vw, 104px) 0 clamp(56px, 8vw, 88px); }
        .about-hero > .sp-tag, .about-hero h1, .about-hero__lead, .about-hero__actions { grid-column: 1; }
        .about-hero h1 { max-width: 760px; margin: 18px 0 0; color: var(--ink); font: 700 clamp(2.5rem, 5.5vw, 4.4rem)/1.06 var(--font-display); letter-spacing: -.045em; text-wrap: balance; }
        .about-hero__lead { max-width: 620px; margin: 20px 0 0; color: var(--ink-soft); font-size: 1.12rem; line-height: 1.7; }
        .about-hero__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; margin-top: 28px; }
        .about-hero__visual { grid-column: 2; grid-row: 1 / span 4; width: 100%; }
        .about-hero__visual svg { display: block; width: 100%; height: auto; overflow: visible; }
        .about-visual__panel { fill: var(--surface); stroke: var(--border); stroke-width: 1.5; }
        .about-visual__line { stroke: var(--border-strong); stroke-width: 2; stroke-dasharray: 5 6; }
        .about-visual__node { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 2; }
        .about-visual__node--one { animation: about-node 3s ease-in-out infinite; }
        .about-visual__node--two { animation: about-node 3s ease-in-out .6s infinite; }
        .about-visual__node--three { animation: about-node 3s ease-in-out 1.2s infinite; }
        .about-visual__mark { stroke: var(--accent-deep); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
        .about-visual__detail { stroke: var(--muted-dim); stroke-width: 2; stroke-linecap: round; }
        .about-visual__pulse { transform-box: fill-box; transform-origin: center; stroke: var(--accent); stroke-width: 1.5; animation: about-pulse 2s ease-out infinite; }
        @keyframes about-node { 50% { fill: var(--accent); } }
        @keyframes about-pulse { 0% { opacity: .45; transform: scale(.65); } 100% { opacity: 0; transform: scale(1.35); } }
        /* The hero's main button is filled, as on the homepage and training page;
           every other button is the site's one button style (.sp .sp-btn in chrome.tsx). */
        .about-hero__actions .sp-btn--prim { background: #5546e0 !important; background-image: var(--grad-accent) !important; color: #fff !important; border: 0 !important; box-shadow: 0 16px 36px -14px rgba(85,70,224,.55) }
        .about-hero__actions .sp-btn--prim:hover { filter: brightness(1.06); box-shadow: 0 22px 44px -14px rgba(85,70,224,.62) }
        .about-link { gap: 8px; }
        .about-link svg { transition: transform .2s var(--ease); }
        .about-link:hover svg { transform: translateX(3px); }
        .about-why { display: grid; grid-template-columns: 1fr 1fr; align-items: start; gap: 32px 72px; padding: 32px 0; border-top: 1px solid var(--about-line); border-bottom: 1px solid var(--about-line); }
        .about-why__intro h2, .about-approach__head h2, .about-vision h2 { margin: 14px 0 0; color: var(--ink); font: 700 clamp(1.65rem, 3.2vw, 2.5rem)/1.15 var(--font-display); letter-spacing: -.035em; text-wrap: balance; }
        .about-why > p, .about-vision > p:not(.sp-tag) { margin: 4px 0 0; color: var(--ink-soft); font-size: 1rem; line-height: 1.75; }
        .about-approach { display: grid; grid-template-columns: .85fr 1.15fr; gap: 32px 72px; padding: clamp(64px, 9vw, 96px) 0; }
        .about-approach__head h2 { max-width: 390px; }
        .about-approach__intro { max-width: 36ch; margin: 12px 0 0; color: var(--ink-soft); font-size: .96rem; line-height: 1.7; }
        .about-approach__list { border-top: 1px solid var(--about-line); }
        .about-approach__item { display: grid; grid-template-columns: 42px 1fr; gap: 14px; padding: 22px 0; border-bottom: 1px solid var(--about-line); }
        .about-approach__number { padding-top: 3px; color: var(--accent-deep); font: 650 .78rem/1.2 var(--font-mono); }
        .about-approach__item h3 { margin: 0; color: var(--ink); font: 650 1.1rem/1.35 var(--font-display); }
        .about-approach__item p { max-width: 54ch; margin: 6px 0 0; color: var(--muted); font-size: .94rem; line-height: 1.65; }
        .about-vision { max-width: 760px; margin: 0 0 40px; padding: 28px 0 10px; border-top: 1px solid var(--about-line); }
        .about-vision h2 { max-width: 650px; }
        .about-vision .about-link { margin-top: 18px; }
        @media (max-width: 700px) {
          .about-hero { grid-template-columns: 1fr; padding-top: 52px; }
          .about-hero > .sp-tag, .about-hero h1, .about-hero__lead, .about-hero__actions, .about-hero__visual { grid-column: 1; }
          .about-hero__visual { grid-row: auto; width: min(100%, 300px); margin: 18px auto 0; }
          .about-why, .about-approach { grid-template-columns: 1fr; gap: 18px; }
          .about-why { padding: 26px 0; }
          .about-approach { padding: 62px 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .about-visual__node--one, .about-visual__node--two, .about-visual__node--three, .about-visual__pulse { animation: none; }
          .about-visual__pulse { display: none; }
        }
      `}</style>
    </SiteChrome>
  );
}
