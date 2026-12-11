"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowRight, ArrowUpRight, Award, Camera, Check, Clock, Crown, Hash,
  Inbox, Linkedin, LifeBuoy, Radar, Search, ShieldCheck, SlidersHorizontal, Sparkles,
  Star, UserX, Wrench,
} from "lucide-react";
import { BOOKING_URL, SiteChrome } from "./chrome";
import { HoldCard } from "./hold-card";
import { LeadMagnet } from "./lead-magnet";
import { PortalVideo } from "./portal-video";
import { initialsAvatar } from "@/lib/initials-avatar";

type LiveReview = { id: string; name: string; role: string | null; rating: number; quote: string };

/* ── Shift-desk showcase: a faithful, static replica of the real PurveX portal
   SOC console (components/academy/shift-console.tsx). Pure-black, square, hairline
   borders, #9a8cff accent — the actual product, not a stand-in. Decorative. ── */
const QUEUE = [
  { no: "INC-2104", sev: "Critical", title: "Account added to Domain Admins", from: "Automated detection", Icon: Crown, state: "new", age: "20s" },
  { no: "INC-2103", sev: "High", title: "Disabled account used", from: "Automated detection", Icon: UserX, state: "working", age: "2m" },
  { no: "INC-2102", sev: "High", title: "After-hours share copy", from: "M. Chen, Finance", Icon: Inbox, state: "solved", age: "6m" },
  { no: "INC-2101", sev: "Routine", title: "Password reset request", from: "D. Reyes, Sales", Icon: Clock, state: "solved", age: "11m" },
] as const;

const LIFECYCLE = ["New", "Investigating", "Submitted", "Closed"] as const;
const STEP_COUNT = 4; // each incident has four response steps

const INCIDENTS = {
  "INC-2104": {
    sev: "Critical", pr: "is-p1", KindIcon: Crown, arrived: "20s ago",
    title: "Account added to Domain Admins",
    body: (<>A help desk account added <b>j.patel</b> to Domain Admins on DC01. No change ticket is on file.</>),
    why: ["Domain Admins can reach every system in the forest", "The change has no approval behind it"],
    attack: ["T1098", "Account Manipulation"],
    steps: [
      { t: "Investigate", d: "Read the alert and what your lab's logs show." },
      { t: "Confirm the change", d: "Check that j.patel is really in Domain Admins on DC01, and whether any ticket approved it." },
      { t: "Make the call", d: "A privileged group change with no approval. What do you do?" },
      { t: "Closing note", d: "Write what you found and the call you made, with the evidence behind it." },
    ],
    choices: [
      "Escalate, an unapproved Domain Admins change",
      "Close it, help desk changes are routine",
      "Leave it open and watch the account",
    ],
    correct: 0,
    hint: "Someone landed in Domain Admins with no approval ticket. You treat that as a real incident and escalate. You don't close it.",
  },
  "INC-2103": {
    sev: "High", pr: "is-p2", KindIcon: UserX, arrived: "2m ago",
    title: "Disabled account used",
    body: (<>A sign-in succeeded on <b>svc-backup</b>, an account disabled three weeks ago. The source host is DC02.</>),
    why: ["A disabled account should never authenticate", "Re-enabled with no ticket points to misuse"],
    attack: ["T1078", "Valid Accounts"],
    steps: [
      { t: "Investigate", d: "Read the alert and what your lab's logs show." },
      { t: "Confirm the change", d: "Check whether svc-backup was re-enabled, and find when it flipped." },
      { t: "Make the call", d: "A disabled account just authenticated. What do you do?" },
      { t: "Closing note", d: "Write what you found and the call you made, with the evidence behind it." },
    ],
    choices: [
      "Escalate, a disabled account shouldn't authenticate",
      "Close it, probably a scheduled job",
      "Re-disable it and move on",
    ],
    correct: 0,
    hint: "A disabled account that suddenly signs in is a red flag. Escalate it. Quietly re-disabling would hide a possible compromise.",
  },
} as const;

type IncKey = keyof typeof INCIDENTS;

function ShiftShowcase() {
  const [left, setLeft] = useState(24 * 60 + 18);
  const [sel, setSel] = useState<IncKey>("INC-2104"); // which incident is open
  const [step, setStep] = useState(1); // response steps worked
  const [auto, setAuto] = useState(true); // auto-play until the visitor takes over
  const [nudge, setNudge] = useState(false); // "your turn" cue once the demo rests
  const [pick, setPick] = useState<number | null>(null); // the visitor's guessed answer
  const [checking, setChecking] = useState(false); // "reading your live lab" verify state
  const [result, setResult] = useState<"" | "pass" | "miss" | "pick">(""); // what the check returned
  const checkTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setLeft((s) => (s > 0 ? s - 1 : s)), 1000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (!auto) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    let i = 1;
    let timer = 0;
    const tick = () => {
      if (!alive) return;
      setStep(i);
      // Walk through the response once, then rest at the start and hand the
      // desk to the visitor — no perpetual looping motion.
      if (i >= STEP_COUNT) {
        // demo the check passing, then reset and hand the desk to the visitor
        setPick(INCIDENTS[sel].correct);
        setResult("pass");
        timer = window.setTimeout(() => {
          if (alive) { setStep(1); setPick(null); setResult(""); setAuto(false); setNudge(true); }
        }, 2600);
        return;
      }
      i += 1;
      timer = window.setTimeout(tick, 1500);
    };
    timer = window.setTimeout(tick, 1800);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [auto, sel]);
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const lcNow = step >= STEP_COUNT ? 2 : 1; // Submitted when the case is done, else Investigating
  const inc = INCIDENTS[sel];
  const reset = () => { window.clearTimeout(checkTimer.current); setChecking(false); setNudge(false); };
  const pickIncident = (no: IncKey) => { reset(); setSel(no); setStep(1); setAuto(true); setPick(null); setResult(""); };
  const workTo = (i: number) => { reset(); setStep(i + 1); setAuto(false); };
  const choose = (i: number) => { reset(); setPick(i); setResult(""); setAuto(false); };
  const submit = () => {
    reset();
    setAuto(false);
    if (pick === null) { setResult("pick"); return; }
    // The check "reads your live lab" — show it verifying, then return the result.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const grade = () => {
      setChecking(false);
      if (pick === inc.correct) { setResult("pass"); setStep(STEP_COUNT); }
      else { setResult("miss"); }
    };
    setResult("");
    if (reduce) { grade(); return; }
    setChecking(true);
    checkTimer.current = window.setTimeout(grade, 1000);
  };

  return (
    <div className="sb" role="group" aria-label="Interactive PurveX shift desk demo">
      {/* top bar */}
      <header className="sb-bar">
        <div className="sb-bar__id">
          <span className="sb-live"><i /> On shift</span>
          <div className="sb-bar__name">
            <strong>Night shift · PurveX Financial</strong>
            <span>Tier 1 desk · Level 3</span>
          </div>
        </div>
        <div className="sb-board">
          <span className="sb-cell is-p1"><b>1</b><small>Critical</small></span>
          <span className="sb-cell is-p2"><b>2</b><small>High</small></span>
          <span className="sb-cell is-p3"><b>1</b><small>Routine</small></span>
          <span className="sb-cell is-closed"><b>4<em>/8</em></b><small>closed</small></span>
        </div>
        <div className="sb-bar__end">
          <span className="sb-timer"><small>Shift ends in</small><b>{clock}</b></span>
        </div>
      </header>

      <div className="sb-body">
        {/* queue rail */}
        <aside className="sb-rail">
          <div className="sb-tabs"><span className="is-on"><Inbox size={14} /> Queue <b>2</b></span><span>Inbox</span></div>
          <p className="sb-group">Open <b>2</b></p>
          <ul className="sb-list">
            {QUEUE.filter((q) => q.state !== "solved").map((q, idx) => (
              <li key={q.no} className={`sb-li is-${q.sev.toLowerCase()}${sel === q.no ? " is-sel" : ""}${nudge && q.no !== sel ? " sb-li--nudge" : ""} ${idx === 0 ? "sb-li--arrive1" : "sb-li--arrive2"}`}>
                <button type="button" className="sb-li__hit" aria-pressed={sel === q.no} aria-label={`Open ${q.no}: ${q.title}`} onClick={() => pickIncident(q.no as IncKey)}>
                  <span className="sb-li__top">
                    <span className="sb-li__sev">{q.sev}</span>
                    <q.Icon size={13} />
                    <span className="sb-li__no">{q.no}</span>
                    <span className="sb-li__state">{q.state === "new" ? <><i /> New · {q.age}</> : q.age}</span>
                  </span>
                  <span className="sb-li__title">{q.title}</span>
                  <span className="sb-li__from">{q.from}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* incident detail */}
        <main className="sb-main">
          <div className="sb-meta">
            <span className={`sb-pri ${inc.pr}`}>{inc.sev}</span>
            <span className="sb-chip sb-chip--mono"><Hash size={12} /> {sel}</span>
            <span className="sb-chip"><Clock size={13} /> Arrived {inc.arrived}</span>
          </div>
          <h3 className="sb-title">{inc.title}</h3>
          <ol className="sb-life">
            {LIFECYCLE.map((l, i) => (
              <li key={l} className={i < lcNow ? "is-done" : i === lcNow ? "is-now" : ""}>
                <i>{i < lcNow ? <Check size={11} /> : null}</i>{l}
              </li>
            ))}
          </ol>
          <section className="sb-panel">
            <header>
              <span className="sb-avatar is-alert"><Radar size={14} /></span>
              <span className="sb-who"><strong>Automated detection</strong><span>Monitoring</span></span>
              <span className="sb-k">Alert</span>
            </header>
            <p>{inc.body}</p>
          </section>
          <div className="sb-pair">
            <section className="sb-panel sb-panel--why">
              <span className="sb-k">Why it matters</span>
              <ul className="sb-why">{inc.why.map((w) => <li key={w}>{w}</li>)}</ul>
            </section>
            <span className="sb-attack">
              <span className="sb-k">MITRE ATT&amp;CK</span>
              <strong>{inc.attack[0]}</strong>
              <span>{inc.attack[1]}</span>
              <ArrowUpRight size={14} className="sb-attack__out" />
            </span>
          </div>
          <section className={`sb-decide${nudge ? " is-nudge" : ""}`}>
            <span className="sb-k">Your call</span>
            <p className="sb-decide__q">{inc.steps[2].d}</p>
            <div className="sb-decide__opts">
              {inc.choices.map((c, i) => {
                const chosen = pick === i;
                let cls = "";
                if (chosen) cls = result === "pass" ? "is-right" : result === "miss" ? "is-wrong" : "is-pick";
                else if (result === "miss" && i === inc.correct) cls = "is-right";
                return (
                  <button key={c} type="button" className={`sb-opt ${cls}`} aria-pressed={chosen} onClick={() => choose(i)}>
                    <span className="sb-opt__mark" aria-hidden />{c}
                  </button>
                );
              })}
            </div>
            <div className="sb-decide__foot">
              <button type="button" className={`sb-submit${step >= STEP_COUNT ? " is-ready" : ""}`} onClick={submit} disabled={checking}>
                {checking ? <><span className="sb-spin sb-spin--light" aria-hidden /> Checking…</> : <><Check size={15} /> Submit and check</>}
              </button>
              {checking && <p className="sb-answer__msg is-check"><span className="sb-spin" aria-hidden /> Checking your live lab…</p>}
              {!checking && result === "pass" && <p className="sb-answer__msg is-ok"><Check size={13} /> Passed. Graded against your live lab</p>}
              {!checking && result === "miss" && <p className="sb-answer__msg is-no">Not quite. {inc.hint}</p>}
              {!checking && result === "pick" && <p className="sb-answer__msg is-hint">Make your call, then submit</p>}
            </div>
          </section>
        </main>

        {/* response rail */}
        <aside className={`sb-resp${nudge ? " is-nudge" : ""}`}>
          <p className="sb-k">Your response</p>
          {nudge && <p className="sb-nudge"><LifeBuoy size={13} /> Your turn. Work a step, or open the other alert</p>}
          <ol className="sb-steps">
            {inc.steps.map((s, i) => {
              const done = i < step;
              const now = i === step && step < STEP_COUNT;
              return (
                <li key={s.t} className={`${done ? "is-done" : ""}${now ? " is-now" : ""}`}>
                  <button type="button" className="sb-step__hit" aria-pressed={done} onClick={() => workTo(i)}>
                    <span className="sb-step__n">{done ? <Check size={13} /> : i + 1}</span>
                    <span className="sb-step__body"><strong>{s.t}</strong><span>{s.d}</span></span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="sb-tools">
            <span className="sb-tool"><LifeBuoy size={13} /> Think it through</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

const STEPS = [
  { n: "01", t: "Learn your environment", d: "Stand up your own Active Directory domain and get to know what you defend: its users, machines, and logs", tag: "Your live AD lab", Icon: Radar },
  { n: "02", t: "Clear the weekly challenge", d: "Investigate a fresh alert pulled from your own Security log, and work a new case at The Desk every day", tag: "Weekly challenge", Icon: Search },
  { n: "03", t: "Harden the real configs", d: "Lock the domain down for real: Group Policy, access, and hardening that a check reads live, never multiple-choice", tag: "Real configurations", Icon: Wrench },
  { n: "04", t: "Build your portfolio", d: "Capture screenshots and screen recordings of the work into a portfolio employers can actually watch", tag: "Screenshots & video", Icon: Camera },
];

const PROOF = [
  { t: "Graded by your live network", d: "Close a ticket and a check reads your real domain. Nothing passes on a guess or a screenshot", Icon: Activity },
  { t: "The real Windows configs", d: "Group Policy, access control, and account hardening: the actual settings a SOC runs on, built by hand", Icon: SlidersHorizontal },
  { t: "An AI coach, not an answer key", d: "It asks the questions a senior analyst would, guiding you to the fix instead of handing it over", Icon: Sparkles },
  { t: "A resume made of proof", d: "Six tracked job skills, a rank that only climbs, and resume lines drawn from cases you actually closed", Icon: Award },
];

const OFFERS = [
  {
    label: "Training",
    title: "Get job-ready, and prove it",
    body: "See the full curriculum and formats, from a single self-paced track to a guided cohort for your whole class.",
    who: "For students, schools, and employers",
    cta: "Explore training",
    href: "/cybersecurity-training",
  },
];

// Small custom illustration for the training offer card -- a domain tree being
// investigated, in place of a generic icon-in-a-box.
function OfferArtTraining() {
  // Your live AD domain, mapped as a tree: one endpoint under investigation
  // (the pulsing node), one already cleared (the green check).
  return (
    <svg className="pz-offer__art" viewBox="0 0 180 110" fill="none" aria-hidden>
      {/* spine from the domain down to the bus, then a drop to each endpoint */}
      <path className="pz-art__line" d="M90 30 V46 M26 58 H154 M90 46 V58 M26 58 V72 M74 58 V72 M110 58 V72 M154 58 V72"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      {/* root domain controller */}
      <rect x="64" y="10" width="52" height="20" rx="3" className="pz-art__node pz-art__node--root" />
      <circle cx="74" cy="20" r="3.4" fill="currentColor" opacity=".5" />
      <rect x="82" y="15" width="26" height="2.6" rx="1.3" fill="currentColor" opacity=".32" />
      <rect x="82" y="22" width="18" height="2.6" rx="1.3" fill="currentColor" opacity=".32" />
      {/* endpoints hanging off the bus */}
      <rect x="14" y="72" width="24" height="18" rx="3" className="pz-art__node" />
      {/* under investigation — pulsing highlight ring */}
      <rect x="58" y="68" width="32" height="26" rx="4" className="pz-art__ring" />
      <rect x="62" y="72" width="24" height="18" rx="3" className="pz-art__node pz-art__node--live" />
      <rect x="98" y="72" width="24" height="18" rx="3" className="pz-art__node" />
      {/* cleared */}
      <rect x="142" y="72" width="24" height="18" rx="3" className="pz-art__node pz-art__node--done" />
      <path d="M149 81 l3.6 3.6 l7 -7" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
// A constellation standing in for "the directory" behind the hero: two wings
// of the forest, a thin arc over the headline, packets on the real paths.
function HeroBackdrop() {
  const n = [
    { x: 70, y: 268, r: 4.5 }, { x: 148, y: 176, r: 6.5 }, { x: 88, y: 86, r: 3.8 },
    { x: 232, y: 108, r: 7 }, { x: 258, y: 248, r: 5 }, { x: 36, y: 158, r: 3.2 },
    { x: 318, y: 42, r: 3.8 }, { x: 188, y: 318, r: 3.6 }, { x: 328, y: 186, r: 5.5 },
    { x: 1134, y: 88, r: 4.8 }, { x: 1038, y: 152, r: 7 }, { x: 1118, y: 256, r: 5 },
    { x: 958, y: 68, r: 3.8 }, { x: 978, y: 238, r: 6 }, { x: 1162, y: 176, r: 3.2 },
    { x: 888, y: 304, r: 3.8 }, { x: 1064, y: 38, r: 3.6 }, { x: 872, y: 156, r: 5.5 },
    { x: 418, y: 48, r: 3.8 }, { x: 560, y: 24, r: 5 }, { x: 708, y: 46, r: 3.8 },
    { x: 632, y: 104, r: 3.2 }, { x: 358, y: 338, r: 3.8 }, { x: 498, y: 384, r: 3.2 },
    { x: 704, y: 334, r: 3.6 }, { x: 826, y: 362, r: 4 },
  ] as const;
  const mesh: [number, number][] = [
    [0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 8], [4, 7], [7, 22],
    [9, 10], [9, 16], [10, 11], [10, 12], [10, 17], [11, 14], [12, 16], [13, 15],
    [13, 17], [15, 25], [18, 6], [18, 19], [19, 20], [20, 12], [22, 23], [23, 24],
    [24, 25],
  ];
  const left = "M36 158 L148 176 L232 108 L328 186 L418 48 L560 24";
  const right = "M1134 88 L1038 152 L872 156 L708 46 L560 24";
  return (
    <svg className="pz-hero__bg" viewBox="0 0 1200 420" fill="none" aria-hidden>
      <g className="pz-bg__mesh" stroke="currentColor">
        {mesh.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={n[a].x} y1={n[a].y} x2={n[b].x} y2={n[b].y} />
        ))}
      </g>
      <g className="pz-bg__line" stroke="currentColor">
        <path d={left} />
        <path d={right} />
      </g>
      <circle className="pz-bg__packet" r="2.2" fill="currentColor">
        <animateMotion dur="8s" repeatCount="indefinite" path={left} />
      </circle>
      <circle className="pz-bg__packet" r="2" fill="currentColor">
        <animateMotion dur="9.5s" begin="1.6s" repeatCount="indefinite" path={right} />
      </circle>
      <g className="pz-bg__halos" fill="currentColor">
        {n.filter((p) => p.r >= 4.8).map((p) => (
          <circle key={`${p.x}-${p.y}-h`} cx={p.x} cy={p.y} r={p.r * 3.6} />
        ))}
      </g>
      <g className="pz-bg__nodes" fill="currentColor">
        {n.map((p, i) => (
          <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={p.r} style={{ ["--d" as string]: `${(i % 10) * 0.38}s` }} />
        ))}
      </g>
    </svg>
  );
}
// A distinct animated line-art motif per proof card: a live trace (pulse), a
// policy splitting into settings (split), the AI coach circling (orbit), and a
// rank that only climbs (climb). All CSS-driven so reduced-motion can stop them.
const PROOF_MOTIF = ["pulse", "split", "orbit", "climb"] as const;
function ProofMotif({ i }: { i: number }) {
  if (i === 0) {
    // pulse — a live heartbeat trace sweeping across the readout
    const d = "M4 32 H30 l5 -20 l7 32 l6 -26 l5 14 H116";
    return (
      <svg className="pz-mviz" viewBox="0 0 120 48" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
        <path className="pz-mviz__ghost" d={d} stroke="currentColor" />
        <path className="pz-mviz__trace" d={d} stroke="currentColor" />
      </svg>
    );
  }
  if (i === 1) {
    // split — one policy branching into the real settings it writes
    return (
      <svg className="pz-mviz" viewBox="0 0 120 48" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
        <g className="pz-mviz__ghost" stroke="currentColor">
          <path d="M4 24 H46" /><path d="M46 24 L110 9" /><path d="M46 24 L110 24" /><path d="M46 24 L110 39" />
        </g>
        <path className="pz-mviz__trace pz-mviz__trace--trunk" d="M4 24 H46" stroke="currentColor" />
        <g className="pz-mviz__branches" stroke="currentColor">
          <path d="M46 24 L110 9" /><path d="M46 24 L110 24" /><path d="M46 24 L110 39" />
        </g>
        <g className="pz-mviz__nodes" fill="currentColor">
          <rect x="106" y="5" width="8" height="8" rx="1.6" />
          <rect x="106" y="20" width="8" height="8" rx="1.6" />
          <rect x="106" y="35" width="8" height="8" rx="1.6" />
        </g>
      </svg>
    );
  }
  if (i === 2) {
    // orbit — the AI coach circling the problem, guiding, not answering
    return (
      <svg className="pz-mviz" viewBox="0 0 120 48" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
        <circle className="pz-mviz__ghost" cx="60" cy="24" r="15" stroke="currentColor" strokeWidth="2" />
        <circle className="pz-mviz__dot" cx="60" cy="24" r="3" fill="currentColor" />
        <g className="pz-mviz__orbit">
          <line x1="60" y1="24" x2="60" y2="9" stroke="currentColor" strokeWidth="1.4" opacity=".4" />
          <circle className="pz-mviz__dot" cx="60" cy="9" r="3.6" fill="currentColor" />
        </g>
        <g className="pz-mviz__orbit pz-mviz__orbit--rev">
          <circle className="pz-mviz__dot" cx="60" cy="39" r="2.4" fill="currentColor" opacity=".7" />
        </g>
      </svg>
    );
  }
  // climb — a rank that only climbs, over rising bars
  const d = "M4 40 L24 26 L42 32 L62 16 L80 22 L100 8 L116 12";
  return (
    <svg className="pz-mviz" viewBox="0 0 120 48" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet">
      <g className="pz-mviz__bars" fill="currentColor">
        <rect x="12" y="36" width="5" height="8" rx="1" />
        <rect x="40" y="30" width="5" height="14" rx="1" />
        <rect x="68" y="22" width="5" height="22" rx="1" />
        <rect x="96" y="12" width="5" height="32" rx="1" />
      </g>
      <path className="pz-mviz__ghost" d={d} stroke="currentColor" />
      <path className="pz-mviz__trace" d={d} stroke="currentColor" />
      <circle className="pz-mviz__pulse" cx="100" cy="8" r="3.6" fill="currentColor" />
    </svg>
  );
}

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

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "Do I need experience to start?",
    a: "None is required. You begin by standing up your own Active Directory environment, learning the systems you will defend, and then working real cases that increase in difficulty as you progress. The curriculum is designed for people entering the field, not for those already working in it.",
  },
  {
    q: "What do employers actually see?",
    a: "A Proof Profile they can review directly. It includes screen recordings and screenshots of the investigations you resolved on a live domain, the six Tier 1 skills you have demonstrated, and a rank that reflects your progress. It shows what you can do, rather than certifying that you sat through a course.",
  },
  {
    q: "How is my work graded?",
    a: "Automatically, against your own environment. When you close a ticket, a check inspects your live domain and confirms the change was genuinely made, with the account disabled and the policy applied. Nothing passes on a screenshot or a guess, which is precisely what gives the proof its value.",
  },
  {
    q: "How much does it cost?",
    a: (
      <>
        A free track is available for as long as you need it. The paid plan is $49 per month and adds a cloud
        lab in your browser, a live shift each week, and an AI coach that reviews your work. Schools and teams
        can arrange a guided cohort.{" "}
        <Link href="/cybersecurity-training#pricing">See full pricing</Link>.
      </>
    ),
  },
  {
    q: "Is there always something new to work on?",
    a: "Yes. A new case arrives at The Desk each day, and a more advanced investigation drawn from your own Security log opens each week, with live shifts running alongside. There is always real work to practice on.",
  },
];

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
    <SiteChrome active="home">
      {/* ── Hero ── */}
      <section className="pz-hero">
        <HeroBackdrop />
        <h1>Break in by <em>doing the real work</em></h1>
        <p className="pz-hero__sub">
          Investigate real incidents in your own Active Directory lab, prove every fix, and leave with
          evidence employers can verify.
        </p>
        <div className="pz-hero__cta">
          <Link href="/cybersecurity-training#pricing" className="sp-btn sp-btn--prim sp-btn--lg">Start training</Link>
          <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--ghost sp-btn--lg">Book 30 minutes</a>
        </div>
        <ul className="pz-hero__feats" aria-label="What you get">
          <li><Radar size={15} aria-hidden /> Your own live AD lab</li>
          <li><Clock size={15} aria-hidden /> A new case every day</li>
          <li><ShieldCheck size={15} aria-hidden /> Built for the real SOC job</li>
        </ul>
      </section>

      <section className="pz-stage" aria-label="A look at the PurveX portal">
        <span className="pz-stage__cue" aria-hidden><i /> Inside the real portal, a quick look</span>
        <PortalVideo />
      </section>

      {/* ── Mission glimpse ── */}
      <section className="pz-sec pz-mission" data-r>
        <p className="pz-kicker pz-kicker--center">Why PurveX exists</p>
        <h2 className="pz-h2 pz-h2--center">Prove the defense<br />Train the defender</h2>
        <p className="pz-mission__lead">
          PurveX trains you on live systems doing the real work of a SOC, so your skill is proven on the job,
          not memorized for an exam.
        </p>
        <div className="pz-why">
          <div className="pz-why__card pz-why__card--quiz">
            <div className="pz-why__bar">
              <span className="pz-why__tag">The certificate exam</span>
              <span className="pz-why__meta">Q14 / 60</span>
            </div>
            <div className="pz-why__pad">
              <p className="pz-why__q">Which event ID is a failed sign-in?</p>
              <ul className="pz-why__quiz">
                <li><i />A &nbsp;4624</li>
                <li className="is-pick"><i />B &nbsp;4625</li>
                <li><i />C &nbsp;4648</li>
                <li><i />D &nbsp;4672</li>
              </ul>
              <p className="pz-why__foot">Memorized for the exam. Gone by Monday.</p>
            </div>
          </div>
          <span className="pz-why__vs" aria-hidden>vs</span>
          <div className="pz-why__card pz-why__card--live">
            <div className="pz-why__bar pz-why__bar--term">
              <span className="pz-why__dots" aria-hidden><i /><i /><i /></span>
              <span className="pz-why__tag pz-why__tag--accent"><b className="pz-why__live" aria-hidden />the desk, live</span>
            </div>
            <div className="pz-why__pad">
              <div className="pz-why__screen">
                <div className="pz-why__term">
                  <code><span className="pz-why__p">›</span>open INC-2104<b className="pz-why__sev">critical</b></code>
                  <code className="pz-why__dim">account added to Domain Admins</code>
                  <code><span className="pz-why__p">›</span>contain it, then write the detection<span className="pz-why__cursor" aria-hidden /></code>
                </div>
                <span className="pz-why__pass"><Check size={13} aria-hidden /> Passed. Checked on your live domain</span>
              </div>
              <p className="pz-why__foot">Done for real. Proof you keep.</p>
            </div>
          </div>
        </div>
        <Link href="/about" className="pz-mission__link">Our mission and story <ArrowRight size={15} /></Link>
      </section>

      {/* ── How it works ── */}
      <section className="pz-sec" data-r>
        <p className="pz-kicker pz-kicker--center">How it works</p>
        <h2 className="pz-h2 pz-h2--center">From first lab to portfolio</h2>
        <div className="pz-steps">
          {STEPS.map((s) => (
            <div key={s.n} className="pz-step">
              <div className="pz-step__top">
                <span className={`pz-step__icon${s.n === "01" ? " pz-step__icon--live" : ""}`}><s.Icon size={30} aria-hidden /></span>
                <span className="pz-step__n">{s.n}</span>
              </div>
              <strong>{s.t}</strong>
              <p>{s.d}</p>
              <span className="pz-step__tag"><i />{s.tag}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Offers ── */}
      <section className="pz-sec" id="what-we-offer" data-r>
        <p className="pz-kicker">What we offer</p>
        <h2 className="pz-h2">Training on the real work</h2>
        <Link href={OFFERS[0].href} className="pz-band">
          <div className="pz-band__art"><OfferArtTraining /></div>
          <div className="pz-band__copy">
            <span className="pz-offer__n">{OFFERS[0].label}</span>
            <strong>{OFFERS[0].title}</strong>
            <p>{OFFERS[0].body}</p>
            <small>{OFFERS[0].who}</small>
            <em>{OFFERS[0].cta} <ArrowRight size={15} /></em>
          </div>
        </Link>
      </section>

      {/* ── Proof band ── */}
      <section className="pz-sec pz-provenance" aria-label="What makes PurveX real" data-r>
        <p className="pz-kicker pz-kicker--center">What makes it real</p>
        <div className="pz-proof">
          {PROOF.map((p, i) => (
            <div key={p.t} className="pz-proof__item">
              <div className={`pz-proof__viz pz-proof__viz--${PROOF_MOTIF[i]}`}>
                <ProofMotif i={i} />
              </div>
              <div className="pz-proof__body">
                <div className="pz-proof__head">
                  <span className="pz-proof__ic" aria-hidden><p.Icon size={15} /></span>
                  <span className="pz-proof__ix"><i aria-hidden />0{i + 1}</span>
                </div>
                <strong>{p.t}</strong>
                <span className="pz-proof__d">{p.d}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Proof ── */}
      <section className="pz-sec" id="reviews" data-r>
        <p className="pz-kicker pz-kicker--center">Proof</p>
        <div className="pz-proofbar">
          <dl className="pz-stats">
            <div><dt>50+</dt><dd>analysts trained</dd></div>
            <div><dt>100%</dt><dd>hands-on, graded live</dd></div>
            <div><dt>5.0<span aria-hidden>★</span></dt><dd>student rating</dd></div>
          </dl>
          <div className="pz-partners">
            <span className="pz-partners__label">Trusted by</span>
            <span className="pz-partners__chip">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/ellington-logo.png" alt="Ellington Cyber Academy" />
            </span>
            <span className="pz-partners__chip">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/govtech-logo.png" alt="GovTech Academy" />
            </span>
          </div>
        </div>
        <ol className="pz-reviews">
          {REVIEWS.map((r) => (
            <li key={r.name} className="pz-review">
              <div className="pz-review__photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.photo} alt="" />
              </div>
              <div>
                <blockquote>{r.quote}</blockquote>
                <footer>
                  <strong>{r.name}</strong>
                  <span>{r.role}</span>
                  <span className="pz-stars" aria-label={`${r.stars}.0 rating`}>
                    {Array.from({ length: r.stars }).map((_, i) => (<Star key={i} size={13} fill="currentColor" strokeWidth={0} />))}
                  </span>
                  {r.href ? (<a href={r.href} target="_blank" rel="noreferrer"><Linkedin size={13} /> LinkedIn</a>) : null}
                </footer>
              </div>
            </li>
          ))}
          {liveReviews.map((r) => (
            <li key={r.id} className="pz-review">
              <div className="pz-review__photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={initialsAvatar(r.name)} alt="" />
              </div>
              <div>
                <blockquote>{r.quote}</blockquote>
                <footer>
                  <strong>{r.name}</strong>
                  {r.role ? <span>{r.role}</span> : null}
                  <span className="pz-stars" aria-label={`${r.rating}.0 rating`}>
                    {Array.from({ length: r.rating }).map((_, i) => (<Star key={i} size={13} fill="currentColor" strokeWidth={0} />))}
                  </span>
                </footer>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── FAQ ── */}
      <section className="pz-sec pz-faq" id="faq" data-r>
        <p className="pz-kicker pz-kicker--center">Questions</p>
        <h2 className="pz-h2 pz-h2--center">Before you start</h2>
        <div className="pz-faq__list">
          {FAQ.map((f) => (
            <details key={f.q} className="pz-faq__item" name="pz-faq">
              <summary>{f.q}<span className="pz-faq__sign" aria-hidden /></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Lead magnet ── */}
      <LeadMagnet />

      {/* ── Close ── */}
      <section className="pz-close" data-r>
        <div className="pz-close__copy">
          <p className="pz-kicker">Get started</p>
          <h2 className="pz-h2">Start your first case today</h2>
          <p className="pz-close__sub">Stand up your lab, work a real alert, and start building proof employers can watch.</p>
          <div className="pz-close__row">
            <Link href="/cybersecurity-training#pricing" className="sp-btn sp-btn--prim sp-btn--lg">Start training</Link>
            <a href={BOOKING_URL} target="_blank" rel="noreferrer" className="sp-btn sp-btn--ghost sp-btn--lg">Book 30 minutes</a>
          </div>
        </div>
        <HoldCard source="home" />
      </section>

      <style>{HP_CSS}</style>
    </SiteChrome>
  );
}

const HP_CSS = `
/* ═══ Concept B — product-showcase homepage (light, hard-cut) ═══ */
.pz-stars { display: inline-flex; gap: 2px; color: #f5b544; flex-shrink: 0 }
.pz-kicker { display: inline-flex; align-items: center; gap: 11px; margin: 0 0 14px; font-family: var(--font-mono); font-size: .76rem; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #352a86 }
.pz-kicker::before { content: ""; width: 22px; height: 2px; background: currentColor }
.pz-kicker--center { display: flex; justify-content: center }
.pz-kicker--center::before { display: none }
.pz-h2 { margin: 0; font-family: var(--font-display); font-weight: 700; font-size: clamp(2rem, 3.6vw, 2.9rem); letter-spacing: -.035em; line-height: 1.05; color: var(--ink); max-width: 20ch }
.pz-h2--center { text-align: center; margin: 0 auto }

/* hero */
.pz-hero { position: relative; text-align: center; max-width: 860px; margin: 0 auto; padding: 92px 0 0 }
.pz-hero::before {
  content: ""; position: absolute; left: 50%; top: -96px; transform: translateX(-50%);
  width: min(1240px, 154%); height: 640px; z-index: -1; pointer-events: none;
  background:
    radial-gradient(ellipse 52% 50% at 50% 34%, rgba(106,92,255,.30), transparent 70%),
    radial-gradient(ellipse 30% 40% at 14% 60%, rgba(123,109,255,.16), transparent 66%),
    radial-gradient(ellipse 32% 42% at 86% 24%, rgba(85,70,224,.18), transparent 66%),
    radial-gradient(ellipse 72% 44% at 50% -2%, rgba(150,120,255,.12), transparent 60%);
  filter: saturate(1.05);
}
/* A fine grid that dissolves toward the edges -- a "digital canvas" behind the
   constellation, so the hero reads as built, not just a wash. */
.pz-hero::after {
  content: ""; position: absolute; left: 50%; top: -84px; transform: translateX(-50%);
  width: min(1480px, 196%); height: 560px; z-index: -2; pointer-events: none;
  background-image:
    linear-gradient(rgba(106,92,255,.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(106,92,255,.08) 1px, transparent 1px);
  background-size: 48px 48px; background-position: center top;
  -webkit-mask-image: radial-gradient(ellipse 66% 66% at 50% 36%, #000, transparent 70%);
  mask-image: radial-gradient(ellipse 66% 66% at 50% 36%, #000, transparent 70%);
}
.pz-hero__bg {
  position: absolute; left: 50%; top: -72px; transform: translateX(-50%);
  width: min(1480px, 196%); height: 540px; z-index: -1; color: var(--accent);
  pointer-events: none; overflow: visible;
  -webkit-mask-image: radial-gradient(ellipse 82% 78% at 50% 40%, #000 6%, rgba(0,0,0,.55) 46%, transparent 78%);
  mask-image: radial-gradient(ellipse 82% 78% at 50% 40%, #000 6%, rgba(0,0,0,.55) 46%, transparent 78%);
}
.pz-bg__mesh { stroke-width: 1.15; opacity: .22; vector-effect: non-scaling-stroke }
.pz-bg__line { stroke-width: 1.45; opacity: .42; stroke-dasharray: 5 10; vector-effect: non-scaling-stroke; animation: pz-art-flow 9s linear infinite }
.pz-bg__packet { filter: drop-shadow(0 0 5px currentColor); opacity: .55 }
.pz-bg__halos { opacity: .2 }
.pz-bg__nodes circle { transform-box: fill-box; transform-origin: center; filter: drop-shadow(0 0 5px rgba(106,92,255,.45)); animation: pz-bg-twinkle 3.6s ease-in-out infinite; animation-delay: var(--d, 0s) }
@keyframes pz-bg-twinkle { 0%, 100% { opacity: .45; transform: scale(1) } 50% { opacity: .95; transform: scale(1.22) } }

.pz-hero__eyebrow { display: inline-flex; align-items: center; gap: 9px; padding: 7px 15px 7px 13px; background: #fff; border: 1px solid var(--border-strong); border-radius: 999px; font-size: .78rem; font-weight: 600; color: var(--ink-soft); box-shadow: 0 10px 30px -18px rgba(16,8,64,.4) }
.pz-hero__eyebrow .pz-stars { gap: 1px }
.pz-hero h1 { margin: 24px 0 0; font-family: var(--font-display); font-weight: 700; font-size: clamp(2.6rem, 5.4vw, 4.4rem); line-height: 1.07; letter-spacing: -.045em; color: var(--ink) }
.pz-hero h1 em { font-style: normal; color: var(--accent-deep); position: relative; white-space: nowrap }
.pz-hero h1 em::after { content: ""; position: absolute; left: 0; right: 0; bottom: .02em; height: .1em; background: linear-gradient(90deg, var(--accent), transparent); border-radius: 2px; transform: scaleX(0); transform-origin: left; animation: pz-underline 1s var(--ease) 1s forwards }
@keyframes pz-underline { to { transform: scaleX(1) } }
.pz-hero__sub { margin: 28px auto 0; max-width: 620px; color: var(--ink-soft); font-size: 1.18rem; line-height: 1.6 }
.pz-hero__cta { display: flex; gap: 12px; justify-content: center; margin: 40px 0 0; flex-wrap: wrap }
.pz-hero__rr { display: inline-flex; align-items: center; gap: 7px; margin: 16px 0 0; font-size: .84rem; font-weight: 600; color: var(--ink-soft) }
.pz-hero__rr svg { color: var(--green, #16a34a) }
.pz-hero__feats { display: flex; align-items: center; justify-content: center; gap: 10px 26px; margin: 44px 0 0; padding: 0; list-style: none; flex-wrap: wrap }
.pz-hero__feats li { display: inline-flex; align-items: center; gap: 8px; font-size: .86rem; font-weight: 600; color: var(--ink-soft) }
.pz-hero__feats svg { color: var(--accent-deep) }
.pz-hero__feats li + li { position: relative; padding-left: 26px }
.pz-hero__feats li + li::before { content: ""; position: absolute; left: 0; top: 50%; width: 5px; height: 5px; border-radius: 50%; background: var(--border-strong); transform: translateY(-50%) }

/* stage */
.pz-stage { margin: 76px 0 0; position: relative }
.pz-stage::before { content: ""; position: absolute; left: 50%; top: -30px; transform: translateX(-50%); width: min(1000px, 92%); height: 280px; background: radial-gradient(60% 100% at 50% 0, rgba(106,92,255,.2), transparent 70%); z-index: 0 }
.pz-stage__cue { display: flex; align-items: center; justify-content: center; gap: 9px; margin-bottom: 26px; font-family: var(--font-mono); font-size: .72rem; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #352a86 }
.pz-stage__cue i { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 0 rgba(106,92,255,.5); animation: pz-cue-pulse 2s ease-out infinite }
@keyframes pz-cue-pulse { 0% { box-shadow: 0 0 0 0 rgba(106,92,255,.5) } 70% { box-shadow: 0 0 0 8px rgba(106,92,255,0) } 100% { box-shadow: 0 0 0 0 rgba(106,92,255,0) } }

/* ── The shift desk replica (light portal console) ── */
.sb {
  --i: #10192e; --i2: #3b4458; --i3: #5b6479; --ln: rgba(16,25,46,.12); --ln2: rgba(16,25,46,.05);
  --ac: #5546e0; --ac-soft: rgba(85,70,224,.09); --p1: #dc2626; --p2: #b45309; --p3: #64748b; --ok: #059669;
  position: relative; z-index: 1; width: min(1120px, 100%); margin: 0 auto;
  background: #fff; border: 1px solid var(--border-strong); color: var(--i);
  font-family: var(--font-body); box-shadow: 0 46px 100px -56px rgba(16,8,64,.3);
  overflow: hidden;
}
.sb-bar { position: relative; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 18px; padding: 13px 18px; border-bottom: 1px solid var(--ln) }
.sb-bar__id { display: flex; align-items: center; gap: 12px; min-width: 0 }
.sb-live { display: inline-flex; align-items: center; gap: 7px; font-family: var(--font-mono); font-size: .68rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--ac) }
.sb-live i { width: 7px; height: 7px; border-radius: 50%; background: var(--ac); box-shadow: 0 0 8px 1px var(--ac); animation: sb-blink 1.8s steps(1,end) infinite }
.sb-bar__name strong { display: block; font-family: var(--font-display); font-size: .86rem; font-weight: 650; letter-spacing: -.01em; color: var(--i) }
.sb-bar__name span { font-size: .75rem; color: var(--i3) }
.sb-board { display: flex; gap: 2px }
.sb-cell { display: flex; flex-direction: column; align-items: center; min-width: 54px; padding: 2px 10px; }
.sb-cell + .sb-cell { border-left: 1px solid var(--ln2) }
.sb-cell b { font-family: var(--font-display); font-size: 1.05rem; font-weight: 700; line-height: 1 }
.sb-cell b em { font-style: normal; font-size: .72rem; color: var(--i3) }
.sb-cell small { margin-top: 3px; font-family: var(--font-mono); font-size: .62rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--i3) }
.sb-cell.is-p1 b { color: var(--p1) }
.sb-cell.is-p2 b { color: var(--p2) }
.sb-cell.is-p3 b { color: var(--i2) }
.sb-cell.is-closed b { color: var(--ok) }
.sb-bar__end { display: flex; align-items: center; justify-content: flex-end; gap: 10px }
.sb-sound { display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid var(--ln); color: var(--i2) }
.sb-next { display: inline-flex; align-items: center; gap: 6px; padding: 7px 10px; border: 1px solid var(--ln); font-size: .76rem; font-weight: 600; color: var(--i2) }
.sb-next b { color: var(--p1); font-weight: 700 }
.sb-timer { display: flex; flex-direction: column; align-items: flex-end; padding: 4px 12px; border: 1px solid rgba(85,70,224,.35) }
.sb-timer small { font-family: var(--font-mono); font-size: .62rem; letter-spacing: .08em; text-transform: uppercase; color: var(--i3) }
.sb-timer b { font-family: var(--font-mono); font-size: 1rem; font-weight: 700; color: var(--ac) }
.sb-prog { position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: var(--ln2) }
.sb-prog i { display: block; height: 100%; background: var(--ac) }

.sb-body { display: grid; grid-template-columns: 252px 1fr 280px; min-height: 400px }
.sb-rail { border-right: 1px solid var(--ln); padding: 14px 0; overflow: hidden }
.sb-tabs { display: flex; gap: 4px; padding: 0 14px 12px }
.sb-tabs span { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; font-size: .75rem; font-weight: 650; color: var(--i3); border: 1px solid transparent }
.sb-tabs .is-on { color: var(--i); border-color: var(--ln) }
.sb-tabs b { color: var(--ac) }
.sb-group { margin: 0; padding: 10px 16px 8px; font-family: var(--font-mono); font-size: .64rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--i3) }
.sb-group b { color: var(--i2) }
.sb-list { list-style: none; margin: 0; padding: 0 10px }
.sb-li { display: block; padding: 11px 12px; margin-bottom: 6px; border: 1px solid var(--ln); border-left: 3px solid var(--ln); transition: background .3s var(--ease), border-color .3s var(--ease), box-shadow .3s var(--ease) }
.sb-li.is-critical { border-left-color: var(--p1) } .sb-li.is-high { border-left-color: var(--p2) } .sb-li.is-routine { border-left-color: var(--p3) }
.sb-li.is-sel { background: var(--ac-soft); border-color: rgba(85,70,224,.5); border-left-color: var(--ac); box-shadow: 0 0 24px -10px rgba(85,70,224,.4) }
.sb-li:not(.is-sel):not(.is-done):hover { border-color: rgba(85,70,224,.35); background: rgba(85,70,224,.04) }
.sb-li.is-done { opacity: .5; border-left-color: var(--ok) }
.sb-li__hit { display: block; width: 100%; margin: 0; padding: 0; text-align: left; background: none; border: 0; color: inherit; font: inherit; cursor: pointer }
.sb-li__hit:focus-visible { outline: 2px solid var(--ac); outline-offset: 3px }
.sb-li__top { display: flex; align-items: center; gap: 7px; color: var(--i3) }
.sb-li__sev { font-family: var(--font-mono); font-size: .62rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--i2) }
.sb-li.is-critical .sb-li__sev { color: var(--p1) } .sb-li.is-high .sb-li__sev { color: var(--p2) }
.sb-li__no { font-family: var(--font-mono); font-size: .64rem; color: var(--i3) }
.sb-li__state { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-mono); font-size: .64rem; color: var(--i3) }
.sb-li__state i { width: 5px; height: 5px; border-radius: 50%; background: var(--p1) }
.sb-li__state.is-done { color: var(--ok) }
.sb-li__title { display: block; margin-top: 7px; font-family: var(--font-display); font-size: .86rem; font-weight: 650; letter-spacing: -.01em; color: var(--i) }
.sb-li__from { display: block; margin-top: 3px; font-size: .72rem; color: var(--i3) }

.sb-main { padding: 22px 26px; border-right: 1px solid var(--ln); overflow: hidden }
.sb-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px }
.sb-pri { padding: 4px 9px; font-family: var(--font-mono); font-size: .64rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase }
.sb-pri.is-p1 { background: rgba(248,113,113,.16); color: var(--p1) }
.sb-pri.is-p2 { background: rgba(251,191,36,.16); color: var(--p2) }
.sb-chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border: 1px solid var(--ln); font-size: .72rem; font-weight: 600; color: var(--i2) }
.sb-chip--mono { font-family: var(--font-mono) }
.sb-title { margin: 16px 0 0; font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; letter-spacing: -.03em; color: var(--i) }
.sb-life { list-style: none; display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 16px 0 0; padding: 0; font-family: var(--font-mono); font-size: .68rem; letter-spacing: .04em; text-transform: uppercase; color: var(--i3) }
.sb-life li { display: inline-flex; align-items: center; gap: 6px }
.sb-life i { display: grid; place-items: center; width: 16px; height: 16px; border: 1px solid var(--ln); border-radius: 50%; color: var(--ac) }
.sb-life .is-done { color: var(--i2) } .sb-life .is-done i { background: var(--ac); border-color: var(--ac); color: #fff }
.sb-life .is-now { color: var(--ac) } .sb-life .is-now i { border-color: var(--ac) }
.sb-panel { margin: 18px 0 0; padding: 16px; border: 1px solid var(--ln) }
.sb-panel header { display: flex; align-items: center; gap: 10px; margin-bottom: 12px }
.sb-avatar { display: grid; place-items: center; width: 32px; height: 32px; border: 1px solid var(--ln); color: var(--i2) }
.sb-avatar.is-alert { color: var(--p2); border-color: rgba(251,191,36,.4) }
.sb-who strong { display: block; font-size: .82rem; font-weight: 650; color: var(--i) }
.sb-who span { font-size: .72rem; color: var(--i3) }
.sb-k { margin-left: auto; font-family: var(--font-mono); font-size: .64rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--i3) }
.sb-panel p { margin: 0; font-size: .86rem; line-height: 1.55; color: var(--i2) }
.sb-panel p b { color: var(--i); font-family: var(--font-mono); font-size: .82rem }
.sb-pair { display: grid; grid-template-columns: 1fr 160px; gap: 12px; margin-top: 14px }
.sb-panel--why { margin-top: 0; background: rgba(16,25,46,.025); border: 0 }
.sb-panel--why .sb-k { margin: 0 0 10px; display: block }
.sb-why { list-style: none; margin: 0; padding: 0 }
.sb-why li { position: relative; padding: 4px 0 4px 14px; font-size: .78rem; color: var(--i2); line-height: 1.4 }
.sb-why li::before { content: ""; position: absolute; left: 0; top: .72em; width: 5px; height: 5px; background: var(--ac) }
.sb-attack { display: flex; flex-direction: column; justify-content: center; position: relative; padding: 16px; background: rgba(16,25,46,.025) }
.sb-attack .sb-k { position: static; margin-bottom: 8px; padding-right: 22px }
.sb-attack strong { font-family: var(--font-display); font-size: 1.1rem; font-weight: 700; letter-spacing: -.02em; color: var(--ac) }
.sb-attack > span:last-of-type { font-size: .75rem; color: var(--i2); margin-top: 2px }
.sb-attack__out { position: absolute; top: 14px; right: 14px; color: var(--i3) }

.sb-resp { padding: 20px 18px; display: flex; flex-direction: column; overflow: hidden }
.sb-resp .sb-k { margin: 0 0 14px }
.sb-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px }
.sb-steps li { display: block; transition: opacity .4s var(--ease) }
.sb-step__hit { display: flex; gap: 11px; width: 100%; margin: 0; padding: 4px; text-align: left; background: none; border: 0; color: inherit; font: inherit; cursor: pointer; border-radius: 2px; transition: background .3s var(--ease) }
.sb-step__hit:hover { background: rgba(16,25,46,.03) }
.sb-step__hit:focus-visible { outline: 2px solid var(--ac); outline-offset: 2px }
.sb-step__n { display: grid; place-items: center; flex: none; width: 22px; height: 22px; border: 1px solid var(--ln); font-family: var(--font-mono); font-size: .75rem; font-weight: 700; color: var(--i2); transition: background .45s var(--ease), border-color .45s var(--ease), color .45s var(--ease) }
.sb-steps .is-done .sb-step__n { background: rgba(85,70,224,.1); border-color: rgba(85,70,224,.35); color: var(--ac) }
.sb-steps .is-now .sb-step__n { border-color: var(--ac); color: var(--ac); box-shadow: 0 0 0 3px rgba(85,70,224,.12) }
/* "your turn" cue once the demo rests */
.sb-nudge { display: flex; align-items: center; gap: 7px; margin: 0 0 12px; font-size: .76rem; font-weight: 650; color: var(--ac) }
.sb-resp.is-nudge .sb-steps > li:first-child .sb-step__n { animation: sb-nudge 1.5s ease-in-out infinite }
@keyframes sb-nudge { 0%, 100% { box-shadow: 0 0 0 0 rgba(85,70,224,.5) } 60% { box-shadow: 0 0 0 7px rgba(85,70,224,0) } }
.sb-li--nudge { animation: sb-nudge-row 1.9s ease-in-out infinite }
@keyframes sb-nudge-row { 0%, 100% { background: transparent } 50% { background: rgba(85,70,224,.06) } }
.sb-step__body strong { display: block; font-size: .82rem; font-weight: 650; color: var(--i); transition: color .45s var(--ease) }
.sb-steps .is-now .sb-step__body strong { color: var(--ac) }
.sb-step__body span { display: block; margin-top: 2px; font-size: .75rem; line-height: 1.4; color: var(--i3) }
/* guess → the check grades it — in the middle column, compact */
.sb-decide { margin-top: 18px; padding: 15px 17px; border: 1px solid rgba(85,70,224,.22); background: linear-gradient(180deg, var(--ac-soft), #fff 70%); box-shadow: 0 1px 2px rgba(85,70,224,.05); transition: border-color .3s var(--ease), box-shadow .3s var(--ease) }
.sb-decide .sb-k { display: block }
.sb-decide__q { margin: 4px 0 9px; font-family: var(--font-display); font-size: .82rem; font-weight: 650; letter-spacing: -.01em; line-height: 1.3; color: var(--i) }
.sb-decide__opts { display: grid; grid-template-columns: 1fr; gap: 6px }
.sb-decide__foot { display: flex; align-items: center; gap: 12px; margin-top: 12px; flex-wrap: wrap }
.sb-decide .sb-submit { width: auto; margin-top: 0; padding: 8px 15px; font-size: .76rem }
.sb-decide .sb-answer__msg { margin: 0 }
.sb-decide.is-nudge { border-color: rgba(85,70,224,.4); box-shadow: 0 0 0 3px rgba(85,70,224,.08) }
.sb-opt { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 10px; text-align: left; background: #fff; border: 1px solid var(--ln); color: var(--i); font: inherit; font-size: .76rem; line-height: 1.3; cursor: pointer; transition: border-color .25s var(--ease), background .25s var(--ease) }
.sb-opt:hover { border-color: rgba(85,70,224,.4) }
.sb-opt:focus-visible { outline: 2px solid var(--ac); outline-offset: 2px }
.sb-opt__mark { flex: none; width: 13px; height: 13px; border-radius: 50%; border: 1.5px solid var(--ln) }
.sb-opt.is-pick { border-color: var(--ac); background: rgba(85,70,224,.05) }
.sb-opt.is-pick .sb-opt__mark { border-color: var(--ac); background: radial-gradient(circle, var(--ac) 42%, #fff 46%) }
.sb-opt.is-right { border-color: #16a34a; background: rgba(22,163,74,.07) }
.sb-opt.is-right .sb-opt__mark { border-color: #16a34a; background: radial-gradient(circle, #16a34a 42%, #fff 46%) }
.sb-opt.is-wrong { border-color: #e5484d; background: rgba(229,72,77,.06) }
.sb-opt.is-wrong .sb-opt__mark { border-color: #e5484d; background: radial-gradient(circle, #e5484d 42%, #fff 46%) }
.sb-answer__msg { display: flex; align-items: flex-start; gap: 6px; margin: 10px 0 0; font-size: .76rem; font-weight: 650; line-height: 1.45 }
.sb-answer__msg svg, .sb-answer__msg .sb-spin { flex: none; margin-top: 1px }
.sb-answer__msg.is-ok { color: #16a34a }
.sb-answer__msg.is-no { color: #e5484d; font-weight: 600 }
.sb-answer__msg.is-hint { color: var(--ac) }
.sb-answer__msg.is-check { color: var(--i2) }
.sb-spin { display: inline-block; width: 12px; height: 12px; border: 2px solid rgba(85,70,224,.25); border-top-color: var(--ac); border-radius: 50%; animation: sb-spin .7s linear infinite }
.sb-spin--light { border-color: rgba(255,255,255,.4); border-top-color: #fff }
@keyframes sb-spin { to { transform: rotate(360deg) } }
.sb-tools { margin: 16px 0 0 }
.sb-tool { display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border: 1px solid var(--ln); font-size: .75rem; font-weight: 600; color: var(--i2) }
.sb-submit { display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; margin-top: auto; padding: 12px; background: var(--ac); color: #fff; font-family: inherit; font-weight: 700; font-size: .82rem; border: 0; cursor: pointer; transition: transform .4s var(--ease), filter .4s var(--ease) }
.sb-submit:hover { filter: brightness(1.06) }
.sb-submit:focus-visible { outline: 2px solid var(--ac); outline-offset: 3px }
.sb-submit.is-ready { transform: translateY(-2px); filter: brightness(1.08) }

@keyframes sb-blink { 50% { opacity: .35 } }
@media (prefers-reduced-motion: reduce) { .sb-live i { animation: none } }
@media (max-width: 920px) {
  .sb-body { grid-template-columns: 1fr }
  .sb-rail, .sb-resp { display: none }
  .sb-main { border-right: 0 }
  .sb-board { display: none }
  .sb-bar { grid-template-columns: 1fr auto }
}

/* ── Sections ── */
.pz-sec { padding-top: 112px }
.pz-mission + .pz-sec { padding-top: 60px }
.pz-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 52px }
.pz-step { position: relative; display: flex; flex-direction: column; min-height: 272px; padding: 26px 22px 22px; background: #fff; border: 1px solid var(--border-strong); clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 0 100%); filter: drop-shadow(0 6px 14px rgba(16,8,64,.07)) }
.pz-step::after { content: ""; position: absolute; top: 0; right: 0; width: 18px; height: 18px; background: var(--accent); opacity: .9 }
.pz-step__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px }
.pz-step__n { display: inline-grid; place-items: center; width: 32px; height: 32px; margin-top: 4px; border: 1px solid var(--border-strong); font-family: var(--font-display); font-weight: 700; font-size: .9rem; letter-spacing: -.03em; color: var(--accent-deep); clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 0 100%) }
.pz-step__icon {
  display: grid; place-items: center; width: 56px; height: 56px; flex: none;
  background: var(--accent-soft); border: 1px solid rgba(106,92,255,.3); color: var(--accent-deep);
  clip-path: polygon(0 0, calc(100% - 11px) 0, 100% 11px, 100% 100%, 0 100%);
  transition: transform .4s var(--ease), background .4s var(--ease), color .4s var(--ease);
  animation: pz-icon-float 3.6s ease-in-out infinite;
}
.pz-step:nth-child(2) .pz-step__icon { animation-delay: .3s }
.pz-step:nth-child(3) .pz-step__icon { animation-delay: .6s }
.pz-step:nth-child(4) .pz-step__icon { animation-delay: .9s }
.pz-step:hover .pz-step__icon { transform: scale(1.12) rotate(-6deg); background: var(--accent); color: #fff; animation-play-state: paused }
.pz-step__icon--live { animation: pz-icon-float 3.6s ease-in-out infinite, pz-icon-pulse 2.4s ease-in-out infinite }
@keyframes pz-icon-float { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-7px) } }
@keyframes pz-icon-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(106,92,255,.35) } 50% { box-shadow: 0 0 0 9px rgba(106,92,255,0) } }
.pz-step strong { display: block; margin-top: 18px; font-family: var(--font-display); font-size: 1.12rem; font-weight: 700; letter-spacing: -.02em; line-height: 1.2; color: var(--ink) }
.pz-step strong::after { content: ""; display: block; width: 26px; height: 2px; margin-top: 11px; background: var(--accent); transition: width .35s var(--ease) }
.pz-step:hover strong::after { width: 44px }
.pz-step p { margin: 11px 0 0; font-size: .89rem; line-height: 1.55; color: var(--muted) }
.pz-step__tag { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 18px; border-top: 1px solid var(--border); font-family: var(--font-mono); font-size: .68rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--accent-deep) }
.pz-step__tag i { width: 6px; height: 6px; background: var(--accent); flex: none }

.pz-offers { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 44px }
.pz-offers--single { grid-template-columns: minmax(0, 640px); justify-content: center }
.pz-offer { position: relative; display: flex; flex-direction: column; min-height: 300px; padding: 36px 32px 32px; background: #fff; border: 1px solid var(--border-strong); color: inherit; text-decoration: none; clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 0 100%); transition: transform .35s var(--ease), border-color .35s var(--ease) }
.pz-offer::after { content: ""; position: absolute; top: 0; right: 0; width: 22px; height: 22px; background: var(--accent) }
.pz-offer:hover { transform: translateY(-5px); border-color: rgba(106,92,255,.5) }
.pz-offer--dark { background: linear-gradient(155deg, #241d6b, #120d3b); border-color: transparent; color: #fff }
.pz-offer--dark::after { background: #9a8cff }
.pz-offer__n { font-family: var(--font-mono); font-size: .68rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--accent-deep) }
.pz-offer--dark .pz-offer__n { color: #b9aeff }
/* Offer illustration: a domain tree being investigated (Training). Small,
   custom, animated -- not a generic icon in a box. */
.pz-offer__art { display: block; width: 100%; height: 84px; margin: 18px 0 0; overflow: visible; transition: transform .4s var(--ease) }
.pz-offer:hover .pz-offer__art { transform: translateY(-3px) }
.pz-art__line { color: rgba(106,92,255,.4); stroke-dasharray: 4 5; animation: pz-art-flow 2.4s linear infinite }
.pz-art__node { fill: var(--accent-soft); stroke: rgba(106,92,255,.45); stroke-width: 1.2 }
.pz-art__node--root { fill: var(--accent-soft); stroke: rgba(106,92,255,.55) }
.pz-art__node--live { fill: var(--accent, #6a5cff); stroke: var(--accent, #6a5cff) }
.pz-art__node--done { fill: #16a34a; stroke: #16a34a }
.pz-art__ring { fill: none; stroke: var(--accent, #6a5cff); stroke-width: 1.4; opacity: 0; transform-box: fill-box; transform-origin: center; animation: pz-art-ring 2.6s ease-out infinite }
.pz-art__ring--dot { stroke: #9a8cff }
.pz-art__signal { fill: #9a8cff; filter: drop-shadow(0 0 7px rgba(154,140,255,.6)) }
.pz-art__sweep { fill: rgba(255,255,255,.07); transform-box: fill-box; animation: pz-art-sweep 3.4s ease-in-out infinite }
@keyframes pz-art-flow { to { stroke-dashoffset: -36 } }
@keyframes pz-art-ring { 0% { opacity: .55; transform: scale(.75) } 70% { opacity: 0; transform: scale(1.15) } 100% { opacity: 0; transform: scale(1.15) } }
@keyframes pz-art-sweep { 0%, 100% { transform: translateX(0) } 50% { transform: translateX(148px) } }
.pz-offer strong { display: block; margin-top: 18px; max-width: 15ch; font-family: var(--font-display); font-weight: 700; font-size: clamp(1.6rem, 2.4vw, 2.1rem); line-height: 1; letter-spacing: -.035em; color: inherit }
.pz-offer p { margin: 14px 0 0; max-width: 40ch; font-size: .98rem; line-height: 1.55; color: var(--ink-soft) }
.pz-offer--dark p { color: rgba(255,255,255,.78) }
.pz-offer small { display: block; margin-top: 16px; font-size: .82rem; font-weight: 600; color: var(--muted) }
.pz-offer--dark small { color: rgba(255,255,255,.6) }
.pz-offer em { display: inline-flex; align-items: center; gap: 7px; margin-top: auto; padding-top: 22px; font-style: normal; font-family: var(--font-display); font-weight: 700; color: var(--accent-deep) }
.pz-offer--dark em { color: #fff }

/* single-offer band — full width, art + copy side by side (not a lone card) */
.pz-band { position: relative; display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 0; margin-top: 44px; background: #fff; border: 1px solid var(--border-strong); color: inherit; text-decoration: none; clip-path: polygon(0 0, calc(100% - 24px) 0, 100% 24px, 100% 100%, 0 100%); filter: drop-shadow(0 8px 18px rgba(16,8,64,.08)); transition: transform .35s var(--ease), border-color .35s var(--ease), filter .35s var(--ease) }
.pz-band::after { content: ""; position: absolute; top: 0; right: 0; width: 24px; height: 24px; background: var(--accent) }
.pz-band:hover { transform: translateY(-4px); border-color: rgba(106,92,255,.5); filter: drop-shadow(0 22px 36px rgba(85,70,224,.28)) }
.pz-band__art { display: grid; place-items: center; padding: 40px; background: radial-gradient(rgba(106,92,255,.1) 1px, transparent 1px) 0 0 / 15px 15px, var(--accent-soft); border-right: 1px solid var(--border) }
.pz-band__art .pz-offer__art { height: 150px; margin: 0; max-width: 300px }
.pz-band__copy { display: flex; flex-direction: column; padding: 40px 40px 38px }
.pz-band__copy strong { display: block; margin-top: 14px; font-family: var(--font-display); font-weight: 700; font-size: clamp(1.6rem, 2.4vw, 2.1rem); line-height: 1.02; letter-spacing: -.035em; color: var(--ink) }
.pz-band__copy p { margin: 14px 0 0; max-width: 44ch; font-size: 1.02rem; line-height: 1.6; color: var(--ink-soft) }
.pz-band__copy small { display: block; margin-top: 16px; font-size: .82rem; font-weight: 600; color: var(--muted) }
.pz-band__copy em { display: inline-flex; align-items: center; gap: 7px; margin-top: auto; padding-top: 24px; font-style: normal; font-family: var(--font-display); font-weight: 700; color: var(--accent-deep); transition: gap .3s var(--ease) }
.pz-band:hover .pz-band__copy em { gap: 12px }
@media (max-width: 760px) {
  .pz-band { grid-template-columns: 1fr }
  .pz-band__art { border-right: 0; border-bottom: 1px solid var(--border); padding: 28px }
  .pz-band__art .pz-offer__art { height: 110px }
}

/* mission glimpse */
.pz-mission { position: relative; text-align: center; padding-top: 72px; padding-bottom: 72px }
.pz-mission::before, .pz-mission::after { content: ""; position: absolute; left: 50%; width: min(1100px, 92vw); height: 1px; transform: translateX(-50%); background: var(--border) }
.pz-mission::before { top: 0 }
.pz-mission::after { bottom: 0 }
.pz-mission .pz-h2 { max-width: 24ch; margin-left: auto; margin-right: auto }
.pz-mission__lead { margin: 20px auto 0; max-width: 54ch; color: var(--ink-soft); font-size: 1.12rem; line-height: 1.6 }
.pz-mission__link { display: inline-flex; align-items: center; gap: 8px; margin-top: 30px; padding: 12px 22px; background: #fff; border: 1px solid var(--border-strong); font-family: var(--font-display); font-weight: 650; font-size: .95rem; color: var(--accent-deep); text-decoration: none; transition: border-color .2s var(--ease), transform .2s var(--ease), box-shadow .2s var(--ease) }
.pz-mission__link:hover { border-color: var(--accent); transform: translateY(-1px); box-shadow: 0 8px 20px -12px rgba(85,70,224,.4) }
.pz-mission__link svg { transition: transform .2s var(--ease) }
.pz-mission__link:hover svg { transform: translateX(2px) }

/* the "why": a certificate exam vs. the real console, side by side */
.pz-why { display: grid; grid-template-columns: 1fr auto 1fr; align-items: stretch; gap: 16px; max-width: 780px; margin: 42px auto 0; text-align: left }
.pz-why__card { position: relative; display: flex; flex-direction: column; border: 1px solid var(--border-strong); background: #fff; overflow: hidden; clip-path: polygon(0 0, calc(100% - 15px) 0, 100% 15px, 100% 100%, 0 100%) }
.pz-why__card--quiz { background: var(--surface-alt); opacity: .9 }
.pz-why__card--live { border-color: rgba(106,92,255,.45); filter: drop-shadow(0 18px 34px rgba(85,70,224,.28)) }
.pz-why__card--live::after { content: ""; position: absolute; top: 0; right: 0; width: 15px; height: 15px; background: var(--accent); z-index: 2 }
/* header bar */
.pz-why__bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 16px; border-bottom: 1px solid var(--border-strong) }
.pz-why__bar--term { background: linear-gradient(180deg, #f4f2ff, #efedfb); border-bottom-color: rgba(106,92,255,.22) }
.pz-why__dots { display: inline-flex; gap: 5px }
.pz-why__dots i { width: 8px; height: 8px; border-radius: 50%; background: var(--border-strong) }
.pz-why__dots i:nth-child(1) { background: #e5a3a3 } .pz-why__dots i:nth-child(2) { background: #e6cf9b } .pz-why__dots i:nth-child(3) { background: #9fd3a8 }
.pz-why__tag { display: inline-flex; align-items: center; gap: 7px; font-family: var(--font-mono); font-size: .64rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--muted) }
.pz-why__tag--accent { color: var(--accent-deep) }
.pz-why__live { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 3px rgba(106,92,255,.16); animation: pz-why-blink 1.8s steps(1, end) infinite }
.pz-why__meta { font-family: var(--font-mono); font-size: .64rem; font-weight: 600; letter-spacing: .06em; color: var(--muted-dim) }
.pz-why__pad { display: flex; flex-direction: column; flex: 1; padding: 18px 18px 18px }
.pz-why__q { margin: 0 0 14px; font-size: .92rem; font-weight: 650; line-height: 1.4; color: var(--ink-soft) }
.pz-why__quiz { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px }
.pz-why__quiz li { display: flex; align-items: center; gap: 11px; font-family: var(--font-mono); font-size: .85rem; color: var(--muted) }
.pz-why__quiz i { flex: none; width: 13px; height: 13px; border-radius: 50%; border: 1.5px solid var(--border-strong); background: #fff }
.pz-why__quiz .is-pick { color: var(--ink-soft) }
.pz-why__quiz .is-pick i { border-color: var(--muted); background: radial-gradient(circle, var(--muted) 42%, #fff 46%) }
/* the live card's body is a small console screen */
.pz-why__screen { display: flex; flex-direction: column; gap: 14px; padding: 15px 15px 14px; background: linear-gradient(180deg, #faf9ff, #f3f1fe); border: 1px solid rgba(106,92,255,.16) }
.pz-why__term { display: flex; flex-direction: column; gap: 8px }
.pz-why__term code { display: block; font-family: var(--font-mono); font-size: .79rem; line-height: 1.4; color: var(--ink-soft) }
.pz-why__dim { color: var(--muted) !important; padding-left: 15px; font-size: .75rem !important }
.pz-why__sev { margin-left: 9px; padding: 1px 7px; font-family: var(--font-mono); font-size: .58rem; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; color: var(--red); background: rgba(229,72,77,.1); border: 1px solid rgba(229,72,77,.32); vertical-align: 1px }
.pz-why__p { color: var(--accent); font-weight: 700; margin-right: 8px }
.pz-why__cursor { display: inline-block; width: 7px; height: 13px; margin-left: 3px; vertical-align: -2px; background: var(--accent); animation: pz-why-blink 1.1s steps(1, end) infinite }
.pz-why__pass { display: flex; align-items: center; gap: 7px; padding: 8px 12px; font-family: var(--font-mono); font-size: .72rem; font-weight: 700; letter-spacing: .02em; color: var(--green); background: rgba(22,163,74,.1); border: 1px solid rgba(22,163,74,.3) }
.pz-why__foot { margin: auto 0 0; padding-top: 16px; font-size: .84rem; line-height: 1.45; color: var(--muted) }
.pz-why__card--live .pz-why__foot { color: var(--ink-soft) }
.pz-why__vs { align-self: center; font-family: var(--font-display); font-weight: 700; font-size: .82rem; font-style: italic; color: var(--muted-dim); text-transform: uppercase; letter-spacing: .08em }
@keyframes pz-why-blink { 50% { opacity: .25 } }
@media (prefers-reduced-motion: reduce) { .pz-why__live, .pz-why__cursor { animation: none } }
@media (max-width: 640px) {
  .pz-why { grid-template-columns: 1fr; gap: 12px; max-width: 430px }
  .pz-why__vs { padding: 2px 0 }
}

/* the loop — a continuous cycle rail (test → fix → teach → repeat) */
.pz-cycle { position: relative; max-width: 820px; margin: 48px auto 0 }
.pz-cycle__rail { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; align-items: start }
.pz-cycle__phase { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 0 10px }
.pz-cycle__node {
  display: grid; place-items: center; width: 70px; height: 70px;
  background: var(--accent-soft); border: 1px solid rgba(106,92,255,.3); color: var(--accent-deep);
  clip-path: polygon(0 0, calc(100% - 15px) 0, 100% 15px, 100% 100%, 0 100%);
  box-shadow: 0 14px 30px -16px rgba(85,70,224,.5);
  animation: pz-icon-float 3.6s ease-in-out infinite;
  transition: transform .4s var(--ease), background .4s var(--ease), color .4s var(--ease), box-shadow .4s var(--ease);
}
.pz-cycle__phase:nth-child(3) .pz-cycle__node { animation-delay: .4s }
.pz-cycle__phase:nth-child(5) .pz-cycle__node { animation-delay: .8s }
.pz-cycle__phase:hover .pz-cycle__node { transform: scale(1.1) rotate(-6deg); background: var(--accent); color: #fff; box-shadow: 0 20px 40px -16px rgba(85,70,224,.7); animation-play-state: paused }
.pz-cycle__meta { display: flex; align-items: center; gap: 9px; margin-top: 20px }
.pz-cycle__n { font-family: var(--font-mono); font-size: .68rem; font-weight: 700; letter-spacing: .04em; color: var(--accent-deep); padding: 3px 7px; border: 1px solid var(--border-strong) }
.pz-cycle__phase strong { font-family: var(--font-display); font-size: 1.4rem; font-weight: 700; letter-spacing: -.025em; color: var(--ink) }
.pz-cycle__phase p { margin: 10px 0 0; max-width: 20ch; font-size: .9rem; line-height: 1.45; color: var(--muted) }
.pz-cycle__flow { align-self: start; margin-top: 34px; height: 2px; min-width: 32px; position: relative; background: var(--border-strong); overflow: hidden }
.pz-cycle__flow span { position: absolute; inset: 0; background: linear-gradient(90deg, transparent, var(--accent), transparent); transform: translateX(-100%); animation: pz-cycle-flow 2.4s linear infinite }
.pz-cycle__phase:nth-child(3) ~ .pz-cycle__flow span, .pz-cycle__rail .pz-cycle__flow:last-of-type span { animation-delay: 1.2s }
@keyframes pz-cycle-flow { to { transform: translateX(100%) } }
/* explicit loop-back bracket — the cycle repeats */
.pz-cycle__back { position: relative; width: 66%; height: 22px; margin: 26px auto 0; border: 2px dashed var(--border-strong); border-top: 0 }
.pz-cycle__badge {
  position: absolute; left: 50%; top: 100%; transform: translate(-50%, -50%);
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 14px; background: var(--surface, #fff);
  border: 1px solid var(--border-strong); font-family: var(--font-mono); font-size: .66rem; font-weight: 700;
  letter-spacing: .1em; text-transform: uppercase; color: var(--accent-deep);
}
.pz-cycle__badge svg { animation: pz-cycle-spin 6s linear infinite }
@keyframes pz-cycle-spin { to { transform: rotate(-360deg) } }
@media (max-width: 680px) {
  .pz-cycle__rail { grid-template-columns: 1fr }
  .pz-cycle__flow { width: 2px; min-width: 0; height: 30px; margin: 10px auto; justify-self: center; background: var(--border-strong) }
  .pz-cycle__flow span { background: linear-gradient(180deg, transparent, var(--accent), transparent); animation: pz-cycle-flow-v 2.4s linear infinite }
  .pz-cycle__back { display: none }
}
@keyframes pz-cycle-flow-v { 0% { transform: translateY(-100%) } 100% { transform: translateY(100%) } }

/* proof — four separated white cards, each a distinct motif */
.pz-proof { position: relative; display: grid; grid-template-columns: repeat(2, 1fr); gap: 18px; margin-top: 40px }
.pz-proof__item {
  position: relative; display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 24px; align-items: center;
  padding: 30px 30px; background: #fff; border: 1px solid var(--border-strong);
  clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 0 100%);
  filter: drop-shadow(0 6px 14px rgba(16,8,64,.07));
  transition: transform .35s var(--ease), border-color .35s var(--ease), filter .35s var(--ease);
}
.pz-proof__item::after { content: ""; position: absolute; top: 0; right: 0; width: 20px; height: 20px; background: var(--accent) }
.pz-proof__item:hover { transform: translateY(-4px); border-color: rgba(106,92,255,.5); filter: drop-shadow(0 18px 30px rgba(85,70,224,.25)) }
/* per-card motif panel — a light tinted readout, distinct per card */
.pz-proof__viz {
  position: relative; height: 92px; overflow: hidden;
  border: 1px solid rgba(106,92,255,.22);
  background: radial-gradient(rgba(106,92,255,.1) 1px, transparent 1px) 0 0 / 11px 11px, var(--accent-soft);
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
  transition: border-color .35s var(--ease);
}
.pz-proof__item:hover .pz-proof__viz { border-color: rgba(106,92,255,.45) }
.pz-mviz { display: block; width: 100%; height: 100%; color: var(--accent) }
.pz-mviz path { fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round }
.pz-mviz__ghost { opacity: .22 }
.pz-proof__body { min-width: 0 }
.pz-proof__head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px }
.pz-proof__ic {
  display: grid; place-items: center; width: 30px; height: 30px; color: var(--accent-deep);
  background: var(--accent-soft); border: 1px solid rgba(106,92,255,.3);
  clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 0 100%);
}
.pz-proof__ix { display: inline-flex; align-items: center; gap: 7px; font-family: var(--font-mono); font-size: .72rem; font-weight: 700; letter-spacing: .12em; color: var(--accent-deep) }
.pz-proof__ix i { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 8px 1px rgba(106,92,255,.55); animation: pz-proof-blink 1.9s steps(1, end) infinite }
@keyframes pz-proof-blink { 50% { opacity: .3 } }
/* motif animation — a lit segment travels each trace */
.pz-mviz--pulse .pz-mviz__trace { stroke-dasharray: 54 240; animation: pz-m-dash 2.6s linear infinite }
.pz-mviz--climb .pz-mviz__trace { stroke-dasharray: 46 260; animation: pz-m-dash 2.9s linear infinite }
.pz-mviz--split .pz-mviz__trace--trunk { stroke-dasharray: 16 56; animation: pz-m-dash 1.8s linear infinite }
.pz-mviz--split .pz-mviz__branches path { stroke-dasharray: 20 110; animation: pz-m-dash 2.3s linear infinite }
.pz-mviz--split .pz-mviz__branches path:nth-child(2) { animation-delay: .22s }
.pz-mviz--split .pz-mviz__branches path:nth-child(3) { animation-delay: .44s }
.pz-mviz--split .pz-mviz__nodes rect { animation: pz-m-blink 2.3s ease-in-out infinite }
.pz-mviz--split .pz-mviz__nodes rect:nth-child(2) { animation-delay: .22s }
.pz-mviz--split .pz-mviz__nodes rect:nth-child(3) { animation-delay: .44s }
.pz-mviz--orbit .pz-mviz__orbit { transform-box: view-box; transform-origin: 60px 24px; animation: pz-m-orbit 3.6s linear infinite }
.pz-mviz--orbit .pz-mviz__orbit--rev { animation-duration: 5.2s; animation-direction: reverse }
.pz-mviz__pulse { animation: pz-m-blink 1.8s ease-in-out infinite }
@keyframes pz-m-dash { to { stroke-dashoffset: -300 } }
@keyframes pz-m-blink { 0%, 100% { opacity: .35 } 50% { opacity: 1 } }
@keyframes pz-m-orbit { to { transform: rotate(360deg) } }
.pz-proof__item strong { display: block; font-family: var(--font-display); font-size: 1.22rem; font-weight: 700; letter-spacing: -.025em; line-height: 1.18; color: var(--ink) }
.pz-proof__d { display: block; margin-top: 10px; font-size: .9rem; line-height: 1.55; color: var(--ink-soft) }
@media (max-width: 760px) { .pz-proof { grid-template-columns: 1fr } }
@media (max-width: 440px) {
  .pz-proof__item { grid-template-columns: 1fr; gap: 16px; padding: 26px 24px }
  .pz-proof__viz { height: 72px }
}

/* reviews */
/* proof bar — a cohesive panel: stats with dividers + a partner footer strip */
.pz-proofbar { position: relative; max-width: 860px; margin: 44px auto 0; background: #fff; border: 1px solid var(--border-strong); clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 0 100%); filter: drop-shadow(0 10px 26px rgba(16,8,64,.08)) }
.pz-proofbar::after { content: ""; position: absolute; top: 0; right: 0; width: 20px; height: 20px; background: var(--accent) }
.pz-stats { display: grid; grid-template-columns: repeat(3, 1fr); margin: 0; padding: 34px 12px 30px }
.pz-stats > div { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; text-align: center; padding: 0 18px }
.pz-stats > div + div { border-left: 1px solid var(--border) }
.pz-stats dt { display: flex; align-items: baseline; justify-content: center; height: clamp(2.1rem, 3.6vw, 2.8rem); font-family: var(--font-display); font-size: clamp(2.1rem, 3.6vw, 2.8rem); font-weight: 700; letter-spacing: -.035em; line-height: 1; background: var(--grad-accent, var(--accent-deep)); -webkit-background-clip: text; background-clip: text; color: transparent }
.pz-stats dt span { margin-left: 3px; font-size: .64em; color: #f5b544; -webkit-text-fill-color: #f5b544 }
.pz-stats dd { margin: 11px 0 0; font-size: .85rem; font-weight: 600; color: var(--ink-soft) }
.pz-partners { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px 16px; margin: 0; padding: 18px 20px; border-top: 1px solid var(--border); background: var(--surface, #fafbff) }
.pz-partners__label { font-family: var(--font-mono); font-size: .64rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--muted) }
.pz-partners__chip { display: grid; place-items: center; min-width: 108px; height: 56px; padding: 10px 16px; background: #fff; border: 1px solid var(--border); border-radius: 10px }
.pz-partners__chip img { height: 30px; width: auto; max-width: 150px; object-fit: contain; display: block }
@media (max-width: 560px) {
  .pz-stats { grid-template-columns: 1fr; gap: 0; padding: 10px 12px }
  .pz-stats > div { padding: 18px 12px }
  .pz-stats > div + div { border-left: 0; border-top: 1px solid var(--border) }
}
.pz-reviews { list-style: none; margin: 40px auto 0; padding: 0; display: grid; grid-template-columns: minmax(0, 820px); justify-content: center; gap: 16px }
.pz-review { position: relative; display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 8px 24px; align-items: center; padding: 24px 28px 24px 24px; background: #fff; border: 1px solid var(--border-strong); border-left: 4px solid var(--accent); clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 0 100%) }
.pz-review::after { content: ""; position: absolute; top: 0; right: 0; width: 20px; height: 20px; background: var(--accent) }
.pz-review__photo { width: 104px; height: 128px; overflow: hidden; background: var(--accent-soft); clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%) }
.pz-review__photo img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 16% }
.pz-review blockquote { margin: 0; font-size: 1.08rem; line-height: 1.55; color: var(--ink) }
.pz-review mark { background: linear-gradient(transparent 60%, rgba(106,92,255,.28) 60%); color: inherit; padding: 0 1px }
.pz-review footer { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; margin-top: 16px }
.pz-review strong { font-family: var(--font-display); font-size: 1rem; font-weight: 700; letter-spacing: -.02em; color: var(--ink) }
.pz-review footer > span { color: var(--muted); font-size: .78rem }
.pz-review a { display: inline-flex; align-items: center; gap: 5px; color: var(--accent-deep); font-size: .78rem; font-weight: 650; text-decoration: none }
@media (max-width: 680px) { .pz-review { grid-template-columns: 1fr; padding: 20px } .pz-review__photo { width: 72px; height: 72px } }

/* faq */
.pz-faq__list { max-width: 760px; margin: 44px auto 0; border-top: 1px solid var(--border) }
.pz-faq__item { border-bottom: 1px solid var(--border) }
.pz-faq__item summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 4px; list-style: none; cursor: pointer; font-family: var(--font-display); font-size: 1.08rem; font-weight: 650; letter-spacing: -.015em; color: var(--ink); transition: color .2s var(--ease) }
.pz-faq__item summary::-webkit-details-marker { display: none }
.pz-faq__item summary:hover { color: var(--accent-deep) }
.pz-faq__sign { position: relative; flex: none; width: 15px; height: 15px }
.pz-faq__sign::before, .pz-faq__sign::after { content: ""; position: absolute; top: 50%; left: 50%; background: var(--accent-deep); transition: transform .25s var(--ease), opacity .25s var(--ease) }
.pz-faq__sign::before { width: 15px; height: 2px; transform: translate(-50%, -50%) }
.pz-faq__sign::after { width: 2px; height: 15px; transform: translate(-50%, -50%) }
.pz-faq__item[open] .pz-faq__sign::after { transform: translate(-50%, -50%) scaleY(0); opacity: 0 }
.pz-faq__item[open] summary { color: var(--accent-deep) }
.pz-faq__item p { margin: 0 0 22px; max-width: 64ch; font-size: 1rem; line-height: 1.65; color: var(--ink-soft) }
.pz-faq__item a { color: var(--accent-deep); font-weight: 650; text-decoration: underline; text-underline-offset: 2px }

/* close */
.pz-close { display: grid; grid-template-columns: 1.1fr .9fr; gap: 40px; align-items: center; padding-top: 112px }
.pz-close__sub { margin: 14px 0 0; max-width: 36ch; color: var(--ink-soft); font-size: 1.04rem; line-height: 1.5 }
.pz-close__row { margin-top: 28px; display: flex; flex-wrap: wrap; gap: 14px }
@media (max-width: 1040px) and (min-width: 641px) { .pz-steps { grid-template-columns: repeat(2, 1fr) } }
@media (max-width: 860px) {
  .pz-close { grid-template-columns: 1fr; gap: 32px }
  .pz-offers { grid-template-columns: 1fr }
}
@media (max-width: 640px) { .pz-steps { grid-template-columns: 1fr } }
@media (max-width: 680px) {
  .pz-hero { padding-top: 48px }
  .pz-sec, .pz-close { padding-top: 72px }
  .pz-hero__cta .sp-btn { width: 100% }
}

/* ── Motion ── */
@keyframes pz-in { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
.pz-hero > *:not(.pz-hero__bg) { opacity: 0; animation: pz-in .85s var(--ease) both }
.pz-hero__eyebrow { animation-delay: 0s }
.pz-hero h1 { animation-delay: .12s }
.pz-hero__sub { animation-delay: .28s }
.pz-hero__cta { animation-delay: .4s }
.pz-hero__feats { animation-delay: .52s }
/* the console scales and rises into view — the cinematic centerpiece */
@keyframes pz-stage-in { from { opacity: 0; transform: translateY(56px) scale(.94) } to { opacity: 1; transform: none } }
.pz-stage { opacity: 0; transform-origin: center top; animation: pz-stage-in 1.1s cubic-bezier(.16, 1, .3, 1) .45s both }

/* Scroll reveal — chrome's IntersectionObserver adds .in to [data-r]. Headlines
   and cards rise and settle with a touch of scale for a cinematic feel. */
.pz-sec[data-r] .pz-kicker { opacity: 0; transform: translateY(14px); transition: opacity .5s var(--ease), transform .5s var(--ease) }
.pz-sec[data-r] .pz-h2 { opacity: 0; transform: translateY(26px) scale(.985); transition: opacity .7s var(--ease), transform .7s var(--ease) }
.pz-sec[data-r].in .pz-kicker { opacity: 1; transform: none }
.pz-sec[data-r].in .pz-h2 { opacity: 1; transform: none; transition-delay: .08s }
.pz-sec[data-r] .pz-step, .pz-sec[data-r] .pz-offer, .pz-sec[data-r] .pz-review {
  opacity: 0; transform: translateY(28px) scale(.98); transition: opacity .6s var(--ease), transform .6s var(--ease);
}
.pz-sec[data-r].in .pz-step, .pz-sec[data-r].in .pz-offer, .pz-sec[data-r].in .pz-review { opacity: 1; transform: none }
.pz-sec[data-r].in .pz-step, .pz-sec[data-r].in .pz-offer { transition-delay: .16s }
.pz-sec[data-r].in .pz-step:nth-child(2) { transition-delay: .26s }
.pz-sec[data-r].in .pz-step:nth-child(3) { transition-delay: .36s }
.pz-sec[data-r].in .pz-step:nth-child(4) { transition-delay: .46s }
.pz-sec[data-r].in .pz-offer:nth-child(2) { transition-delay: .26s }
.pz-proof[data-r], .pz-close[data-r] { opacity: 0; transform: translateY(32px) scale(.99); transition: opacity .8s var(--ease), transform .8s var(--ease) }
.pz-proof[data-r].in, .pz-close[data-r].in { opacity: 1; transform: none }
/* the exam-vs-live cards converge from opposite sides, the "vs" pops between them */
.pz-sec[data-r] .pz-why__card { opacity: 0; transition: opacity .7s var(--ease), transform .7s var(--ease) }
.pz-sec[data-r] .pz-why__card--quiz { transform: translateX(-30px) }
.pz-sec[data-r] .pz-why__card--live { transform: translateX(30px) }
.pz-sec[data-r] .pz-why__vs { opacity: 0; transform: scale(.5); transition: opacity .5s var(--ease) .4s, transform .55s var(--ease) .4s }
.pz-sec[data-r].in .pz-why__card, .pz-sec[data-r].in .pz-why__vs { opacity: 1; transform: none }
.pz-sec[data-r].in .pz-why__card--live { transition-delay: .12s }
/* provenance cards and FAQ rows rise in sequence */
.pz-sec[data-r] .pz-proof__item, .pz-sec[data-r] .pz-faq__item { opacity: 0; transform: translateY(24px); transition: opacity .6s var(--ease), transform .6s var(--ease) }
.pz-sec[data-r].in .pz-proof__item, .pz-sec[data-r].in .pz-faq__item { opacity: 1; transform: none }
.pz-sec[data-r].in .pz-proof__item:nth-child(2) { transition-delay: .1s }
.pz-sec[data-r].in .pz-proof__item:nth-child(3) { transition-delay: .2s }
.pz-sec[data-r].in .pz-proof__item:nth-child(4) { transition-delay: .3s }
.pz-sec[data-r].in .pz-faq__item:nth-child(2) { transition-delay: .08s }
.pz-sec[data-r].in .pz-faq__item:nth-child(3) { transition-delay: .16s }
.pz-sec[data-r].in .pz-faq__item:nth-child(4) { transition-delay: .24s }
.pz-sec[data-r].in .pz-faq__item:nth-child(5) { transition-delay: .32s }

/* Cinematic scroll — parallax depth. Chromium scroll-driven animations only
   (purely decorative), with a plain static layout everywhere else. */
@supports (animation-timeline: scroll()) {
  @media (prefers-reduced-motion: no-preference) {
    /* backdrop drifts down (lagging the scroll) so it separates from the
       content into its own depth layer */
    @keyframes pz-par-bg { from { transform: translate(-50%, 0) } to { transform: translate(-50%, 100px) } }
    .pz-hero__bg { animation: pz-par-bg linear both; animation-timeline: scroll(root); animation-range: 0 800px }
  }
}

/* Micro-interactions */
.pz-step { transition: transform .35s var(--ease), border-color .35s var(--ease), filter .35s var(--ease) }
.pz-step:hover { transform: translateY(-4px); border-color: rgba(106,92,255,.5); filter: drop-shadow(0 16px 26px rgba(85,70,224,.2)) }

/* Console life */
/* the two alerts "arrive" in sequence as the console boots */
.sb-li--arrive1 { animation: sb-arrive .65s var(--ease) 1.4s both }
.sb-li--arrive2 { animation: sb-arrive .65s var(--ease) 1.95s both }
@keyframes sb-arrive { 0% { opacity: 0; transform: translateX(-18px) } 55% { opacity: 1 } 100% { transform: none } }
/* critical counter pops when the alert lands */
.sb-cell.is-p1 b { animation: sb-pop .7s var(--ease) 1.5s 1 }
@keyframes sb-pop { 0%, 100% { transform: none } 40% { transform: scale(1.22) } }
.sb-li__state i { animation: sb-dot 1.5s ease-out infinite }
@keyframes sb-dot { 0% { box-shadow: 0 0 0 0 rgba(248,113,113,.6) } 70% { box-shadow: 0 0 0 5px rgba(248,113,113,0) } 100% { box-shadow: 0 0 0 0 rgba(248,113,113,0) } }
.sb-prog i { transform-origin: left; animation: sb-fill 1.1s var(--ease) .6s both }
@keyframes sb-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }
/* ambient screen sweep — a live console */
.sb::after { content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none; background: linear-gradient(105deg, transparent 42%, rgba(85,70,224,.05) 50%, transparent 58%); transform: translateX(-120%); animation: sb-sweep 8s ease-in-out 2.4s infinite }
@keyframes sb-sweep { 0% { transform: translateX(-120%) } 26%, 100% { transform: translateX(120%) } }
/* submit button breathes */

@media (prefers-reduced-motion: reduce) {
  .pz-hero > *:not(.pz-hero__bg), .pz-stage,
  .pz-sec[data-r] .pz-kicker, .pz-sec[data-r] .pz-h2,
  .pz-sec[data-r] .pz-step, .pz-sec[data-r] .pz-offer, .pz-sec[data-r] .pz-review,
  .pz-sec[data-r] .pz-why__card, .pz-sec[data-r] .pz-why__vs,
  .pz-sec[data-r] .pz-proof__item, .pz-sec[data-r] .pz-faq__item,
  .pz-proof[data-r], .pz-close[data-r] {
    animation: none !important; opacity: 1 !important; transform: none !important; transition: none !important;
  }
  .sb-li--arrive1, .sb-li--arrive2, .sb-li__state i, .sb-prog i, .sb-cell.is-p1 b, .sb-submit { animation: none }
  .sb-li--nudge, .sb-resp.is-nudge .sb-steps > li:first-child .sb-step__n { animation: none }
  .sb::after { display: none }
  .pz-step:hover { transform: none }
  .pz-step__icon, .pz-step__icon--live, .pz-cycle__node { animation: none }
  .pz-cycle__badge svg { animation: none }
  .pz-cycle__flow span { animation: none; display: none }
  .pz-art__line, .pz-art__sweep, .pz-bg__line { animation: none; stroke-dasharray: none }
  .pz-art__ring { animation: none; opacity: 0 }
  .pz-bg__nodes circle, .pz-bg__packet, .pz-stage__cue i, .pz-hero h1 em::after { animation: none }
  .pz-proof__ix i { animation: none }
  .pz-mviz__trace, .pz-mviz__trace--trunk, .pz-mviz__branches path, .pz-mviz__nodes rect,
  .pz-mviz__orbit, .pz-mviz__pulse { animation: none }
  .pz-mviz__trace, .pz-mviz__trace--trunk, .pz-mviz__branches path { stroke-dasharray: none }
  .pz-proof::before { animation: none; display: none }
  .pz-bg__packet { display: none }
  .pz-hero h1 em::after { transform: scaleX(1) }
}
`;
