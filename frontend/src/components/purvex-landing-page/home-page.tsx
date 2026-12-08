"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Linkedin, Star } from "lucide-react";
import {
  IconAlert, IconGraduate, IconHeadset, IconIdentity, IconKey,
  IconRecord, IconSchedule, IconShield, IconSignal, IconTune, IconValidate,
} from "./brand-icons";
import { BOOKING_URL, SiteChrome } from "./chrome";
import { HoldCard } from "./hold-card";
import { LeadMagnet } from "./lead-magnet";
import { initialsAvatar } from "@/lib/initials-avatar";

type LiveReview = { id: string; name: string; role: string | null; rating: number; quote: string };

const ALERTS = [
  { title: "Suspicious service account", sev: "High", time: "02:11", id: "4624", host: "FIN-WKS14", Icon: IconIdentity },
  { title: "Dormant account reactivated", sev: "High", time: "03:42", id: "4722", host: "DC02", Icon: IconKey },
  { title: "Disabled account used", sev: "High", time: "08:16", id: "4625", host: "VPN-GW02", Icon: IconAlert },
  { title: "After-hours share copy", sev: "High", time: "01:27", id: "5145", host: "FS-FIN02", Icon: IconSchedule },
  { title: "USB data transfer", sev: "Med", time: "16:51", id: "4663", host: "HR-WKS22", Icon: IconRecord },
  { title: "Large outbound file move", sev: "Crit", time: "23:08", id: "5140", host: "FS-CORE01", Icon: IconSignal },
  { title: "Added to Domain Admins", sev: "Crit", time: "11:33", id: "4728", host: "DC01", Icon: IconShield },
  { title: "Privileged group grant", sev: "High", time: "14:06", id: "4732", host: "DC01", Icon: IconHeadset },
  { title: "Nested group privilege", sev: "High", time: "09:18", id: "4728", host: "DC02", Icon: IconTune },
];

const CASES = [
  {
    id: "INC-2281",
    sev: "High",
    title: "Suspicious account",
    fields: [
      { k: "Account", v: "svc-payroll" },
      { k: "Host", v: "FIN-WKS14" },
      { k: "Seen", v: "02:11" },
      { k: "Event", v: "4624" },
    ],
    body: "A service account signed in interactively from a finance workstation. That account has no keyboard history.",
    ask: "Prove whether this account should ever sit at a desk.",
  },
  {
    id: "INC-3310",
    sev: "High",
    title: "Data transferred",
    fields: [
      { k: "Account", v: "m.chen" },
      { k: "Share", v: "FS-FIN02\\Close" },
      { k: "Volume", v: "18.4 GB" },
      { k: "Dest", v: "USB device" },
    ],
    body: "Finance close files left the share in one burst after hours.",
    ask: "Confirm the destination before you treat it as backup.",
  },
  {
    id: "INC-4417",
    sev: "Crit",
    title: "Added to a group",
    fields: [
      { k: "Account", v: "j.patel" },
      { k: "Group", v: "Domain Admins" },
      { k: "By", v: "helpdesk-tmp" },
      { k: "DC", v: "DC01" },
    ],
    body: "A help desk account added a user to Domain Admins. No change ticket on file.",
    ask: "The group change is the incident. Find who approved the add.",
  },
];

const OFFERS = [
  {
    label: "Training",
    title: "Get job-ready, and prove it",
    body: "Practice in your own Active Directory lab with an AI coach, and walk away with proof of skill employers can verify.",
    who: "For students, schools, and employers",
    cta: "Explore training",
    href: "/cybersecurity-training",
    Icon: IconGraduate,
  },
  {
    label: "Consulting",
    title: "Make your alerts actually fire",
    body: "The founder works with your team to write, test, and tune the detections in your SIEM until they catch real attacks.",
    who: "Book 30 minutes",
    cta: "Book a call",
    href: "/about/founder#consulting",
    Icon: IconValidate,
  },
];

const PROOF = [
  "Real Active Directory labs",
  "An AI coach on every lab",
  "Proof employers can verify",
];

const WHY = [
  { n: "01", k: "Students", body: "Build a lab and prove each fix against their own directory." },
  { n: "02", k: "Security teams", body: "See every alert from telemetry to ticket, and exactly where a detection misses." },
];

const REVIEWS = [
  {
    name: "Kenneth Ellington",
    role: "Coach and instructor, Ellington Cyber Academy",
    photo: "/kenneth.jpg",
    href: "https://www.linkedin.com/in/kenneth-ellington/",
    stars: 5,
    quote: (
      <>
        Hands down one of the best services. Our students now work in tech, running their own SOC projects thanks to{" "}
        <mark>real hands-on experience</mark>.
      </>
    ),
  },
];

/* Hero console — a glass "live SOC" panel: a rotating case ticket beside a
   vertically-scrolling alert feed. Decorative, so it's aria-hidden. */
function HeroConsole() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % CASES.length), 4600);
    return () => window.clearInterval(id);
  }, []);
  const c = CASES[i];
  const feed = [0, 1].flatMap((copy) => ALERTS.map((a) => ({ ...a, key: `${copy}-${a.id}-${a.host}` })));

  return (
    <div className="gx-console" aria-hidden="true">
      <div className="gx-console__bar">
        <span className="gx-dot" /><span className="gx-dot" /><span className="gx-dot" />
        <em>purvex // live SOC</em>
        <b className="gx-live"><i /> LIVE</b>
      </div>
      <div className="gx-console__body">
        <article key={c.id} className="gx-ticket">
          <header>
            <span>{c.id}</span>
            <span data-sev={c.sev}>{c.sev}</span>
          </header>
          <h3>{c.title}</h3>
          <dl>
            {c.fields.map((f) => (
              <div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>
            ))}
          </dl>
          <p className="gx-ticket__ask">{c.ask}</p>
        </article>
        <div className="gx-feed">
          <p className="gx-feed__label">Alert stream</p>
          <div className="gx-feed__window">
            <div className="gx-feed__track">
              {feed.map((a) => (
                <span key={a.key} className="gx-feed__row">
                  <a.Icon size={13} />
                  <b>{a.id}</b>
                  <i>{a.title}</i>
                  <em data-sev={a.sev}>{a.sev}</em>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  useEffect(() => {
    let active = true;
    fetch("/api/reviews")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d && Array.isArray(d.reviews)) setLiveReviews(d.reviews as LiveReview[]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <SiteChrome active="home" theme="dark">
      {/* ── Hero ── */}
      <section className="gx-hero">
        <div className="gx-hero__copy">
          <p className="gx-eyebrow"><span /> AI-powered SOC academy</p>
          <h1>Open<br />the<br /><em>case.</em></h1>
          <p className="gx-hero__sub">
            Hands-on cybersecurity training that proves real skill — and detection testing that shows exactly
            where your alerts miss.
          </p>
          <div className="gx-hero__cta">
            <Link href="/get-purvex" className="sp-btn sp-btn--prim sp-btn--lg">Start training</Link>
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--ghost sp-btn--lg">
              Book 30 minutes
            </a>
          </div>
          <p className="gx-hero__trust">
            <span className="gx-stars" aria-label="Rated 5 out of 5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
              ))}
            </span>
            <span>&ldquo;One of the best services.&rdquo; — Kenneth Ellington, Ellington Cyber Academy</span>
          </p>
        </div>
        <HeroConsole />
      </section>

      {/* ── Trust band ── */}
      <section className="gx-proof" aria-label="What makes PurveX real">
        {PROOF.map((p) => (
          <div key={p} className="gx-proof__item"><Check size={16} /> {p}</div>
        ))}
      </section>

      {/* ── Offers ── */}
      <section className="gx-sec" id="what-we-offer">
        <p className="gx-kicker">What we offer</p>
        <div className="gx-offers">
          {OFFERS.map((o) => (
            <Link key={o.href} href={o.href} className="gx-offer">
              <span className="gx-offer__icon"><o.Icon size={24} /></span>
              <span className="gx-offer__label">{o.label}</span>
              <strong>{o.title}</strong>
              <p>{o.body}</p>
              <small>{o.who}</small>
              <em>{o.cta} →</em>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Why ── */}
      <section className="gx-sec">
        <p className="gx-kicker">Why PurveX</p>
        <div className="gx-why">
          {WHY.map((w) => (
            <div key={w.n} className="gx-why__cell">
              <header><i>{w.n}</i><span>{w.k}</span></header>
              <p>{w.body}</p>
            </div>
          ))}
          <p className="gx-why__close">
            Passing and working are not the same thing. <em>PurveX shows the difference.</em>
          </p>
        </div>
        <div className="gx-why__paths">
          <Link href="/about/founder" className="sp-btn sp-btn--ghost">Meet the founder</Link>
          <Link href="/about" className="sp-btn sp-btn--ghost">About</Link>
        </div>
      </section>

      {/* ── Reviews ── */}
      <section className="gx-sec" id="reviews">
        <p className="gx-kicker gx-kicker--center">Reviews</p>
        <ol className="gx-reviews">
          {REVIEWS.map((r) => (
            <li key={r.name} className="gx-review">
              <div className="gx-review__photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.photo} alt="" />
              </div>
              <div>
                <blockquote>{r.quote}</blockquote>
                <footer>
                  <strong>{r.name}</strong>
                  <span>{r.role}</span>
                  <span className="gx-stars" aria-label={`${r.stars}.0 rating`}>
                    {Array.from({ length: r.stars }).map((_, i) => (
                      <Star key={i} size={13} fill="currentColor" strokeWidth={0} />
                    ))}
                  </span>
                  {r.href ? (
                    <a href={r.href} target="_blank" rel="noreferrer"><Linkedin size={13} /> LinkedIn</a>
                  ) : null}
                </footer>
              </div>
            </li>
          ))}
          {liveReviews.map((r) => (
            <li key={r.id} className="gx-review">
              <div className="gx-review__photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={initialsAvatar(r.name)} alt="" />
              </div>
              <div>
                <blockquote>{r.quote}</blockquote>
                <footer>
                  <strong>{r.name}</strong>
                  {r.role ? <span>{r.role}</span> : null}
                  <span className="gx-stars" aria-label={`${r.rating}.0 rating`}>
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} size={13} fill="currentColor" strokeWidth={0} />
                    ))}
                  </span>
                </footer>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Lead magnet ── */}
      <LeadMagnet />

      {/* ── Close ── */}
      <section className="gx-close">
        <div className="gx-close__copy">
          <p className="gx-kicker">Get started</p>
          <h2>Bring one problem</h2>
          <p className="gx-close__sub">Thirty minutes. A detection, a cohort, or a look at the platform.</p>
          <div className="gx-close__row">
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--prim sp-btn--lg">
              Book 30 minutes
            </a>
            <Link href="/about" className="sp-btn sp-btn--ghost sp-btn--lg">About PurveX</Link>
          </div>
        </div>
        <HoldCard source="home" />
      </section>

      <style>{HP_CSS}</style>
    </SiteChrome>
  );
}

const HP_CSS = `
/* ═══ Futuristic-glass homepage ═══ */
.gx-eyebrow {
  display: inline-flex; align-items: center; gap: 9px; margin: 0;
  font-family: var(--font-mono); font-size: .72rem; font-weight: 700;
  letter-spacing: .14em; text-transform: uppercase; color: var(--accent-deep);
}
.gx-eyebrow span {
  width: 7px; height: 7px; border-radius: 50%; background: var(--grad-accent);
  box-shadow: 0 0 0 4px rgba(139,124,255,.16), 0 0 14px 2px rgba(139,124,255,.7);
}
.gx-kicker {
  margin: 0 0 26px; font-family: var(--font-mono); font-size: .72rem; font-weight: 700;
  letter-spacing: .14em; text-transform: uppercase; color: var(--accent-deep);
}
.gx-kicker--center { text-align: center }
.gx-stars { display: inline-flex; gap: 2px; color: #f5b544; flex-shrink: 0 }

/* ── Hero ── */
.gx-hero {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  gap: 56px; align-items: center; min-height: calc(100svh - 64px); padding: 20px 0 40px;
}
.gx-hero__copy { animation: gx-up .8s var(--ease) both }
.gx-hero h1 {
  margin: 22px 0 0; font-family: var(--font-display); font-weight: 700;
  font-size: clamp(4.4rem, 8vw, 7.6rem); line-height: .82; letter-spacing: -.06em; color: var(--ink);
}
.gx-hero h1 em {
  font-style: normal;
  background: var(--grad-accent); -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 0 28px rgba(139,124,255,.5));
}
.gx-hero__sub { margin: 26px 0 0; max-width: 38ch; color: var(--ink-soft); font-size: 1.1rem; line-height: 1.6 }
.gx-hero__cta { display: flex; flex-wrap: wrap; gap: 12px; margin: 32px 0 0 }
.gx-hero__trust { display: flex; align-items: center; gap: 10px; margin: 26px 0 0; flex-wrap: wrap }
.gx-hero__trust > span:last-child { font-size: .82rem; color: var(--muted); max-width: 42ch; line-height: 1.45 }

/* ── Hero console ── */
.gx-console {
  position: relative; border-radius: 18px; overflow: hidden;
  background: var(--glass); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border);
  box-shadow: var(--highlight), var(--shadow-lg);
  animation: gx-float-in 1s var(--ease) both;
}
.gx-console::before {
  content: ""; position: absolute; inset: 0; border-radius: 18px; padding: 1px; pointer-events: none;
  background: var(--grad-border);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
}
.gx-console__bar {
  display: flex; align-items: center; gap: 7px; padding: 13px 18px;
  border-bottom: 1px solid var(--border); background: rgba(255,255,255,.03);
}
.gx-dot { width: 10px; height: 10px; border-radius: 50%; background: rgba(255,255,255,.18) }
.gx-dot:nth-child(1) { background: #ff5f57 } .gx-dot:nth-child(2) { background: #febc2e } .gx-dot:nth-child(3) { background: #28c840 }
.gx-console__bar em {
  margin-left: 10px; font-family: var(--font-mono); font-style: normal; font-size: .7rem;
  letter-spacing: .08em; color: var(--muted);
}
.gx-live {
  margin-left: auto; display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-mono); font-size: .62rem; font-weight: 700; letter-spacing: .12em; color: var(--accent-deep);
}
.gx-live i { width: 7px; height: 7px; border-radius: 50%; background: var(--glow); box-shadow: 0 0 10px 1px var(--glow); animation: gx-pulse 1.8s ease-out infinite }
.gx-console__body { display: grid; grid-template-columns: 1.15fr .85fr; gap: 0 }
@media (max-width: 1040px) { .gx-console__body { grid-template-columns: 1fr } }

.gx-ticket { padding: 22px 22px 24px }
.gx-ticket header {
  display: flex; align-items: center; gap: 10px;
  font-family: var(--font-mono); font-size: .64rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase;
}
.gx-ticket header span:first-child { color: var(--accent-deep); margin-right: auto }
.gx-ticket header span[data-sev] { padding: 3px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-deep) }
.gx-ticket header span[data-sev="Crit"] { background: rgba(255,95,87,.16); color: #ff8f88 }
.gx-ticket h3 { margin: 16px 0 0; font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; letter-spacing: -.03em; color: var(--ink) }
.gx-ticket dl {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px;
  margin: 18px 0 0; padding: 16px 0 0; border-top: 1px solid var(--border);
}
.gx-ticket dt { margin: 0; font-family: var(--font-mono); font-size: .56rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--muted) }
.gx-ticket dd { margin: 4px 0 0; font-family: var(--font-mono); font-size: .8rem; font-weight: 650; color: var(--ink); word-break: break-word }
.gx-ticket__ask {
  margin: 18px 0 0; padding: 12px 14px; border-radius: 10px;
  background: rgba(139,124,255,.1); border: 1px solid rgba(139,124,255,.22);
  color: var(--accent-deep); font-size: .82rem; font-weight: 600; line-height: 1.45;
}

.gx-feed { border-left: 1px solid var(--border); padding: 22px 0 22px 0; min-width: 0 }
@media (max-width: 1040px) { .gx-feed { border-left: 0; border-top: 1px solid var(--border) } }
.gx-feed__label {
  margin: 0 0 12px; padding: 0 20px; font-family: var(--font-mono); font-size: .58rem; font-weight: 700;
  letter-spacing: .12em; text-transform: uppercase; color: var(--muted);
}
.gx-feed__window { height: 268px; overflow: hidden; mask-image: linear-gradient(180deg, transparent, #000 12%, #000 86%, transparent) }
@media (max-width: 1040px) { .gx-feed__window { height: 150px } }
.gx-feed__track { display: flex; flex-direction: column; animation: gx-scroll 26s linear infinite }
.gx-feed__row {
  display: grid; grid-template-columns: 18px auto 1fr auto; align-items: center; gap: 10px;
  padding: 9px 20px; font-family: var(--font-mono); font-size: .7rem; color: var(--ink-soft);
  border-bottom: 1px solid rgba(255,255,255,.05);
}
.gx-feed__row svg { color: var(--accent-deep) }
.gx-feed__row b { color: var(--accent-deep); font-weight: 700 }
.gx-feed__row i { font-style: normal; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.gx-feed__row em {
  font-style: normal; font-size: .54rem; font-weight: 700; letter-spacing: .06em; padding: 2px 6px; border-radius: 999px;
  background: var(--accent-soft); color: var(--accent-deep);
}
.gx-feed__row em[data-sev="Crit"] { background: rgba(255,95,87,.16); color: #ff8f88 }
.gx-feed__row em[data-sev="Med"] { background: rgba(255,255,255,.08); color: var(--muted) }

/* ── Trust band ── */
.gx-proof {
  display: grid; grid-template-columns: repeat(3, 1fr);
  border-radius: 14px; overflow: hidden; margin-top: 8px;
  background: var(--glass); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border);
}
.gx-proof__item {
  display: flex; align-items: center; gap: 11px; padding: 20px 26px;
  font-size: .92rem; font-weight: 600; letter-spacing: -.01em; color: var(--ink);
}
.gx-proof__item + .gx-proof__item { border-left: 1px solid var(--border) }
.gx-proof__item svg { color: var(--glow); flex-shrink: 0; filter: drop-shadow(0 0 6px rgba(95,217,255,.6)) }
@media (max-width: 720px) {
  .gx-proof { grid-template-columns: 1fr }
  .gx-proof__item + .gx-proof__item { border-left: 0; border-top: 1px solid var(--border) }
}

/* ── Section rhythm ── */
.gx-sec { padding-top: 128px }

/* ── Offers ── */
.gx-offers { display: grid; grid-template-columns: repeat(2, 1fr); gap: 22px }
.gx-offer {
  position: relative; display: flex; flex-direction: column; min-height: 320px; padding: 32px 30px 28px;
  border-radius: 16px; color: inherit; text-decoration: none; overflow: hidden;
  background: var(--glass); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border);
  box-shadow: var(--highlight), var(--shadow-md);
  transition: transform .4s var(--ease), border-color .4s var(--ease), box-shadow .4s var(--ease);
}
.gx-offer::after {
  content: ""; position: absolute; inset: 0; border-radius: 16px; opacity: 0; pointer-events: none;
  background: radial-gradient(120% 80% at 0% 0%, rgba(139,124,255,.16), transparent 55%);
  transition: opacity .4s var(--ease);
}
.gx-offer:hover { transform: translateY(-6px); border-color: rgba(139,124,255,.5); box-shadow: var(--highlight), var(--shadow-lg) }
.gx-offer:hover::after { opacity: 1 }
.gx-offer__icon {
  display: inline-flex; align-items: center; justify-content: center; width: 50px; height: 50px; border-radius: 13px;
  background: rgba(139,124,255,.14); border: 1px solid rgba(139,124,255,.3); color: var(--accent-deep);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.1); margin-bottom: 20px;
}
.gx-offer__label {
  font-family: var(--font-mono); font-size: .66rem; font-weight: 700; letter-spacing: .1em;
  text-transform: uppercase; color: var(--accent-deep);
}
.gx-offer strong {
  display: block; margin-top: 10px; max-width: 15ch; font-family: var(--font-display); font-weight: 700;
  font-size: clamp(1.7rem, 2.6vw, 2.3rem); line-height: .96; letter-spacing: -.04em; color: var(--ink);
}
.gx-offer p { margin: 14px 0 0; max-width: 40ch; color: var(--ink-soft); font-size: .96rem; line-height: 1.5 }
.gx-offer small { display: block; margin-top: 16px; font-size: .82rem; font-weight: 600; color: var(--muted) }
.gx-offer em {
  position: relative; margin-top: auto; padding-top: 20px; font-style: normal; font-family: var(--font-display);
  font-weight: 700; color: var(--accent-deep); width: fit-content;
}
@media (max-width: 860px) { .gx-offers { grid-template-columns: 1fr } .gx-offer { min-height: 0 } }

/* ── Why ── */
.gx-why {
  display: grid; grid-template-columns: 1fr 1fr; border-radius: 16px; overflow: hidden;
  background: var(--glass); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border); box-shadow: var(--highlight), var(--shadow-md);
}
.gx-why__cell { padding: 32px 34px 30px }
.gx-why__cell + .gx-why__cell { border-left: 1px solid var(--border) }
.gx-why__cell header { display: flex; align-items: baseline; gap: 12px }
.gx-why__cell header i {
  font-style: normal; font-family: var(--font-display); font-weight: 700; font-size: 1.4rem; line-height: 1;
  letter-spacing: -.04em;
  background: var(--grad-accent); -webkit-background-clip: text; background-clip: text; color: transparent;
}
.gx-why__cell header span {
  font-family: var(--font-mono); font-size: .66rem; font-weight: 700; letter-spacing: .1em;
  text-transform: uppercase; color: var(--accent-deep);
}
.gx-why__cell p { margin: 16px 0 0; max-width: 32ch; color: var(--ink); font-size: 1.16rem; line-height: 1.4; letter-spacing: -.015em }
.gx-why__close {
  grid-column: 1 / -1; margin: 0; padding: 22px 34px 24px;
  border-top: 1px solid var(--border); background: rgba(255,255,255,.02);
  font-size: 1.16rem; line-height: 1.4; letter-spacing: -.015em; color: var(--ink-soft);
}
.gx-why__close em {
  font-style: normal;
  background: var(--grad-accent); -webkit-background-clip: text; background-clip: text; color: transparent;
}
.gx-why__paths { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px }
.gx-why__paths .sp-btn { min-width: 200px }
@media (max-width: 720px) {
  .gx-why { grid-template-columns: 1fr }
  .gx-why__cell + .gx-why__cell { border-left: 0; border-top: 1px solid var(--border) }
  .gx-why__paths .sp-btn { width: 100%; min-width: 0 }
}

/* ── Reviews ── */
.gx-reviews { list-style: none; margin: 0 auto; padding: 0; display: grid; grid-template-columns: minmax(0, 820px); justify-content: center; gap: 16px }
.gx-review {
  display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 8px 24px; align-items: center;
  padding: 24px 28px 24px 24px; border-radius: 16px;
  background: var(--glass); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border); box-shadow: var(--highlight), var(--shadow-md);
  transition: transform .35s var(--ease), border-color .35s var(--ease);
}
.gx-review:hover { transform: translateY(-4px); border-color: rgba(139,124,255,.45) }
.gx-review__photo {
  width: 104px; height: 128px; overflow: hidden; border-radius: 12px; background: rgba(255,255,255,.05);
  border: 1px solid var(--border);
}
.gx-review__photo img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 16% }
.gx-review blockquote { margin: 0; font-size: 1.08rem; line-height: 1.55; color: var(--ink) }
.gx-review mark { background: linear-gradient(transparent 60%, rgba(139,124,255,.42) 60%); color: inherit; padding: 0 1px }
.gx-review footer { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; margin-top: 16px }
.gx-review strong { font-family: var(--font-display); font-size: 1rem; font-weight: 700; letter-spacing: -.02em; color: var(--ink) }
.gx-review footer > span { color: var(--muted); font-size: .78rem; line-height: 1.35 }
.gx-review a { display: inline-flex; align-items: center; gap: 5px; color: var(--accent-deep); font-size: .78rem; font-weight: 650; text-decoration: none }
.gx-review a:hover { color: #fff }
@media (max-width: 680px) {
  .gx-reviews { grid-template-columns: 1fr }
  .gx-review { grid-template-columns: 1fr; padding: 20px }
  .gx-review__photo { width: 72px; height: 72px; border-radius: 50% }
}

/* ── Close ── */
.gx-close {
  display: grid; grid-template-columns: 1.1fr .9fr; gap: 40px; align-items: center;
  padding-top: 128px;
}
.gx-close h2 { margin: 14px 0 0; font-family: var(--font-display); font-size: clamp(2rem, 3.6vw, 2.9rem); font-weight: 700; letter-spacing: -.035em; line-height: 1.05; color: var(--ink) }
.gx-close__sub { margin: 14px 0 0; max-width: 36ch; color: var(--ink-soft); font-size: 1.04rem; line-height: 1.5 }
.gx-close__row { margin-top: 28px; display: flex; flex-wrap: wrap; gap: 14px }
@media (max-width: 860px) { .gx-close { grid-template-columns: 1fr; gap: 32px } }

/* ── Dark-glass overrides for shared sub-components ── */
.sp--dark .lm { padding: 128px 0 0 }
.sp--dark .lm__inner {
  border: 1px solid var(--border); border-left: 1px solid var(--border); border-radius: 16px;
  background: var(--glass); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  box-shadow: var(--highlight), var(--shadow-md);
}
.sp--dark .lm__kicker { color: var(--accent-deep) }
.sp--dark .lm__title { color: var(--ink) }
.sp--dark .lm__lead { color: var(--ink-soft) }
.sp--dark .lm__field { background: rgba(255,255,255,.04); border: 1px solid var(--border); color: var(--ink) }
.sp--dark .lm__field::placeholder { color: var(--muted-dim) }
.sp--dark .lm__field:focus { border-color: var(--accent) }
.sp--dark .lm__btn { background: var(--grad-accent); color: #0a0817; font-weight: 700 }
.sp--dark .lm__done p { color: var(--ink) }
.sp--dark .lm__note { color: var(--muted) }

.sp--dark .hold {
  border-radius: 16px; border: 1px solid var(--border); border-left: 1px solid var(--border);
  background: var(--glass); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  box-shadow: var(--highlight), var(--shadow-md);
}
.sp--dark .hold header { color: var(--accent-deep) }
.sp--dark .hold header span:last-child { background: var(--accent-soft); border-radius: 999px }
.sp--dark .hold strong { color: var(--ink) }
.sp--dark .hold label { color: var(--muted) }
.sp--dark .hold input, .sp--dark .hold textarea { color: var(--ink); border-bottom-color: var(--border-strong) }
.sp--dark .hold input:focus, .sp--dark .hold textarea:focus { border-bottom-color: var(--accent) }

/* ── Motion ── */
@keyframes gx-up { from { opacity: 0; transform: translateY(20px) } to { opacity: 1; transform: none } }
@keyframes gx-float-in { from { opacity: 0; transform: translateY(26px) scale(.98) } to { opacity: 1; transform: none } }
@keyframes gx-scroll { from { transform: translateY(0) } to { transform: translateY(-50%) } }
@keyframes gx-pulse {
  0% { box-shadow: 0 0 0 0 rgba(95,217,255,.5) }
  70% { box-shadow: 0 0 0 7px rgba(95,217,255,0) }
  100% { box-shadow: 0 0 0 0 rgba(95,217,255,0) }
}
@media (prefers-reduced-motion: reduce) {
  .gx-hero__copy, .gx-console { animation: none }
  .gx-feed__track { animation: none }
  .gx-live i { animation: none }
  .gx-offer:hover, .gx-review:hover { transform: none }
}

/* ── Responsive ── */
@media (max-width: 1040px) {
  .gx-hero { grid-template-columns: 1fr; gap: 40px; min-height: 0; padding-top: 8px }
  .gx-hero h1 { font-size: clamp(3.4rem, 15vw, 5.6rem) }
}
@media (max-width: 680px) {
  .gx-sec, .gx-close { padding-top: 84px }
  .gx-hero__cta .sp-btn { width: 100% }
  .gx-hero__cta { flex-direction: column }
}
`;
