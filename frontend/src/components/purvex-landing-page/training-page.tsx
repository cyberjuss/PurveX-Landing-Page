"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BookOpen, Bug, Check, FileSearch, Fingerprint, KeyRound, MonitorDot, Network, Radar, ScanSearch,
  Server, ShieldCheck, ShieldHalf, Siren, type LucideIcon,
} from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";
import { DiscordLogo } from "./discord-logo";
import { HoldCard } from "./hold-card";
import { PG_CSS } from "./page-skin";
import { TrainingHero } from "./training-hero";
import { TrainingAudiences } from "./training-audiences";
import { TrainingBenefits } from "./training-benefits";
import {
  IconAlert, IconBook, IconChecks, IconEvidence, IconMic, IconSchedule, IconShield, IconTicket,
  type BrandIcon,
} from "./brand-icons";

/* Cybersecurity Training. Same skin as the home page (page-skin.ts).
   Written for buyers and students, not engineers: what they get, what is
   inside, and how the course runs. The course section reads the Academy
   portal's own content, so it cannot drift from what students see. */

export type CourseOutline = {
  label: string;
  title: string;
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
  { Icon: IconMic, title: "Interview and resume prep", body: "Scored mock interviews · resume lines built from work they proved", pro: true },
  { Icon: IconEvidence, title: "Rank and readiness", body: "Six job skills tracked · a rank that only goes up", free: true },
];

// The questions people actually ask before starting, answered straight. The
// hiring answer is deliberately honest: proof and practice, not a guarantee.
const FAQS: { q: string; a: string }[] = [
  {
    q: "Do I need a powerful PC?",
    a: "No. The free lab runs on any Windows PC with 16 GB of RAM. On a Mac, a Chromebook or an older machine, Range Pro gives you a cloud lab that opens in a browser tab, with nothing to install.",
  },
  {
    q: "Is this for total beginners?",
    a: "Yes. Phase 1 starts from the basics (accounts, networking and reading logs) and assumes no security experience. You learn by working real tickets, not by memorizing slides.",
  },
  {
    q: "Will this actually get me hired?",
    a: "Range builds the hands-on foundation every security job is built on and gives you a portfolio of verified work an employer can check. It is not a job guarantee, and no honest course is one. What it gives you is the practice and the proof that get you past the “no experience” wall.",
  },
  {
    q: "What is Phase 1, and what comes later?",
    a: "Phase 1 is open now: the Active Directory, networking and log-reading foundation behind help-desk and SOC work. Later phases add detection and incident response. Each pairs short lessons with real lab work, and new phases are included free as they ship.",
  },
];



function plainWeek(title: string) {
  return title.replace(/^Week \d+:\s*/, "");
}

const PHASE_ICONS: LucideIcon[] = [ShieldCheck, Radar, Siren];

// Week icons are matched on the topic name, so new weeks in the portal
// pick up a fitting icon without touching this page.
const WEEK_ICONS: [RegExp, LucideIcon][] = [
  [/cia|triad/i, ShieldHalf],
  [/encrypt|hash/i, KeyRound],
  [/network/i, Network],
  [/active directory|home lab/i, Server],
  [/auth|access/i, Fingerprint],
  [/malware/i, Bug],
  [/siem/i, MonitorDot],
  [/detection/i, ScanSearch],
  [/log/i, FileSearch],
];

function weekIcon(title: string): LucideIcon {
  return WEEK_ICONS.find(([re]) => re.test(title))?.[1] ?? BookOpen;
}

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
            {phase.entries.length > 0 && (
              <ul>
                {phase.entries.map((e) => {
                  const Icon = weekIcon(e.title);
                  return (
                    <li key={e.title}>
                      <em><Icon size={15} strokeWidth={1.9} /></em>
                      {plainWeek(e.title)}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* Three ways in, each written for the person choosing it. Explore is for
   someone still deciding. Pro is for someone who has decided and wants the
   job. Custom is for whoever is answerable for a cohort. Each perk is one
   smooth line that fits on one, with commas kept out of it, so the step up
   between tiers reads at a glance. */
const TIERS: {
  name: string;
  price: string;
  per?: string;
  trial?: string;
  forWho: string;
  perks: string[];
  cta: string;
  href: string;
  secondaryCta?: { label: string; href: string };
  featured?: boolean;
}[] = [
  {
    name: "Explore",
    price: "Free",
    forWho: "The whole curriculum free for as long as you want it",
    perks: [
      "Every lesson including each new phase",
      "The whole Ticket Queue and every challenge",
      "Every lab on your own Windows PC",
      "Your readiness score from day one",
      "The Range Discord community",
      "No card and no trial clock",
    ],
    cta: "Start free",
    href: "/range",
  },
  {
    name: "Pro",
    price: "$49",
    per: "/month",
    trial: "Free for your first 3 days",
    forWho: "The shortest road from learning this to being hired for it",
    perks: [
      "Everything in Explore",
      "Your own cloud lab in a browser tab",
      "A real Windows domain built just for you",
      "A live shift every week",
      "An AI coach that reads your lab and never hands you the answer",
      "A Proof Profile any employer can verify",
      "Private Pro channels in the Range Discord",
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
    perks: [
      "Everything in Pro on every seat for 12 weeks",
      "See where every student is and who is stuck",
      "Your own classes with their own join links",
      "Labs provisioned and run for you",
      "Instructor onboarding and training",
      "Invoicing and paperwork your finance team can sign",
    ],
    cta: "Book a call",
    href: BOOKING_URL,
  },
];

export default function TrainingPage({ outline }: { outline: CourseOutline }) {
  return (
    <SiteChrome active="training">
      <TrainingHero />

      <section className="pg-section tp-deskwrap" id="desk">
        <div className="pg-head">
          <h2>This is the work, from day one</h2>
          <p>A fresh ticket lands on your Desk, and it only closes when your lab shows the fix.</p>
        </div>
        <div className="tp-desk" data-r role="img" aria-label="The Desk: a ticket queue and a live Security log feed from the student's own lab">
          <div className="tp-desk__bar">
            <span className="tp-desk__mark">The Desk</span>
            <span className="tp-desk__org">PurveX Financial · Service Desk</span>
            <span className="tp-desk__live"><i aria-hidden="true" /> On shift</span>
          </div>
          <div className="tp-desk__body">
            <div className="tp-desk__queue">
              <div className="tp-desk__qhead">My queue · 2 open</div>
              <div className="tp-desk__row tp-desk__row--p1">
                <span className="tp-desk__pri">Critical</span>
                <span className="tp-desk__tt"><strong>Service account lockout storm</strong><span>INC-2041 · Authentication</span></span>
                <span className="tp-desk__state">In progress</span>
              </div>
              <div className="tp-desk__row tp-desk__row--p3">
                <span className="tp-desk__pri tp-desk__pri--r">Routine</span>
                <span className="tp-desk__tt"><strong>New hire needs mailbox access</strong><span>REQ-5582 · Access</span></span>
                <span className="tp-desk__state">New</span>
              </div>
            </div>
            <div className="tp-desk__feed">
              <div className="tp-desk__fhead"><span className="tp-desk__dot" aria-hidden="true" /> Your Security log</div>
              <ul className="tp-desk__flist">
                <li className="is-warn"><time>09:14</time><code>4625</code><span>Failed sign-in · svc-settlements</span></li>
                <li className="is-bad"><time>09:14</time><code>4740</code><span>Account locked out · svc-settlements</span></li>
                <li className="is-warn"><time>09:12</time><code>4624</code><span>Service account signed in · svc-backup</span></li>
                <li className="is-info"><time>09:11</time><code>4698</code><span>Scheduled task created · svc-backup</span></li>
              </ul>
            </div>
          </div>
        </div>
        <p className="tp-desk__cap">Real Windows events from your own lab, the same ones a working analyst reads. <a href="/range">Start free</a></p>
      </section>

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
                alt="Example PurveX portfolio: a SOC Analyst candidate, Security+ exam booked, and hands-on work verified in their lab"
                width={1912}
                height={1412}
                sizes="(max-width: 860px) 100vw, 820px"
              />
            </figure>
            <span className="tp-proof__view">See the full example <ArrowRight size={14} /></span>
          </Link>
        </div>
      </section>

      <section className="pg-section tp-features" id="features">
        <div className="tp-features__head">
          <h2>Everything inside Range</h2>
          <p>One sign-in opens the whole course, with nothing to piece together yourself.</p>
          <Link href="/range" className="tp-link">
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
            <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="tp-dc__cta">
              <DiscordLogo size={20} /> Join the Range Discord
            </a>
          ) : (
            <Link href="/range" className="tp-dc__cta">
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
          <p>Phase 1 is open now with the directory, networking and log-reading every analyst is built on, and later phases add detection and incident response, each pairing short lessons with real lab work.</p>
        </div>
        <Course outline={outline} />
      </section>

      <section className="pg-section" id="who">
        <TrainingAudiences />
      </section>

      <section className="pg-section tp-pricing" id="pricing">
        <div className="pg-head">
          <h2>Start free · go Pro when you want the job</h2>
          <p>Every lesson is free, and Pro adds the cloud lab, the AI coach, the live shift and proof an employer can check.</p>
        </div>
        <ul className="tp-tiers" data-r>
          {TIERS.map((t) => (
            <li key={t.name} className={t.featured ? "is-featured" : ""}>
              {t.featured && <em className="tp-tier__flag">Most popular</em>}
              <div className="tp-tier__top">
                <strong>{t.name}</strong>
                <span className="tp-tier__price">
                  {t.price}
                  {t.per && <i>{t.per}</i>}
                </span>
                {t.trial && <p className="tp-tier__trial">{t.trial}</p>}
                <p className="tp-tier__for">{t.forWho}</p>
              </div>
              <ul className="tp-tier__list">
                {t.perks.map((p) => (
                  <li key={p}>
                    <Check size={15} aria-hidden="true" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              {t.href.startsWith("http") ? (
                <a href={t.href} target="_blank" rel="noreferrer" className="tp-tier__cta">
                  {t.cta} <ArrowRight size={15} />
                </a>
              ) : (
                <Link href={t.href} className="tp-tier__cta">
                  {t.cta} <ArrowRight size={15} />
                </Link>
              )}
              {t.secondaryCta && (
                <Link href={t.secondaryCta.href} className="tp-tier__secondary">
                  {t.secondaryCta.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
        <p className="tp-pricing__note">No contracts · no setup fees · Pro cancels in one click</p>
      </section>

      <section className="pg-section tp-faq" id="faq">
        <div className="pg-head">
          <h2>Questions, answered straight</h2>
          <p>The things people ask before they start.</p>
        </div>
        <ul className="tp-faq__list" data-r>
          {FAQS.map(({ q, a }) => (
            <li key={q}>
              <details>
                <summary>{q}</summary>
                <p className="tp-faq__a">{a}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>


      <section className="pg-close" data-r>
        <div className="pg-close__copy">
          <h2>Send graduates out ready to work</h2>
          <p className="pg-close__sub">Book one short call to plan your cohort, or sign in to the portal if you&rsquo;re already enrolled.</p>
          <div className="pg-close__row">
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="pg-close__book">
              Book a cohort <ArrowRight size={16} />
            </a>
            <Link href="/range" className="pg-close__more">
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
        .tp-dc__cta {
          display: inline-flex; align-items: center; gap: 10px; margin-top: 26px; padding: 13px 22px; border-radius: 10px;
          background: #5865F2; color: #fff; font-size: .98rem; font-weight: 650; text-decoration: none;
          box-shadow: 0 14px 28px -16px rgba(88, 101, 242, .9); transition: background .2s var(--ease), transform .2s var(--ease);
        }
        .tp-dc__cta:hover { background: #4752c4; transform: translateY(-1px) }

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

        .tp-tiers { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; align-items: stretch }
        .tp-tiers > li {
          position: relative; display: flex; flex-direction: column; padding: 30px 26px 28px;
          background: #fff; border: 1px solid var(--border-strong);
        }
        .tp-tiers > li.is-featured { border-color: var(--accent); box-shadow: 0 26px 52px -34px rgba(42,34,128,.45) }
        .tp-tier__flag {
          position: absolute; top: -1px; right: 22px; transform: translateY(-50%);
          padding: 4px 10px; background: var(--accent); color: #fff;
          font-style: normal; font-size: .62rem; font-weight: 700; letter-spacing: .07em; text-transform: uppercase;
        }
        .tp-tier__top { padding-bottom: 20px; border-bottom: 1px solid var(--border) }
        .tp-tier__top strong { display: block; font-family: var(--font-display); font-size: 1.02rem; font-weight: 700; letter-spacing: -.012em; color: var(--ink) }
        .tp-tier__price {
          display: flex; align-items: baseline; gap: 5px; margin-top: 12px;
          font-family: var(--font-display); font-size: clamp(1.9rem, 3vw, 2.5rem); font-weight: 700;
          letter-spacing: -.03em; line-height: 1; color: var(--ink);
        }
        .tp-tier__price i { font-style: normal; font-size: .82rem; font-weight: 600; letter-spacing: 0; color: var(--muted) }
        .tp-tier__trial { margin: 8px 0 0; font-size: .82rem; font-weight: 650; color: var(--accent-deep) }
        .tp-tier__for { margin: 14px 0 0; font-size: .92rem; line-height: 1.5; color: var(--muted); text-wrap: balance }
        .tp-tier__list { list-style: none; margin: 20px 0 0; padding: 0; display: grid; gap: 11px; flex: 1 }
        .tp-tier__list li { display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: start; font-size: .92rem; line-height: 1.45; color: var(--ink) }
        .tp-tier__list svg { margin-top: 3px; color: var(--accent-deep) }
        .tp-tier__cta {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px; margin-top: 24px;
          padding: 13px 18px; font-size: .94rem; font-weight: 650; text-decoration: none;
          border: 1px solid var(--border-strong); color: var(--ink); transition: gap .25s var(--ease)
        }
        .tp-tier__cta:hover { gap: 12px }
        .tp-tiers > li.is-featured .tp-tier__cta { background: var(--accent); border-color: var(--accent); color: #fff }
        .tp-tier__secondary {
          display: inline-flex; margin-top: 10px; font-size: .82rem; font-weight: 600;
          color: var(--muted); text-decoration: underline; text-underline-offset: 3px; text-align: center; justify-content: center;
        }
        .tp-tier__secondary:hover { color: var(--ink) }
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
        .tp-course ul { list-style: none; margin: 18px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px }
        .tp-course ul li { display: flex; align-items: center; gap: 12px; color: var(--ink-soft); font-size: .93rem; line-height: 1.35 }
        .tp-course ul li em {
          display: grid; place-items: center; width: 30px; height: 30px; flex: none;
          background: var(--accent-soft); color: var(--accent-deep); transition: background .25s var(--ease), color .25s var(--ease);
        }
        .tp-course ul li em svg { position: static }
        .tp-course ul li:hover em { background: var(--accent); color: #fff }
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

        .tp-faq__list { list-style: none; margin: 0; padding: 0; max-width: 760px }
        .tp-faq__list li { border-top: 1px solid var(--border) }
        .tp-faq__list li:last-child { border-bottom: 1px solid var(--border) }
        .tp-faq summary { display: flex; align-items: center; justify-content: space-between; gap: 20px; cursor: pointer; padding: 20px 0; font-size: 1.05rem; font-weight: 600; letter-spacing: -.012em; color: var(--ink); list-style: none }
        .tp-faq summary::-webkit-details-marker { display: none }
        .tp-faq summary::after { content: ""; flex: none; width: 9px; height: 9px; margin-right: 4px; border-right: 2px solid var(--accent-deep); border-bottom: 2px solid var(--accent-deep); transform: rotate(45deg); transition: transform .25s var(--ease) }
        .tp-faq details[open] summary::after { transform: rotate(225deg) }
        .tp-faq__a { margin: 0; padding: 0 0 22px; color: var(--muted); font-size: .98rem; line-height: 1.6; max-width: 68ch }
        @media (prefers-reduced-motion: reduce) { .tp-faq summary::after { transition: none } }

        .tp-desk { max-width: 900px; margin: 0 auto; border-radius: 10px; overflow: hidden; background: #0a0a12; color: #f2f2f6; border: 1px solid rgba(255,255,255,.1); box-shadow: 0 44px 90px -42px rgba(20,16,60,.55), 0 0 0 1px rgba(154,140,255,.08) }
        .tp-desk__bar { display: flex; align-items: center; gap: 10px; padding: 11px 16px; background: #0c0c16; border-bottom: 1px solid rgba(255,255,255,.08) }
        .tp-desk__mark { font-weight: 700; letter-spacing: -.01em }
        .tp-desk__org { font-family: ui-monospace, monospace; font-size: .72rem; color: #8a8a96 }
        .tp-desk__live { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: .62rem; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #34d399 }
        .tp-desk__live i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; box-shadow: 0 0 7px currentColor }
        .tp-desk__body { display: grid; grid-template-columns: 1.1fr 1fr }
        .tp-desk__queue { padding: 10px 0; border-right: 1px solid rgba(255,255,255,.07) }
        .tp-desk__qhead, .tp-desk__fhead { padding: 6px 16px 10px; font-family: ui-monospace, monospace; font-size: .62rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #74747e }
        .tp-desk__fhead { display: flex; align-items: center; gap: 8px }
        .tp-desk__dot { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 7px #34d399 }
        .tp-desk__row { position: relative; display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; padding: 12px 16px 12px 18px; border-top: 1px solid rgba(255,255,255,.05) }
        .tp-desk__row::before { content: ""; position: absolute; inset: 10px auto 10px 0; width: 3px }
        .tp-desk__row--p1::before { background: #f87171 }
        .tp-desk__row--p3::before { background: #9a8cff }
        .tp-desk__pri { font-family: ui-monospace, monospace; font-size: .58rem; font-weight: 800; letter-spacing: .04em; padding: 2px 7px; border: 1px solid #f87171; color: #f87171 }
        .tp-desk__pri--r { border-color: #9a8cff; color: #cfc8ff }
        .tp-desk__tt { min-width: 0 }
        .tp-desk__tt strong { display: block; font-size: .86rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
        .tp-desk__tt span { font-family: ui-monospace, monospace; font-size: .62rem; color: #74747e }
        .tp-desk__state { font-family: ui-monospace, monospace; font-size: .56rem; letter-spacing: .06em; text-transform: uppercase; color: #a5a5ae; white-space: nowrap }
        .tp-desk__feed { padding: 10px 0 }
        .tp-desk__flist { list-style: none; margin: 0; padding: 0; font-family: ui-monospace, monospace; font-size: .72rem }
        .tp-desk__flist li { display: grid; grid-template-columns: 46px 40px 1fr; gap: 8px; align-items: baseline; padding: 7px 16px; border-top: 1px solid rgba(255,255,255,.05); border-left: 2px solid transparent; color: #a5a5ae }
        .tp-desk__flist time { color: #74747e }
        .tp-desk__flist code { font-weight: 800; color: #74747e; background: none }
        .tp-desk__flist li.is-warn { border-left-color: #fbbf24 } .tp-desk__flist li.is-warn code { color: #fbbf24 }
        .tp-desk__flist li.is-bad { border-left-color: #f87171; color: #f2f2f6 } .tp-desk__flist li.is-bad code { color: #f87171 }
        .tp-desk__flist li.is-info { border-left-color: #9a8cff } .tp-desk__flist li.is-info code { color: #9a8cff }
        .tp-desk__cap { max-width: 900px; margin: 16px auto 0; text-align: center; color: var(--muted); font-size: .92rem }
        .tp-desk__cap a { color: var(--accent-deep); font-weight: 650; text-decoration: none }
        .tp-desk__cap a:hover { text-decoration: underline }

        @media (max-width: 860px) {
          .tp-desk__body { grid-template-columns: 1fr }
          .tp-desk__queue { border-right: 0; border-bottom: 1px solid rgba(255,255,255,.07) }
          .tp-features { grid-template-columns: minmax(0, 1fr) }
          .tp-features__head { position: static }
          .tp-course { grid-template-columns: 1fr; gap: 32px }
          .tp-course::before { left: 27px; right: auto; top: 28px; bottom: 28px; width: 2px; height: auto; background: rgba(106,92,255,.25) }
          .tp-course > li, .tp-course > li + li { padding: 0 0 0 80px }
          .tp-course > li > i { position: absolute; left: 0; top: 0; margin: 0 }
          .tp-dc { grid-template-columns: minmax(0, 1fr) }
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
