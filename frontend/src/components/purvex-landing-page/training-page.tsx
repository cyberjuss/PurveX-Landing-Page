"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BookOpen, Bot, Check, Cloud, Monitor, Radar, Radio, ShieldCheck, Siren, type LucideIcon,
} from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";
import { DiscordLogo } from "./discord-logo";
import { HoldCard } from "./hold-card";
import { PG_CSS } from "./page-skin";
import { TrainingHero } from "./training-hero";
import { TrainingBenefits } from "./training-benefits";
import {
  IconAI, IconAlert, IconBook, IconBriefcase, IconChecks, IconEvidence, IconRecord, IconSchedule, IconShield, IconTicket,
  type BrandIcon,
} from "./brand-icons";

/* Cybersecurity Training. Same skin as the home page (page-skin.ts).
   Written for buyers and students, not engineers: what they get, what is
   inside, and how the course runs. The course section reads the Academy
   portal's own content, so it cannot drift from what students see. */

export type CourseOutline = {
  label: string;
  title: string;
  summary: string;
  entries: { title: string; summary: string; live: boolean; lessons: string[] }[];
}[];

type Item = { title: string; body: string; Icon: BrandIcon; pro?: boolean; free?: boolean };

// The Range's Discord. The invite is inlined at build time. Until it is set,
// the button sends people to sign up instead, which is where the portal's own
// Discord link lives.
const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

// A real, published student portfolio, so the proof section links to the live
// page an employer sees rather than only showing a screenshot of it.
const PORTFOLIO_EXAMPLE = "/p/justin";

// What the Discord is for, in four lines.
const COMMUNITY_POINTS = [
  "Hints when you're stuck, never answers",
  "Help getting your lab up and running",
  "A ticket of the week to work together",
  "Interview prep and cert study partners",
];

// A small picture of the server, using the channels scripts/discord/setup.ts
// really builds, so what people see here is what they find when they join.
const DISCORD_PREVIEW: { category: string; locked?: boolean; channels: { name: string; active?: boolean }[] }[] = [
  { category: "📌 Start Here", channels: [{ name: "👋・welcome" }, { name: "📜・rules" }] },
  { category: "🎫 The Desk", channels: [{ name: "🎫・ticket-help" }, { name: "🧪・lab-setup" }, { name: "📅・ticket-of-the-week" }] },
  { category: "🏆 Progress", channels: [{ name: "🏆・wins", active: true }, { name: "🙋・introductions" }] },
  { category: "💎 Range Pro", locked: true, channels: [{ name: "💎・pro-lounge" }, { name: "☁️・cloud-lab-help" }] },
];


const FEATURES: Item[] = [
  { Icon: IconBook, title: "Guided course", body: "Short weekly lessons on the basics every job expects · new phases keep coming", free: true },
  { Icon: IconShield, title: "Personal lab", body: "A company network of their own · free on their PC · in the cloud with Pro", free: true },
  { Icon: IconTicket, title: "Real tickets", body: "Help desk work that only passes when the lab shows the fix", free: true },
  { Icon: IconSchedule, title: "The Desk", body: "A fresh case from their own lab every day · speed comes from reps", free: true },
  { Icon: IconChecks, title: "Weekly investigation", body: "One hard alert pulled from their own Security log", free: true },
  { Icon: IconAlert, title: "Live shift", body: "Thirty minutes on call while incidents hit their lab · pressure before the real thing", pro: true },
  { Icon: IconAI, title: "PurveX Coach", body: "An AI coach that knows their lab · scored mock interviews before the real one", pro: true },
  { Icon: IconBriefcase, title: "Resume check and job match", body: "A resume grade with fixes they can apply · open jobs matched to their skills", pro: true },
  { Icon: IconRecord, title: "Proof Profile", body: "A shareable page of the work they proved · a link to send with every application", pro: true },
  { Icon: IconEvidence, title: "Rank and readiness", body: "Six job skills tracked · a rank that only goes up", free: true },
];



const PHASE_ICONS: LucideIcon[] = [ShieldCheck, Radar, Siren];

function Course({ outline }: { outline: CourseOutline }) {
  return (
    <ol className="tp-course" data-r>
      {outline.map((phase, n) => {
        const live = phase.entries.some((e) => e.live);
        return (
          <li key={phase.label} data-live={live ? "1" : "0"}>
            <i>
              {(() => {
                const Icon = PHASE_ICONS[n] ?? BookOpen;
                return <Icon size={24} strokeWidth={1.75} />;
              })()}
              <b>{n + 1}</b>
            </i>
            <span>{live ? phase.label : `${phase.label}, coming soon`}</span>
            <strong>{phase.title}</strong>
            <p className="tp-course__summary">{phase.summary}</p>
          </li>
        );
      })}
    </ol>
  );
}

// The limits each plan runs on, read from the code that enforces them:
// cloud lab hours (lib/academy-hosted.ts, HOSTED_LAB_WEEKLY_HOURS) and the
// daily Coach allowance, which the resume check also spends (lib/academy-coach.ts).
// A dash is "not on this plan". Change a number here when the limit changes.
const METERS: { Icon: LucideIcon; label: string; values: [string, string, string] }[] = [
  { Icon: BookOpen, label: "Lessons and challenges", values: ["All", "All", "All"] },
  { Icon: Monitor, label: "Lab on your own PC", values: ["Unlimited", "Unlimited", "Unlimited"] },
  { Icon: Cloud, label: "Cloud lab hours / week", values: ["—", "20", "20"] },
  { Icon: Bot, label: "AI Coach messages / day", values: ["—", "20", "20"] },
  { Icon: Radio, label: "Live shift", values: ["—", "Weekly", "Weekly"] },
];

/* Three ways in, each written for the person choosing it. Explore is for
   someone still deciding, Pro for someone who wants the job, Custom for
   whoever answers for a cohort. The meters above carry the limits; each list
   only names what that plan adds over the one before it. */
const TIERS: {
  name: string;
  price: string;
  per?: string;
  trial?: string;
  forWho: string;
  listHead: string;
  perks: string[];
  cta: string;
  href: string;
  secondaryCta?: { label: string; href: string };
  featured?: boolean;
}[] = [
  {
    name: "Explore",
    price: "$0",
    per: "/month",
    forWho: "Learn the job at your own pace, free for as long as you want",
    listHead: "Key features",
    perks: [
      "Every lesson, including each new phase",
      "The whole Ticket Queue and every challenge",
      "Your readiness score from day one",
      "The Range Discord community",
      "No card and no trial clock",
    ],
    cta: "Start free",
    href: "/range",
  },
  {
    name: "Pro",
    price: "$79",
    per: "/month",
    trial: "Free for your first 3 days",
    forWho: "The shortest road from learning this to being hired for it",
    listHead: "Everything in Explore, plus",
    perks: [
      "Your own Microsoft Sentinel workspace, fed by your lab's real logs",
      "A cloud lab in a browser tab, with a Windows domain built for you",
      "An AI Coach that reads your lab and never hands you the answer",
      "Resume check and job match",
      "Scored mock interviews",
      "A Proof Profile any employer can verify",
      "Private Pro channels in the Discord",
      "Cancel in one click",
    ],
    cta: "Get Pro",
    // ?checkout=1 means "buy", not "read the offer": after signing up they
    // go straight to Stripe rather than landing on a second pricing screen.
    // trial=0 on the secondary link carries the same intent through signup,
    // to the other Payment Link -- see /range/upgrade for both.
    href: "/range/upgrade?checkout=1",
    secondaryCta: { label: "Skip the trial, pay now", href: "/range/upgrade?checkout=1&trial=0" },
    featured: true,
  },
  {
    name: "Custom",
    price: "Talk to us",
    forWho: "For schools and workforce programs that answer for outcomes",
    listHead: "Everything in Pro on every seat, plus",
    perks: [
      "See where every student is and who is stuck",
      "Your own classes with their own join links",
      "Labs provisioned and run for you",
      "Instructor onboarding and training",
      "Invoicing your finance team can sign",
    ],
    cta: "Book a call",
    href: BOOKING_URL,
  },
];

export default function TrainingPage({ outline }: { outline: CourseOutline }) {
  // Annual preselected: it's the better deal, so lead with it.
  const [annual, setAnnual] = useState(true);
  return (
    <SiteChrome active="training">
      <TrainingHero />

      <section className="pg-section" id="benefits">
        <div className="pg-head">
          <h2>What students can do on day one of the job</h2>
          <p>Not what they watched, but what they did and what their lab confirmed.</p>
        </div>
        <TrainingBenefits />
      </section>

      <section className="pg-section tp-proof" id="proof">
        <div className="pg-head">
          <h2>A resume claims skills · this proves them</h2>
          <p>Pro and class students get a portfolio their own lab confirmed, with a credential ID an employer can look up on every item.</p>
        </div>
        <div className="tp-proof__grid" data-r>
          <Link
            href={PORTFOLIO_EXAMPLE}
            target="_blank"
            rel="noreferrer"
            className="tp-proof__link"
            aria-label="Open a real, published PurveX portfolio in a new tab"
          >
            <figure className="tp-proof__shot">
              <Image
                src="/marketing/portfolio-example.png"
                alt="A published PurveX portfolio: a SOC Analyst (Tier 1) candidate with hands-on work verified in their lab"
                width={1912}
                height={1412}
                sizes="(max-width: 860px) 100vw, 820px"
              />
            </figure>
            <span className="tp-proof__view">See the full portfolio <ArrowRight size={14} /></span>
          </Link>
        </div>
      </section>

      <section className="pg-section tp-features" id="features">
        <div className="tp-features__head">
          <h2>Everything inside Range</h2>
          <p>One sign-in opens the whole course, with nothing to piece together yourself.</p>
          <Link href="/range" prefetch={false} className="tp-link">
            Open the portal <ArrowRight size={14} />
          </Link>
        </div>
        <ul className="tp-feature-list" data-r>
          {FEATURES.map(({ Icon, title, body, pro, free }) => (
            <li key={title}>
              <i><Icon size={20} /></i>
              <div>
                <strong>{title}{free && <em className="tp-free">Free</em>}{pro && <em className="tp-pro">Pro</em>}</strong>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="pg-section tp-dc" id="community">
        <div className="tp-dc__copy">
          <span className="tp-discord-badge" aria-hidden="true">
            <DiscordLogo size={26} />
          </span>
          <h2>Nobody gets stuck alone</h2>
          <p>Other students are working the same tickets right now, ready to help you find a hint, fix your lab or share the win.</p>
          <ul className="tp-dc__points">
            {COMMUNITY_POINTS.map((point) => (
              <li key={point}>
                <Check size={16} aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
          {DISCORD_URL ? (
            <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--lg tp-dc__cta">
              <DiscordLogo size={20} /> Join the Range Discord
            </a>
          ) : (
            <Link href="/range" prefetch={false} className="sp-btn sp-btn--lg tp-dc__cta">
              <DiscordLogo size={20} /> Start free to join
            </Link>
          )}
        </div>

        {/* A picture of the server, not a live embed: no third-party script,
            and it shows the layout people will find when they join. */}
        <div className="tp-dc__window" aria-hidden="true">
          <div className="tp-dc__rail">
            <span className="tp-dc__server">
              <DiscordLogo size={22} />
            </span>
          </div>
          <div className="tp-dc__channels">
            <p className="tp-dc__name">PurveX Range</p>
            {DISCORD_PREVIEW.map((group) => (
              <div key={group.category} className="tp-dc__group">
                <p className="tp-dc__cat">
                  {group.category}
                  {group.locked && <span className="tp-dc__lock">Pro</span>}
                </p>
                {group.channels.map((c) => (
                  <p key={c.name} className={`tp-dc__chan${c.active ? " is-active" : ""}${group.locked ? " is-locked" : ""}`}>
                    <b>#</b>
                    {c.name}
                  </p>
                ))}
              </div>
            ))}
          </div>
          <div className="tp-dc__chat">
            <p className="tp-dc__topic">
              <b>#</b> 🏆・wins
            </p>
            <div className="tp-dc__msg">
              <span className="tp-dc__avatar">
                <DiscordLogo size={16} />
              </span>
              <div>
                <p className="tp-dc__who">
                  PurveX Range <em>APP</em> <time>Today at 4:12 PM</time>
                </p>
                <p>🎉 <strong>Jordan</strong> just finished <strong>Operation Day One</strong> in Range.</p>
              </div>
            </div>
            <div className="tp-dc__box">Message #🏆・wins</div>
          </div>
        </div>
      </section>

      <section className="pg-section" id="course">
        <div className="pg-head">
          <h2>Start on the foundation, grow into SOC work</h2>
          <p>Phase 1 covers the directory, networking and log-reading every analyst needs, and later phases add detection and incident response.</p>
        </div>
        <Course outline={outline} />
      </section>

      <section className="pg-section tp-pricing" id="pricing">
        <div className="tp-pricing__inner">
        <div className="pg-head">
          <h2>Start free · go Pro when you want the job</h2>
        </div>
        <div className="tp-bill" role="group" aria-label="Billing period">
          <button type="button" className={`tp-bill__opt${!annual ? " is-on" : ""}`} aria-pressed={!annual} onClick={() => setAnnual(false)}>
            Monthly
          </button>
          <button type="button" className={`tp-bill__opt${annual ? " is-on" : ""}`} aria-pressed={annual} onClick={() => setAnnual(true)}>
            Annual <span className="tp-bill__save">2 months free</span>
          </button>
        </div>
        <ul className="tp-tiers" data-r>
          {TIERS.map((t, n) => {
            const isPro = t.name === "Pro";
            const proAnnual = isPro && annual;
            const price = proAnnual ? "$66" : t.price;
            const href = proAnnual ? "/range/upgrade?checkout=1&plan=annual" : t.href;
            const cta = (
              <>
                {t.cta} <ArrowRight size={15} />
              </>
            );
            return (
            <li key={t.name} className={t.featured ? "is-featured" : ""}>
              {t.featured && <em className="tp-tier__flag">Most popular</em>}
              <div className="tp-tier__top">
                <strong>{t.name}</strong>
                <p className="tp-tier__for">{t.forWho}</p>
                <span className="tp-tier__price">
                  {proAnnual && <del className="tp-tier__was">$79</del>}
                  {price}
                  {t.per && <i>{t.per}</i>}
                </span>
                <p className="tp-tier__bill">
                  {proAnnual ? "$790 billed yearly · save $158 a year" : t.trial ?? (n === 0 ? "No card needed" : "Priced per seat for your cohort")}
                </p>
                {href.startsWith("http") ? (
                  <a href={href} target="_blank" rel="noreferrer" className="tp-tier__cta">{cta}</a>
                ) : (
                  <Link href={href} prefetch={false} className="tp-tier__cta">{cta}</Link>
                )}
                {t.secondaryCta && !proAnnual ? (
                  <Link href={t.secondaryCta.href} className="tp-tier__secondary">
                    {t.secondaryCta.label}
                  </Link>
                ) : (
                  <span className="tp-tier__secondary" aria-hidden="true">&nbsp;</span>
                )}
                <dl className="tp-meters">
                  {METERS.map(({ Icon, label, values }) => (
                    <div key={label} className={values[n] === "—" ? "is-off" : ""}>
                      <dt><Icon size={16} strokeWidth={1.8} aria-hidden="true" />{label}</dt>
                      <dd>{values[n] === "—" ? <span aria-label="Not included">—</span> : values[n]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="tp-tier__body">
                <p className="tp-tier__head">{t.listHead}:</p>
                <ul className="tp-tier__list">
                  {t.perks.map((p) => (
                    <li key={p}>
                      <Check size={15} aria-hidden="true" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );})}
        </ul>
        <p className="tp-pricing__note">No contracts · no setup fees · Pro cancels in one click</p>
        </div>
      </section>

      <section className="pg-close" data-r>
        <div className="pg-close__copy">
          <h2>Graduates ready to work</h2>
          <p className="pg-close__sub">Plan your cohort in one short call.</p>
          <div className="pg-close__row">
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="pg-close__book">
              Book a cohort <ArrowRight size={16} />
            </a>
            <Link href="/range" prefetch={false} className="pg-close__more">
              Sign in <ArrowRight size={14} />
            </Link>
          </div>
        </div>
        <HoldCard source="training" />
      </section>

      <style>{PG_CSS}</style>
      <style>{`
          display: flex; flex-direction: column; padding: 26px 24px 28px; background: #fff;
          border: 1px solid var(--border-strong); border-top: 3px solid var(--accent);
          box-shadow: 0 22px 44px -32px rgba(42,34,128,.35);
        }
          display: grid; place-items: center; width: 48px; height: 48px; margin-bottom: 22px;
          background: var(--accent-soft); color: var(--accent-deep);
        }

        .tp-features { display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 1fr); gap: 32px 72px; align-items: start }
        .tp-features__head { position: sticky; top: 104px }
        .tp-features__head h2 {
          margin: 0; font-family: var(--font-display); font-weight: 700; letter-spacing: -.022em; line-height: 1.15;
          font-size: clamp(1.6rem, 2.6vw, 2.1rem); color: var(--ink); text-wrap: balance;
        }
        .tp-features__head p { margin: 12px 0 0; color: var(--muted); font-size: 1rem; line-height: 1.6; max-width: 34ch }
        .tp-link {
          display: inline-flex; align-items: center; gap: 7px; margin-top: 20px;
          font-size: .92rem; font-weight: 650; color: var(--accent-deep); text-decoration: none;
          transition: gap .25s var(--ease);
        }
        .tp-link:hover { gap: 11px }
        /* Discord's mark on its own blurple tile, the way Discord shows it. */
        .tp-discord-badge {
          display: inline-grid; place-items: center; width: 44px; height: 44px; margin-bottom: 16px;
          border-radius: 12px; background: #5865F2; color: #fff;
          box-shadow: 0 6px 18px -8px rgba(88, 101, 242, .7);
        }
        /* The Range Discord: the pitch beside a picture of the server, in
           Discord's own dark colours so it reads as the real thing. */
        .tp-dc { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 40px 64px; align-items: center }
        .tp-dc__copy h2 { margin: 0; font-family: var(--font-display); font-size: clamp(1.9rem, 3.4vw, 2.5rem); font-weight: 700; letter-spacing: -.03em; line-height: 1.1; color: var(--ink) }
        .tp-dc__copy > p { margin: 14px 0 0; max-width: 46ch; color: var(--muted); font-size: 1rem; line-height: 1.6 }
        .tp-dc__points { list-style: none; margin: 22px 0 0; padding: 0; display: grid; gap: 10px }
        .tp-dc__points li { display: flex; align-items: center; gap: 10px; color: var(--ink-soft); font-size: .95rem }
        .tp-dc__points svg { flex: none; color: #5865F2 }
        /* The site's one button style (.sp .sp-btn in chrome.tsx); the logo keeps Discord's color. */
        .tp-dc__cta { gap: 10px; margin-top: 26px }
        .tp-dc__cta svg { color: #5865F2 }

        .tp-dc__window {
          display: grid; grid-template-columns: 56px 190px minmax(0, 1fr); min-height: 340px; overflow: hidden; border-radius: 14px;
          background: #313338; color: #dbdee1; font-size: 13.5px; box-shadow: 0 40px 80px -40px rgba(16, 25, 46, .55), 0 0 0 1px rgba(16, 25, 46, .08);
        }
        .tp-dc__window p { margin: 0 }
        .tp-dc__rail { background: #1e1f22; padding: 12px 0; display: flex; justify-content: center }
        .tp-dc__server { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 14px; background: #5865F2; color: #fff }
        .tp-dc__channels { background: #2b2d31; padding: 0 8px 12px; overflow: hidden }
        .tp-dc__name { padding: 13px 8px 12px; margin: 0 -8px 8px !important; border-bottom: 1px solid #1e1f22; font-weight: 700; color: #f2f3f5; font-size: 14px }
        .tp-dc__group { margin-top: 10px }
        .tp-dc__cat { display: flex; align-items: center; gap: 6px; padding: 0 6px 4px; font-size: 11px; font-weight: 700; letter-spacing: .02em; text-transform: uppercase; color: #949ba4 }
        .tp-dc__lock { padding: 0 5px; border-radius: 4px; background: #f0b232; color: #1e1f22; font-size: 9.5px; letter-spacing: .04em }
        .tp-dc__chan { display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-radius: 4px; color: #949ba4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
        .tp-dc__chan b { color: #80848e; font-weight: 500; font-size: 16px; line-height: 1 }
        .tp-dc__chan.is-active { background: #404249; color: #f2f3f5 }
        .tp-dc__chan.is-locked { opacity: .55 }
        .tp-dc__chat { display: flex; flex-direction: column; min-width: 0 }
        .tp-dc__topic { display: flex; align-items: center; gap: 6px; padding: 12px 16px; border-bottom: 1px solid #26272b; font-weight: 600; color: #f2f3f5 }
        .tp-dc__topic b { color: #80848e; font-weight: 500; font-size: 18px; line-height: 1 }
        .tp-dc__msg { display: grid; grid-template-columns: 36px minmax(0, 1fr); gap: 12px; padding: 14px 16px 2px }
        .tp-dc__avatar { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: #5865F2; color: #fff }
        .tp-dc__who { display: flex; align-items: center; gap: 6px; font-weight: 600; color: #f2f3f5; font-size: 14px }
        .tp-dc__who em { padding: 0 4px; border-radius: 3px; background: #5865F2; color: #fff; font-style: normal; font-size: 9.5px; font-weight: 700 }
        .tp-dc__who time { font-weight: 400; font-size: 11.5px; color: #949ba4 }
        .tp-dc__msg div > p:last-child { margin-top: 2px; line-height: 1.45 }
        .tp-dc__msg strong { color: #f2f3f5 }
        .tp-dc__box { margin: auto 16px 16px; padding: 11px 14px; border-radius: 8px; background: #383a40; color: #6d6f78 }
        .tp-feature-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0 40px }
        .tp-feature-list li { display: grid; grid-template-columns: auto 1fr; gap: 16px; align-items: start; padding: 22px 0; border-top: 1px solid var(--border) }
        .tp-feature-list i {
          display: grid; place-items: center; width: 42px; height: 42px;
          background: var(--accent-soft); color: var(--accent-deep); border: 1px solid rgba(106,92,255,.18);
        }
        .tp-feature-list strong { display: block; font-size: 1.05rem; font-weight: 650; letter-spacing: -.014em; color: var(--ink) }
        .tp-pro { display: inline-block; margin-left: 8px; padding: 1px 6px; vertical-align: 2px; background: var(--accent-soft); color: var(--accent-deep); font-style: normal; font-size: .66rem; font-weight: 700; letter-spacing: .05em; text-transform: uppercase }
        .tp-free { display: inline-block; margin-left: 8px; padding: 1px 6px; vertical-align: 2px; background: rgba(10,125,85,.1); color: #0a7d55; font-style: normal; font-size: .66rem; font-weight: 700; letter-spacing: .05em; text-transform: uppercase }
        .tp-feature-list p { margin: 4px 0 0; color: var(--muted); font-size: .92rem; line-height: 1.5 }

        .tp-bill { width: fit-content; margin: 0 auto 30px; display: flex; gap: 4px; padding: 4px; background: var(--accent-soft); border: 1px solid rgba(106,92,255,.18) }
        .tp-bill__opt { display: inline-flex; align-items: center; gap: 9px; padding: 10px 20px; border: 0; background: none; font-family: var(--font-display); font-weight: 650; font-size: .94rem; color: var(--ink-soft); cursor: pointer; transition: background .2s var(--ease), color .2s var(--ease) }
        .tp-bill__opt.is-on { background: #fff; color: var(--ink); box-shadow: 0 2px 6px -1px rgba(16,8,64,.18) }
        .tp-bill__save { padding: 2px 8px; background: #0a7d55; color: #fff; font-size: .64rem; font-weight: 800; letter-spacing: .05em; text-transform: uppercase }
        /* Wider than the page's own 1140px column: three feature-rich cards
           read as cramped, tall columns at that width. Breaks out to the
           viewport (safe -- the page root already clips overflow-x) and
           recenters at a wider cap, so each card gets more room and wraps
           less. Scoped to the 3-column breakpoint; below it the section
           already fills the normal content column like everything else. */
        @media (min-width: 901px) {
          .tp-pricing { width: 100vw; margin-left: calc(50% - 50vw); margin-right: calc(50% - 50vw) }
          .tp-pricing__inner { max-width: 1320px; margin: 0 auto; padding: 0 24px }
        }
        .tp-tiers { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; align-items: stretch }
        .tp-tiers > li { position: relative; display: flex; flex-direction: column; background: #fff; border: 1px solid var(--border-strong) }
        .tp-tiers > li.is-featured { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 26px 52px -34px rgba(42,34,128,.45) }
        .tp-tier__flag {
          position: absolute; top: -1px; right: 22px; transform: translateY(-50%);
          padding: 4px 10px; background: var(--accent); color: #fff;
          font-style: normal; font-size: .62rem; font-weight: 700; letter-spacing: .07em; text-transform: uppercase;
        }
        .tp-tier__top { display: flex; flex-direction: column; padding: 30px 28px 26px; border-bottom: 1px solid var(--border) }
        .tp-tier__top strong { display: block; font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; letter-spacing: -.02em; color: var(--ink) }
        .tp-tiers > li.is-featured .tp-tier__top strong { color: var(--accent-deep) }
        .tp-tier__for { margin: 8px 0 0; min-height: 2.9em; font-size: .92rem; line-height: 1.45; color: var(--muted); text-wrap: balance }
        .tp-tier__price {
          display: flex; align-items: baseline; gap: 6px; margin-top: 22px;
          font-family: var(--font-display); font-size: clamp(2.1rem, 3.2vw, 2.7rem); font-weight: 700;
          letter-spacing: -.03em; line-height: 1; color: var(--ink);
        }
        .tp-tier__price i { font-style: normal; font-size: .84rem; font-weight: 600; letter-spacing: 0; color: var(--muted) }
        .tp-tier__was { align-self: center; font-size: 1.3rem; font-weight: 600; color: var(--muted); text-decoration: line-through; text-decoration-color: rgba(16,25,46,.45) }
        .tp-tier__bill { margin: 10px 0 0; min-height: 1.3em; font-size: .82rem; font-weight: 700; color: var(--muted) }
        .tp-tiers > li.is-featured .tp-tier__bill { color: #0a7d55 }
        .tp-tier__cta {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px; margin-top: 22px;
          padding: 13px 18px; font-size: .94rem; font-weight: 650; text-decoration: none;
          border: 1px solid rgba(106,92,255,.4); background: rgba(255,255,255,.55); color: var(--accent-deep);
          transition: gap .25s var(--ease), background .2s var(--ease), border-color .2s var(--ease)
        }
        /* Matches the site's one button style; the featured tier below stays filled. */
        .tp-tier__cta:hover { gap: 12px; background: var(--accent-soft); border-color: var(--accent) }
        .tp-tiers > li.is-featured .tp-tier__cta { background: var(--grad-accent, var(--accent)); background-color: var(--accent); border-color: var(--accent); color: #fff; box-shadow: 0 14px 30px -14px rgba(85,70,224,.6) }
        .tp-tier__secondary {
          display: flex; justify-content: center; min-height: 1.3em; margin-top: 8px; font-size: .8rem; font-weight: 600;
          color: var(--muted); text-decoration: underline; text-underline-offset: 3px;
        }
        span.tp-tier__secondary { text-decoration: none }
        .tp-tier__secondary:hover { color: var(--ink) }
        .tp-meters { margin: 14px 0 0; padding-top: 18px; border-top: 1px dashed var(--border); display: grid; gap: 13px }
        .tp-meters > div { display: flex; align-items: center; justify-content: space-between; gap: 12px }
        .tp-meters dt { display: flex; align-items: center; gap: 10px; font-size: .9rem; color: var(--ink-soft) }
        .tp-meters dt svg { flex: none; color: var(--accent-deep) }
        .tp-meters dd { margin: 0; font-family: var(--font-display); font-size: .92rem; font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; white-space: nowrap }
        .tp-meters .is-off dt, .tp-meters .is-off dd { color: var(--muted); opacity: .6 }
        .tp-meters .is-off dt svg { color: var(--muted) }
        .tp-tier__body { flex: 1; padding: 24px 28px 30px; background: #fbfbfe }
        .tp-tier__head { margin: 0 0 14px; font-size: .88rem; font-weight: 600; color: var(--muted) }
        .tp-tier__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px }
        .tp-tier__list li { display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: start; font-size: .92rem; line-height: 1.45; color: var(--ink) }
        .tp-tier__list svg { margin-top: 3px; color: var(--accent-deep) }
        .tp-pricing__note { margin: 22px 0 0; text-align: center; font-size: .88rem; color: var(--muted) }
        @media (max-width: 900px) { .tp-tiers { grid-template-columns: 1fr; gap: 16px } }

        .tp-course { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); position: relative }
        .tp-course::before { content: ""; position: absolute; left: 28px; right: 28px; top: 28px; height: 2px; background: linear-gradient(90deg, rgba(106,92,255,.45), rgba(106,92,255,.12)) }
        .tp-course > li { position: relative; padding: 0 28px 8px 0 }
        .tp-course > li + li { padding-left: 28px }
        .tp-course > li > i {
          position: relative; z-index: 1; display: grid; place-items: center; width: 56px; height: 56px; margin-bottom: 20px;
          background: var(--accent); color: #fff; box-shadow: 0 0 0 6px #fbfcfe, 0 16px 30px -16px rgba(85,70,224,.7);
        }
        .tp-course > li > i svg { position: static }
        .tp-course > li > i b {
          position: absolute; top: -8px; right: -8px; display: grid; place-items: center; width: 22px; height: 22px;
          font-style: normal; font-size: .72rem; font-weight: 700; background: #fff; color: var(--accent-deep); border: 1px solid rgba(106,92,255,.35);
        }
        .tp-course > li[data-live="0"] > i { background: #fff; color: var(--muted); border: 1.5px dashed rgba(106,92,255,.45); box-shadow: 0 0 0 6px #fbfcfe }
        .tp-course > li > span { display: block; font-size: .85rem; font-weight: 600; color: var(--accent-deep) }
        .tp-course > li > strong { display: block; margin-top: 6px; font-family: var(--font-display); font-size: 1.35rem; font-weight: 700; letter-spacing: -.02em; line-height: 1.2; color: var(--ink) }
        .tp-course__summary { max-width: 32ch; margin: 17px 0 0; color: var(--ink-soft); font-size: .96rem; line-height: 1.65; text-wrap: pretty }
        .tp-course > li[data-live="0"] > strong, .tp-course > li[data-live="0"] > span { color: var(--muted) }

          display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 32px 64px; align-items: center;
          padding: clamp(32px, 5vw, 64px); background: var(--accent-soft); border: 1px solid rgba(106,92,255,.16);
        }
          margin: 0; font-family: var(--font-display); font-weight: 700; letter-spacing: -.028em; line-height: 1.1;
          font-size: clamp(1.8rem, 3.2vw, 2.5rem); color: var(--ink); text-wrap: balance;
        }
          display: grid; grid-template-columns: auto 1fr; gap: 16px; align-items: center; padding: 18px 20px; background: #fff;
          border-left: 4px solid var(--accent); box-shadow: 0 18px 40px -30px rgba(42,34,128,.4);
        }


          opacity: 0; transform: translateY(16px); transition: opacity .6s var(--ease), transform .6s var(--ease);
          transition-delay: calc(var(--n, 0) * 70ms);
        }
        .tp-feature-list > li:nth-child(5) { --n: 4 }
        .tp-feature-list > li:nth-child(6) { --n: 5 }
        .tp-feature-list > li:nth-child(7) { --n: 6 }
        .tp-feature-list > li:nth-child(8) { --n: 7 }
        .tp-proof__grid { display: grid; grid-template-columns: minmax(0, 1fr); max-width: 820px }
        .tp-proof__shot { margin: 0 }
        .tp-proof__shot img {
          display: block; width: 100%; height: auto; background: #fff;
          border: 1px solid var(--border-strong); box-shadow: 0 22px 44px -32px rgba(42,34,128,.35);
          transition: box-shadow .25s var(--ease), transform .25s var(--ease);
        }
        .tp-proof__link { display: grid; justify-items: center; text-decoration: none; }
        .tp-proof__link .tp-proof__shot { width: 100% }
        .tp-proof__link:hover .tp-proof__shot img { box-shadow: 0 30px 60px -28px rgba(42,34,128,.5); transform: translateY(-2px) }
        .tp-proof__view {
          display: inline-flex; align-items: center; gap: 7px; margin-top: 16px;
          font-size: .92rem; font-weight: 650; color: var(--accent-deep); transition: gap .25s var(--ease);
        }
        .tp-proof__link:hover .tp-proof__view { gap: 11px }
        @media (prefers-reduced-motion: reduce) {
          .tp-proof__link:hover .tp-proof__shot img { transform: none }
        }

        @media (max-width: 860px) {
          .tp-features { grid-template-columns: minmax(0, 1fr) }
          .tp-features__head { position: static }
          .tp-course { grid-template-columns: 1fr; gap: 32px }
          .tp-course::before { left: 27px; right: auto; top: 28px; bottom: 28px; width: 2px; height: auto; background: rgba(106,92,255,.25) }
          .tp-course > li, .tp-course > li + li { padding: 0 0 0 80px }
          .tp-course > li > i { position: absolute; left: 0; top: 0; margin: 0 }
          .tp-dc { grid-template-columns: minmax(0, 1fr) }
        }
        /* Phones: every button full width, like the pricing and closing buttons. */
        @media (max-width: 680px) {
          .tp-dc__cta { display: flex; width: 100% }
        }
        @media (max-width: 640px) {
          .tp-feature-list { grid-template-columns: 1fr }
          .tp-dc__window { grid-template-columns: 48px minmax(0, 1fr) }
          .tp-dc__channels { display: none }
        }
      `}</style>
    </SiteChrome>
  );
}
