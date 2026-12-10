"use client";

import Image from "next/image";
import { ArrowRight, Linkedin } from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";
import { HoldCard } from "./hold-card";
import { PG_CSS } from "./page-skin";
import { IconAudit, IconTune, IconValidate, IconRule, type BrandIcon } from "./brand-icons";

/* Founder. Editorial and personal: who Justin is, the story behind PurveX, and a
   plain list of what he helps teams with. Warm, not a sales funnel. */

const facts = [
  { label: "Background", value: "SOC analyst to security instructor" },
  { label: "Core tools", value: "Microsoft Sentinel, Splunk SOAR" },
  { label: "Certifications", value: "CySA+, Security+" },
  { label: "Teaching at", value: "Ellington Cyber Academy" },
];

const story = [
  {
    title: "Where I started",
    body: "Before this was a company it was three jobs: tuning Microsoft Sentinel for a federal agency, automating response in Splunk SOAR, and teaching SOC fundamentals at Ellington Cyber Academy. All three taught the same lesson — real growth comes from hands-on repetition, not from watching someone else do the work.",
  },
  {
    title: "What actually matters",
    body: "Hands-on work is not enough once AI can write the query and summarize the alert. What still matters is knowing how to think: how to read what a system is telling you, when to trust it, and when to push back. That judgment is what I teach, instead of a shortcut to a flag.",
  },
  {
    title: "Why PurveX exists",
    body: "I kept running into two gaps. Smaller teams need stronger coverage and don't have the headcount to build it by hand. And new analysts finish their training knowing the terms but not the work, because they never practiced on a real network. PurveX takes on both — AI agents can close the coverage gap when they're paired with someone who understands what's happening underneath, and hands-on training builds the analysts who will be that someone.",
  },
];

const help: { title: string; body: string; Icon: BrandIcon }[] = [
  {
    title: "Detection engineering",
    body: "Rules written for your logs and your environment, mapped to MITRE ATT&CK and tested against real attack behavior before they ship.",
    Icon: IconRule,
  },
  {
    title: "Noise reduction",
    body: "Tune out the false alarms that bury the one real alert, with every change and the reason for it written down.",
    Icon: IconTune,
  },
  {
    title: "Coverage review",
    body: "Map what your SIEM can actually see against MITRE ATT&CK, then rank the gaps by the risk they pose to you.",
    Icon: IconAudit,
  },
  {
    title: "Detection validation",
    body: "Run safe attack simulations to prove which alerts fire and where the rest break, with evidence you can show leadership.",
    Icon: IconValidate,
  },
];

export default function FounderPage() {
  return (
    <SiteChrome active="about">
      <section className="fd-hero">
        <div className="fd-hero__photo">
          <Image src="/Justin.jpg" alt="Justin Duru" width={440} height={520} priority />
        </div>
        <div className="fd-hero__copy">
          <span className="sp-tag">Founder</span>
          <h1>Justin Duru</h1>
          <p className="fd-hero__role">Founder of PurveX</p>
          <p className="fd-hero__sub">
            I came up through the SOC, then spent years teaching it. Now I help small teams make their alerts
            actually fire, and I train the analysts the field needs more of.
          </p>
          <div className="fd-hero__actions">
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--prim sp-btn--lg">
              Book 30 minutes <ArrowRight size={16} />
            </a>
            <a href="https://www.linkedin.com/in/justin-duru-97159a250/" target="_blank" rel="noreferrer" className="sp-btn sp-btn--ghost sp-btn--lg">
              <Linkedin size={16} /> LinkedIn
            </a>
          </div>
        </div>
      </section>

      <ul className="fd-facts">
        {facts.map((f) => (
          <li key={f.label}>
            <span>{f.label}</span>
            <strong>{f.value}</strong>
          </li>
        ))}
      </ul>

      <section className="pg-section" id="story">
        <div className="fd-story" data-r>
          <span className="fd-label">My story</span>
          <div className="fd-story__body">
            <blockquote className="fd-quote">I lead by serving the work, not standing above it.</blockquote>
            {story.map((s) => (
              <div key={s.title} className="fd-story__block">
                <h2>{s.title}</h2>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-section" id="consulting">
        <div className="fd-help__head">
          <span className="fd-label">Consulting</span>
          <h2>What I help teams with</h2>
          <p>If your alerts might miss a real attack, I find the gaps and fix them with you — hands on, in your own environment.</p>
          <p className="fd-help__cred">Run personally by someone who tuned Microsoft Sentinel for a federal agency and automated response in Splunk SOAR — not handed to a junior.</p>
        </div>
        <div className="fd-help" data-r>
          {help.map((h) => (
            <div key={h.title} className="fd-help__card">
              <span className="fd-help__ic"><h.Icon size={22} /></span>
              <strong>{h.title}</strong>
              <p>{h.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="pg-close" data-r>
        <div className="pg-close__copy">
          <h2>Let&apos;s talk</h2>
          <p className="pg-close__sub">Thirty minutes about your detections — where your coverage is thin, and what to fix first.</p>
          <div className="pg-close__row">
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="pg-close__book">
              Book 30 minutes <ArrowRight size={16} />
            </a>
            <a href="https://www.linkedin.com/in/justin-duru-97159a250/" target="_blank" rel="noreferrer" className="pg-close__more">
              Connect on LinkedIn <ArrowRight size={14} />
            </a>
          </div>
        </div>
        <HoldCard source="founder" />
      </section>

      <style>{PG_CSS}</style>
      <style>{FD_CSS}</style>
    </SiteChrome>
  );
}

const FD_CSS = `
/* Tighten this page's rhythm (the shared 150px section gap reads too airy here). */
#story { padding-top: clamp(48px, 6vw, 80px) }
#consulting { padding-top: clamp(48px, 6vw, 80px) }
.fd-facts { margin-top: clamp(36px, 4vw, 52px) }
.fd-label { display: block; font-size: .8rem; font-weight: 700; letter-spacing: .02em; color: var(--accent-deep); margin-bottom: 10px }

/* hero — photo + intro, personal */
.fd-hero { display: grid; grid-template-columns: minmax(0, 360px) minmax(0, 1fr); gap: 40px 56px; align-items: center; padding: clamp(40px, 6vw, 80px) 0 0 }
.fd-hero__photo { position: relative; width: 100%; max-width: 360px }
.fd-hero__photo::before { content: ""; position: absolute; inset: 20px -20px -20px 20px; background: var(--accent-soft); border: 1px solid rgba(106,92,255,.25) }
.fd-hero__photo img {
  position: relative; display: block; width: 100%; height: auto; aspect-ratio: 440 / 520; object-fit: cover; object-position: center 16%;
  box-shadow: 0 40px 80px -42px rgba(42,34,128,.5);
}
.fd-hero h1 { margin: 16px 0 0; font-family: var(--font-display); font-weight: 600; font-size: clamp(2.6rem, 5.4vw, 4rem); line-height: 1; letter-spacing: -.045em; color: var(--ink) }
.fd-hero__role { margin: 12px 0 0; font-size: 1.02rem; font-weight: 650; color: var(--accent-deep) }
.fd-hero__sub { margin: 18px 0 0; max-width: 46ch; font-size: 1.14rem; line-height: 1.6; color: var(--ink-soft) }
.fd-hero__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px }
.fd-hero__actions .sp-btn svg { position: static }

/* facts */
.fd-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); list-style: none; padding: 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border) }
.fd-facts li { padding: 20px 24px 20px 0 }
.fd-facts li + li { padding-left: 24px; border-left: 1px solid var(--border) }
.fd-facts span { display: block; font-size: .8rem; font-weight: 600; color: var(--muted) }
.fd-facts strong { display: block; margin-top: 4px; font-size: 1rem; font-weight: 650; line-height: 1.35; color: var(--ink) }

/* story — editorial: section label in a left rail, content beside it */
.fd-story { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 0 56px; max-width: 940px; align-items: start }
.fd-story .fd-label { margin: 7px 0 0 }
.fd-story__body { max-width: 680px }
.fd-story[data-r] { opacity: 1; transform: none; filter: none }
.fd-quote {
  margin: 0; padding-left: 20px; border-left: 3px solid var(--accent);
  font-family: var(--font-display); font-size: clamp(1.4rem, 2.6vw, 1.9rem); font-weight: 500; line-height: 1.3; letter-spacing: -.02em; color: var(--ink);
}
.fd-story__block { margin-top: clamp(28px, 4vw, 40px) }
.fd-story__block h2 { margin: 0; font-family: var(--font-display); font-size: clamp(1.3rem, 2.2vw, 1.6rem); font-weight: 650; letter-spacing: -.02em; color: var(--ink) }
.fd-story__block p { margin: 12px 0 0; max-width: 66ch; font-size: 1.08rem; line-height: 1.75; color: var(--ink-soft); text-wrap: pretty }

/* what I help with — a plain list of services, no funnel */
.fd-help__head { max-width: 640px; margin-bottom: clamp(28px, 4vw, 40px) }
.fd-help__head h2 { margin: 0; font-family: var(--font-display); font-weight: 700; letter-spacing: -.025em; line-height: 1.12; font-size: clamp(1.7rem, 3vw, 2.3rem); color: var(--ink) }
.fd-help__head p { margin: 12px 0 0; font-size: 1.05rem; line-height: 1.6; color: var(--ink-soft) }
.fd-help__cred { display: flex; gap: 10px; margin-top: 16px; padding: 12px 16px; background: var(--accent-soft); border-left: 3px solid var(--accent); font-size: .95rem; line-height: 1.55; color: var(--ink) }
.fd-help { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px }
.fd-help[data-r] { opacity: 1; transform: none; filter: none }
.fd-help__card { padding: 26px 26px 28px; background: #fff; border: 1px solid var(--border); transition: transform .35s var(--ease), border-color .35s var(--ease), box-shadow .35s var(--ease) }
.fd-help__card:hover { transform: translateY(-3px); border-color: rgba(106,92,255,.4); box-shadow: 0 24px 48px -32px rgba(85,70,224,.4) }
.fd-help__ic { display: grid; place-items: center; width: 46px; height: 46px; background: var(--accent-soft); border: 1px solid rgba(106,92,255,.22); color: var(--accent-deep) }
.fd-help__ic svg { position: static }
.fd-help__card strong { display: block; margin-top: 16px; font-family: var(--font-display); font-size: 1.2rem; font-weight: 650; letter-spacing: -.02em; color: var(--ink) }
.fd-help__card p { margin: 8px 0 0; font-size: .98rem; line-height: 1.6; color: var(--ink-soft) }

@media (max-width: 760px) {
  .fd-story { grid-template-columns: 1fr; gap: 0 }
  .fd-story .fd-label { margin: 0 0 14px }
}
@media (max-width: 900px) {
  .fd-hero { grid-template-columns: minmax(0, 1fr) }
  .fd-hero__photo { max-width: 320px; margin-right: 20px }
  .fd-facts { grid-template-columns: repeat(2, minmax(0, 1fr)) }
  .fd-facts li:nth-child(3) { padding-left: 0; border-left: 0 }
  .fd-facts li:nth-child(n+3) { border-top: 1px solid var(--border) }
  .fd-help { grid-template-columns: minmax(0, 1fr) }
}
@media (max-width: 600px) {
  .fd-facts { grid-template-columns: minmax(0, 1fr) }
  .fd-facts li, .fd-facts li + li { padding: 16px 0; border-left: 0 }
  .fd-facts li + li { border-top: 1px solid var(--border) }
}
`;
