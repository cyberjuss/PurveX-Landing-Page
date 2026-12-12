"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowRight, Check, Crosshair, Fingerprint, Search, ShieldAlert } from "lucide-react";
import { SiteChrome } from "./chrome";

const PRINCIPLES = [
  {
    number: "01",
    label: "Practice",
    title: "Work on the system, not around it.",
    body: "Build the environment. Read its logs. Change real settings. The work should feel like the job because that is how people learn to do the job.",
    Icon: Search,
  },
  {
    number: "02",
    label: "Judgment",
    title: "The answer is only the beginning.",
    body: "AI can draft a query or summarize an alert. Analysts still have to decide whether it is right, what it missed, and what to do next.",
    Icon: Crosshair,
  },
  {
    number: "03",
    label: "Evidence",
    title: "Make the work easy to trust.",
    body: "A credential says you finished. A clear record of the investigation shows how you think, what you changed, and why it worked.",
    Icon: Fingerprint,
  },
];

function CasePanel() {
  return (
    <div className="ab-board" role="img" aria-label="Illustration of an analyst tracing a suspicious sign-in from alert to verified evidence">
      <div className="ab-board__top" aria-hidden="true">
        <span className="ab-board__brand"><i /> RANGE / FIELDWORK</span>
        <span className="ab-board__case">CASE 014 <span>OPEN</span></span>
      </div>
      <div className="ab-board__signal" aria-hidden="true">
        <span className="ab-board__signal-icon"><ShieldAlert size={18} /></span>
        <div><small>AUTHENTICATION · 02:14 UTC</small><strong>Unusual sign-in pattern</strong></div>
        <span className="ab-board__count">07 <small>FAILURES</small></span>
      </div>
      <div className="ab-board__trace" aria-hidden="true">
        <div className="ab-board__step"><span className="ab-board__step-mark"><Check size={13} /></span><div><small>01 / OBSERVE</small><strong>Read the event</strong></div><b>4625</b></div>
        <div className="ab-board__step"><span className="ab-board__step-mark ab-board__step-mark--active"><i /></span><div><small>02 / INVESTIGATE</small><strong>Trace the account</strong></div><b>IN PROGRESS</b></div>
        <div className="ab-board__step ab-board__step--next"><span className="ab-board__step-mark" /><div><small>03 / VERIFY</small><strong>Prove the change</strong></div><b>—</b></div>
      </div>
      <div className="ab-board__foot" aria-hidden="true">
        <span><i /> PRACTICE WITH CONSEQUENCE</span>
        <span>NO MULTIPLE CHOICE <ArrowRight size={12} /></span>
      </div>
      <div className="ab-board__orbit ab-board__orbit--one" aria-hidden="true" />
      <div className="ab-board__orbit ab-board__orbit--two" aria-hidden="true" />
    </div>
  );
}

export default function AboutPage() {
  return (
    <SiteChrome active="about">
      <div className="ab-page">
        <section className="ab-hero">
          <div className="ab-hero__copy">
            <span className="ab-kicker"><i /> ABOUT PURVEX <span>·</span> BUILT FOR THE WORK</span>
            <h1>Cybersecurity is learned in the moments you have to <em>decide.</em></h1>
            <p className="ab-hero__lead">
              PurveX turns learning into practice on real systems, then turns that practice into evidence people can trust.
            </p>
            <div className="ab-hero__actions">
              <Link href="/cybersecurity-training#pricing" className="ab-button ab-button--primary">Explore training <ArrowRight size={16} /></Link>
              <Link href="/about/founder" className="ab-button ab-button--text">Meet the founder <ArrowDownRight size={16} /></Link>
            </div>
          </div>
          <div className="ab-hero__visual" data-r>
            <span className="ab-visual-label">A DIFFERENT KIND OF PRACTICE</span>
            <CasePanel />
            <div className="ab-visual-note"><span>LEARN IT</span><i /><span>DO IT</span><i /><span>SHOW IT</span></div>
          </div>
          <div className="ab-hero__index" aria-hidden="true"><span>PVX</span><span>01—03</span></div>
        </section>

        <section className="ab-statement" data-r>
          <p className="ab-section-label">THE GAP WE CARE ABOUT</p>
          <div className="ab-statement__body">
            <h2>People can pass the course and still not know what to do when the alert is real.</h2>
            <p>Training often stops at recognition: learn the vocabulary, follow the demo, pass the exam. But the work asks for something harder—make sense of incomplete signals and act with care.</p>
          </div>
          <div className="ab-statement__mark" aria-hidden="true">01<span> / 03</span></div>
        </section>

        <section className="ab-principles" aria-labelledby="ab-principles-title">
          <div className="ab-principles__head" data-r>
            <p className="ab-section-label">OUR POINT OF VIEW</p>
            <h2 id="ab-principles-title">A better way to become ready.</h2>
            <p>Less theater. More time doing the things the role actually asks of you.</p>
          </div>
          <div className="ab-principles__grid">
            {PRINCIPLES.map(({ number, label, title, body, Icon }) => (
              <article className="ab-principle" key={number} data-r>
                <div className="ab-principle__top"><span>{number}</span><Icon size={19} strokeWidth={1.7} aria-hidden="true" /></div>
                <p className="ab-principle__label">{label}</p>
                <h3>{title}</h3>
                <p className="ab-principle__body">{body}</p>
                <span className="ab-principle__line" aria-hidden="true" />
              </article>
            ))}
          </div>
        </section>

        <section className="ab-vision" data-r>
          <div className="ab-vision__left">
            <p className="ab-section-label">THE FUTURE WE WANT</p>
            <h2>Opportunity should follow what you can do—not who let you in.</h2>
          </div>
          <div className="ab-vision__right">
            <p>We want more people to enter cybersecurity with the confidence that comes from doing the work, and more teams to recognize skill beyond a list of credentials.</p>
            <Link href="/range" className="ab-vision__link">See how Range works <ArrowRight size={16} /></Link>
          </div>
          <span className="ab-vision__coordinates" aria-hidden="true">PURVEX / FIELD NOTE 001</span>
        </section>
      </div>

      <style>{AB_CSS}</style>
    </SiteChrome>
  );
}

const AB_CSS = `
.ab-page { --ab-ink: #10192e; --ab-muted: #69748c; --ab-purple: #6457ef; --ab-lime: #c4f06b; --ab-line: #e3e7f0; }
.ab-hero { position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, 1.06fr) minmax(390px, .94fr); align-items: center; gap: clamp(28px, 5vw, 72px); min-height: 620px; padding: clamp(74px, 9vw, 120px) 0 86px; }
.ab-hero::before { content: ""; position: absolute; z-index: 0; inset: 0 -40px 0 32%; background: radial-gradient(ellipse at 72% 44%, rgba(100,87,239,.11), transparent 50%), linear-gradient(130deg, transparent 30%, rgba(245,247,252,.9)); pointer-events: none; }
.ab-hero__copy { position: relative; z-index: 2; max-width: 640px; }
.ab-kicker, .ab-section-label { display: flex; align-items: center; gap: 9px; margin: 0; color: var(--ab-purple); font: 700 .68rem/1.2 var(--font-mono); letter-spacing: .12em; text-transform: uppercase; }
.ab-kicker > i { width: 8px; height: 8px; border-radius: 50%; background: var(--ab-purple); box-shadow: 0 0 0 4px rgba(100,87,239,.12); }
.ab-kicker > span { color: #a6adc0; }
.ab-hero h1 { max-width: 680px; margin: 25px 0 0; color: var(--ab-ink); font: 700 clamp(3.3rem, 6.7vw, 6.2rem)/.98 var(--font-display); letter-spacing: -.075em; text-wrap: balance; }
.ab-hero h1 em { color: var(--ab-purple); font-style: normal; }
.ab-hero__lead { max-width: 500px; margin: 26px 0 0; color: #526078; font-size: clamp(1.05rem, 1.5vw, 1.22rem); line-height: 1.65; text-wrap: pretty; }
.ab-hero__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 22px; margin-top: 32px; }
.ab-button { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; font-size: .9rem; font-weight: 650; text-decoration: none; transition: transform .2s ease, color .2s ease, box-shadow .2s ease; }
.ab-button--primary { padding: 0 19px; color: #fff; background: var(--ab-ink); box-shadow: 0 9px 20px -12px rgba(16,25,46,.7); }
.ab-button--primary:hover { transform: translateY(-2px); box-shadow: 0 13px 24px -12px rgba(16,25,46,.6); }
.ab-button--text { color: #515d75; }
.ab-button--text:hover { color: var(--ab-purple); transform: translateX(2px); }
.ab-hero__visual { position: relative; padding: 28px 0 20px; }
.ab-visual-label { display: block; margin: 0 0 14px 11px; color: #8a93a9; font: 700 .62rem/1 var(--font-mono); letter-spacing: .12em; }
.ab-board { position: relative; z-index: 1; overflow: hidden; padding: 19px 20px 15px; color: #edf0ff; background: #11182b; border: 1px solid rgba(28,39,65,.9); box-shadow: 0 28px 65px -32px rgba(22,31,57,.55); }
.ab-board::before { content: ""; position: absolute; inset: 0; opacity: .26; background: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px) 0 0 / 100% 26px; pointer-events: none; }
.ab-board__top, .ab-board__case, .ab-board__brand, .ab-board__foot { position: relative; display: flex; align-items: center; justify-content: space-between; }
.ab-board__top { padding-bottom: 17px; border-bottom: 1px solid rgba(197,207,235,.13); }
.ab-board__brand, .ab-board__case { gap: 8px; color: #8e9ab8; font: 700 .59rem/1 var(--font-mono); letter-spacing: .08em; }
.ab-board__brand i, .ab-board__foot span:first-child i { width: 6px; height: 6px; border-radius: 50%; background: var(--ab-lime); box-shadow: 0 0 12px rgba(196,240,107,.7); }
.ab-board__case span { padding: 5px 7px; color: var(--ab-lime); border: 1px solid rgba(196,240,107,.3); font-size: .53rem; }
.ab-board__signal { position: relative; display: flex; align-items: center; gap: 12px; margin: 19px 0 14px; padding: 12px; background: rgba(255,255,255,.045); border: 1px solid rgba(197,207,235,.12); }
.ab-board__signal-icon { display: grid; place-items: center; width: 34px; height: 34px; color: #ffbd75; background: rgba(255,189,117,.12); }
.ab-board__signal > div { display: grid; gap: 5px; min-width: 0; }
.ab-board__signal small, .ab-board__step small { color: #828eaa; font: 600 .53rem/1.1 var(--font-mono); letter-spacing: .08em; }
.ab-board__signal strong { overflow: hidden; color: #f3f5ff; font-size: .8rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.ab-board__count { display: grid; gap: 4px; margin-left: auto; color: #ffbd75; font: 700 1.2rem/1 var(--font-mono); text-align: right; }
.ab-board__count small { font-size: .48rem; letter-spacing: .08em; }
.ab-board__trace { position: relative; display: grid; }
.ab-board__step { position: relative; display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: 55px; }
.ab-board__step:not(:last-child)::after { content: ""; position: absolute; top: 38px; left: 11px; height: 25px; border-left: 1px dashed rgba(155,168,203,.28); }
.ab-board__step-mark { position: relative; z-index: 1; display: grid; place-items: center; width: 22px; height: 22px; color: var(--ab-lime); background: #1c2931; border: 1px solid rgba(196,240,107,.37); }
.ab-board__step-mark--active { border-color: rgba(158,146,255,.7); background: rgba(100,87,239,.19); }
.ab-board__step-mark--active i { width: 6px; height: 6px; border-radius: 50%; background: #a79eff; box-shadow: 0 0 0 4px rgba(167,158,255,.12); animation: ab-pulse 1.7s ease-in-out infinite; }
.ab-board__step > div { display: grid; gap: 4px; }
.ab-board__step strong { color: #dfe4f4; font-size: .72rem; font-weight: 550; }
.ab-board__step > b { color: #95a0b9; font: 600 .52rem/1 var(--font-mono); letter-spacing: .04em; }
.ab-board__step:first-child > b { color: var(--ab-lime); }
.ab-board__step--next { opacity: .53; }
.ab-board__foot { margin-top: 10px; padding-top: 13px; border-top: 1px solid rgba(197,207,235,.13); color: #8792ad; font: 600 .49rem/1 var(--font-mono); letter-spacing: .06em; }
.ab-board__foot span { display: inline-flex; align-items: center; gap: 7px; }
.ab-board__foot span:last-child { gap: 5px; }
.ab-board__orbit { position: absolute; z-index: 0; border: 1px solid rgba(100,87,239,.2); border-radius: 50%; pointer-events: none; }
.ab-board__orbit--one { width: 420px; height: 420px; top: -118px; right: -146px; }
.ab-board__orbit--two { width: 530px; height: 530px; top: -170px; right: -200px; border-color: rgba(100,87,239,.11); }
.ab-visual-note { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin: 15px 12px 0 0; color: #778198; font: 700 .56rem/1 var(--font-mono); letter-spacing: .09em; }
.ab-visual-note i { width: 18px; border-top: 1px solid #c6cbd7; }
.ab-hero__index { position: absolute; right: 0; bottom: 24px; display: flex; gap: 18px; color: #a0a8b9; font: 600 .55rem/1 var(--font-mono); letter-spacing: .08em; }
.ab-hero__index span:first-child { color: var(--ab-purple); }

.ab-statement { position: relative; display: grid; grid-template-columns: .65fr 1.65fr auto; align-items: start; gap: 34px; padding: 36px 0 42px; border-top: 1px solid var(--ab-line); border-bottom: 1px solid var(--ab-line); }
.ab-statement .ab-section-label { padding-top: 7px; }
.ab-statement__body { display: grid; grid-template-columns: 1.05fr .95fr; gap: clamp(20px, 4vw, 58px); align-items: start; }
.ab-statement h2 { margin: 0; color: var(--ab-ink); font: 650 clamp(1.35rem, 2.5vw, 2.05rem)/1.19 var(--font-display); letter-spacing: -.04em; text-wrap: balance; }
.ab-statement__body > p { margin: 3px 0 0; color: #667189; font-size: .95rem; line-height: 1.7; }
.ab-statement__mark { color: #a4abc0; font: 700 .63rem/1 var(--font-mono); white-space: nowrap; }
.ab-statement__mark span { color: #c4cad6; }

.ab-principles { padding: clamp(76px, 10vw, 120px) 0 clamp(84px, 11vw, 132px); }
.ab-principles__head { display: grid; grid-template-columns: .8fr 1.2fr; align-items: end; column-gap: 30px; }
.ab-principles__head .ab-section-label { grid-column: 1 / -1; margin-bottom: 17px; }
.ab-principles__head h2 { max-width: 540px; margin: 0; color: var(--ab-ink); font: 650 clamp(2.25rem, 4vw, 3.5rem)/1.02 var(--font-display); letter-spacing: -.06em; text-wrap: balance; }
.ab-principles__head > p:last-child { max-width: 350px; margin: 0 0 4px; color: #667189; font-size: .96rem; line-height: 1.65; }
.ab-principles__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 43px; border-top: 1px solid var(--ab-line); border-bottom: 1px solid var(--ab-line); }
.ab-principle { position: relative; min-height: 288px; padding: 24px clamp(18px, 2.5vw, 34px) 30px 0; }
.ab-principle + .ab-principle { padding-left: clamp(18px, 2.5vw, 34px); border-left: 1px solid var(--ab-line); }
.ab-principle__top { display: flex; align-items: center; justify-content: space-between; color: var(--ab-purple); }
.ab-principle__top > span { color: #8e98ad; font: 700 .63rem/1 var(--font-mono); letter-spacing: .08em; }
.ab-principle__label { margin: 28px 0 8px; color: var(--ab-purple); font: 700 .62rem/1 var(--font-mono); letter-spacing: .12em; text-transform: uppercase; }
.ab-principle h3 { max-width: 300px; margin: 0; color: var(--ab-ink); font: 650 clamp(1.22rem, 1.9vw, 1.65rem)/1.15 var(--font-display); letter-spacing: -.035em; text-wrap: balance; }
.ab-principle__body { max-width: 330px; margin: 13px 0 0; color: #69748c; font-size: .9rem; line-height: 1.7; }
.ab-principle__line { position: absolute; right: 0; bottom: -1px; left: 0; height: 2px; transform: scaleX(0); transform-origin: left; background: var(--ab-purple); transition: transform .55s cubic-bezier(.2,.8,.2,1); }
.ab-principle.in .ab-principle__line { transform: scaleX(1); }
.ab-principle:nth-child(2) .ab-principle__line { transition-delay: .12s; }
.ab-principle:nth-child(3) .ab-principle__line { transition-delay: .24s; }

.ab-vision { position: relative; display: grid; grid-template-columns: 1.1fr .9fr; gap: 40px 90px; align-items: end; overflow: hidden; margin: 0 0 50px; padding: clamp(34px, 6vw, 70px); color: #f7f8ff; background: #11182b; }
.ab-vision::after { content: ""; position: absolute; top: -250px; right: -30px; width: 530px; height: 530px; border: 1px solid rgba(154,145,255,.22); border-radius: 50%; box-shadow: 0 0 0 44px rgba(154,145,255,.035), 0 0 0 100px rgba(154,145,255,.025); pointer-events: none; }
.ab-vision .ab-section-label { position: relative; z-index: 1; color: #b4adff; }
.ab-vision__left h2 { position: relative; z-index: 1; max-width: 620px; margin: 20px 0 0; color: #f6f7ff; font: 650 clamp(2rem, 4.2vw, 3.65rem)/1.03 var(--font-display); letter-spacing: -.06em; text-wrap: balance; }
.ab-vision__right { position: relative; z-index: 1; }
.ab-vision__right > p { max-width: 390px; margin: 0; color: #b2bad0; font-size: .96rem; line-height: 1.75; }
.ab-vision__link { display: inline-flex; align-items: center; gap: 9px; margin-top: 23px; color: #d0cbff; font-size: .88rem; font-weight: 650; text-decoration: none; }
.ab-vision__link svg { transition: transform .2s ease; }
.ab-vision__link:hover svg { transform: translateX(4px); }
.ab-vision__coordinates { position: absolute; right: 22px; bottom: 18px; z-index: 1; color: #78839e; font: 600 .52rem/1 var(--font-mono); letter-spacing: .1em; }

.ab-hero__visual[data-r] { opacity: 0; transform: translateY(14px); transition: opacity .7s ease, transform .7s ease; }
.ab-hero__visual[data-r].in { opacity: 1; transform: none; }
@keyframes ab-pulse { 50% { opacity: .55; transform: scale(.78); } }
@media (prefers-reduced-motion: reduce) { .ab-hero__visual[data-r] { opacity: 1; transform: none; transition: none; } .ab-board__step-mark--active i { animation: none; } .ab-principle__line { transition: none; } }
@media (max-width: 900px) {
  .ab-hero { grid-template-columns: 1fr; gap: 34px; min-height: auto; padding-top: 70px; }
  .ab-hero__copy { max-width: 720px; }
  .ab-hero__visual { width: min(100%, 580px); margin: 0 auto; }
  .ab-hero::before { inset: 0 -24px 0 18%; }
  .ab-statement { grid-template-columns: 1fr auto; gap: 20px; }
  .ab-statement .ab-section-label { grid-column: 1 / -1; }
  .ab-statement__body { grid-column: 1 / -1; }
  .ab-statement__mark { grid-column: 2; grid-row: 1; }
  .ab-vision { gap: 30px 45px; }
}
@media (max-width: 620px) {
  .ab-hero { padding: 52px 0 60px; }
  .ab-hero h1 { font-size: clamp(3rem, 13vw, 4.4rem); }
  .ab-hero__lead { margin-top: 20px; font-size: 1.03rem; }
  .ab-hero__actions { gap: 12px 18px; margin-top: 25px; }
  .ab-board { padding: 15px 13px 12px; }
  .ab-board__signal { gap: 9px; padding: 9px; }
  .ab-board__signal strong { font-size: .72rem; }
  .ab-board__signal small { font-size: .46rem; }
  .ab-board__step { grid-template-columns: 22px minmax(0, 1fr) auto; gap: 8px; }
  .ab-board__step > b { font-size: .44rem; }
  .ab-board__brand, .ab-board__case { font-size: .51rem; }
  .ab-visual-note { margin-right: 2px; font-size: .49rem; }
  .ab-statement { padding: 28px 0 32px; }
  .ab-statement__body { grid-template-columns: 1fr; gap: 12px; }
  .ab-statement__body > p { max-width: 52ch; }
  .ab-principles { padding: 74px 0 84px; }
  .ab-principles__head { grid-template-columns: 1fr; gap: 13px; }
  .ab-principles__head .ab-section-label { margin-bottom: 2px; }
  .ab-principles__head > p:last-child { margin: 0; }
  .ab-principles__grid { grid-template-columns: 1fr; margin-top: 29px; }
  .ab-principle, .ab-principle + .ab-principle { min-height: 0; padding: 22px 0 27px; border-left: 0; }
  .ab-principle + .ab-principle { border-top: 1px solid var(--ab-line); }
  .ab-principle__label { margin-top: 19px; }
  .ab-principle__body { max-width: 48ch; }
  .ab-vision { grid-template-columns: 1fr; gap: 23px; margin-bottom: 16px; padding: 30px 23px 52px; }
  .ab-vision__right > p { font-size: .9rem; }
}
`;
