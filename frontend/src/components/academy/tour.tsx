"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckSquare,
  Clock,
  FileText,
  Flag,
  Flame,
  Gauge,
  Headset,
  Image,
  LayoutList,
  ListTree,
  Palette,
  PlayCircle,
  Route,
  Server,
  ShieldAlert,
  Ticket,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { persistPortalFlag } from "@/lib/academy-client";
import "./tour.css";

// First-run walkthroughs, one for each area of the portal.
//
// Each step points at the real thing on the page: the control is lit and the
// card sits beside it. A step whose target is not on the page is dropped before
// the run starts, so the walkthrough never describes furniture that is not
// there (an Explore account has no lab button, a locked week has no quiz).
// A step with no target, or any step on a phone, shows as a card in the middle
// of the screen instead.
//
// Each area's walkthrough shows once, the first time that area is opened, and
// is remembered on the account as well as in the browser, so a new device or a
// private window does not show it again. "Show me around this page" in the
// account menu runs the current page's one again.

type Tile = { sel?: string; icon: LucideIcon; title: string; body: string };
type Tour = {
  key: string;
  when: (path: string) => boolean;
  /** Below this many surviving steps the run is not worth opening. */
  min: number;
  /** The small label in the strip, above the run's name. */
  kicker: string;
  title: string;
  tiles: Tile[];
  /** Other walkthroughs this one already covers, marked seen with it. */
  covers?: string[];
};

const RAIL = '[data-tour="menu-desktop"], [data-tour="menu"]';
const PORTAL_KEY = "purvex.tour.walk.portal";

const HOME: Tour = {
  key: "purvex.tour.walk.home",
  when: (p) => p === "/range" || p === "/range/",
  min: 3,
  kicker: "Getting started",
  title: "Range",
  tiles: [
    {
      sel: '[data-tour="start"]',
      icon: Route,
      title: "Start with the first lesson",
      body: "Start with the lesson shown, then follow the course in order. Daily Desk tickets are extra practice.",
    },
    {
      sel: '[data-tour="readiness"]',
      icon: Gauge,
      title: "Readiness",
      body: "One score out of 100 · Open it to see what is behind",
    },
    {
      sel: '[data-tour="drills"]',
      icon: Flame,
      title: "The Desk",
      body: "Your ticket queue · A new ticket every day",
    },
    {
      sel: '[data-tour="path"]',
      icon: Route,
      title: "The course",
      body: "Fundamentals then a live directory then alerts and logs",
    },
    {
      sel: '[data-tour="lab"]',
      icon: Server,
      title: "Your lab",
      body: "Your own Windows domain controller and Ubuntu desktop in a browser tab",
    },
    {
      sel: '[data-tour="account"]',
      icon: Headset,
      title: "Account",
      body: "Coach · Readiness · Portfolio · Get help · Show me around · Sign out",
    },
  ],
};

// Shown on any other page in the portal, where the body changes but the header
// and the course menu do not.
const PORTAL: Tour = {
  key: PORTAL_KEY,
  when: (p) => p.startsWith("/range") && p.replace(/\/$/, "") !== "/range",
  min: 2,
  kicker: "Getting started",
  title: "Around the portal",
  tiles: [
    {
      sel: RAIL,
      icon: ListTree,
      title: "Course menu",
      body: "Every week in order · Finished ones are ticked",
    },
    {
      sel: '[data-tour="lab"]',
      icon: Server,
      title: "Your lab",
      body: "Start or open your lab from any page",
    },
    {
      sel: '[data-tour="account"]',
      icon: Headset,
      title: "Account",
      body: "Coach · Readiness · Portfolio · Get help · Show me around · Sign out",
    },
    {
      sel: '[data-tour="theme"]',
      icon: Palette,
      title: "Light or dark",
      body: "Range remembers whichever you pick",
    },
  ],
};

// The drills page carries four separate things, and the numbered rows do not
// say much about what any of them are until you open one.
const DRILLS: Tour = {
  key: "purvex.tour.walk.desk",
  when: (p) => p.startsWith("/range/drill"),
  min: 3,
  kicker: "Getting started",
  title: "The Desk",
  tiles: [
    {
      sel: '[data-tour="case"]',
      icon: PlayCircle,
      title: "A ticket a day",
      body: "One new ticket from your own lab every day",
    },
    {
      sel: '[data-tour="ctf"]',
      icon: Flag,
      title: "The weekly alert",
      body: "One hard security alert a week · A new one every Monday",
    },
    {
      sel: '[data-tour="shift"]',
      icon: Clock,
      title: "Clock in",
      body: "Thirty minutes live · Work the highest priority first",
    },
  ],
};

// A week's page: one long page, with a pinned chapter bar and a map of the
// week near the top.
const LESSON: Tour = {
  key: "purvex.tour.walk.week",
  when: (p) => /^\/range\/phase-[^/]+\/[^/]+\/?$/.test(p),
  min: 3,
  kicker: "Getting started",
  title: "Reading a week",
  covers: [PORTAL_KEY],
  tiles: [
    {
      sel: '[data-tour="week-bar"]',
      icon: LayoutList,
      title: "The chapter bar",
      body: "Stays pinned while you read · Back, next, and every chapter under All chapters",
    },
    {
      sel: '[data-tour="week-map"]',
      icon: Route,
      title: "This week at a glance",
      body: "Every chapter, quiz and case · Click one to jump to it",
    },
    {
      sel: '[data-tour="complete"]',
      icon: CheckSquare,
      title: "Finishing the week",
      body: "Shows what is left · Ticks itself once the case and quiz are done",
    },
    {
      sel: '[data-tour="up-next"]',
      icon: ArrowRight,
      title: "Up next",
      body: "The end of each chapter takes you straight to the next",
    },
    {
      sel: RAIL,
      icon: ListTree,
      title: "Course menu",
      body: "Every week in order · Finished ones are ticked",
    },
    {
      sel: '[data-tour="lab"]',
      icon: Server,
      title: "Your lab",
      body: "Start or open your lab from any page",
    },
  ],
};

// Phase 2: the SOC Center, inside the portal.
const PHASE2: Tour = {
  key: "purvex.tour.walk.soc",
  when: (p) => /^\/range\/phase-2\/?$/.test(p),
  min: 2,
  kicker: "Phase 2 preview",
  title: "SOC Center",
  covers: [PORTAL_KEY],
  tiles: [
    {
      sel: '[data-tour="soc-try"]',
      icon: PlayCircle,
      title: "Try Case 1 now",
      body: "Runs on sample data in a Sentinel console · Nothing to set up",
    },
    {
      sel: '[data-tour="soc-chain"]',
      icon: Route,
      title: "The kill chain",
      body: "Seven cases follow one intrusion, one stage each · Closing one opens the next",
    },
    {
      sel: '[data-tour="soc-cases"] .is-open',
      icon: Flag,
      title: "The cases",
      body: "Case 1 is open · Cases 2 to 7 and Solo Cases open when Phase 2 launches",
    },
    {
      sel: '[data-tour="soc-notify"]',
      icon: Clock,
      title: "Hear when it opens",
      body: "One email when Phase 2 launches",
    },
    {
      sel: '[data-tour="rail-phase-2"]',
      icon: ListTree,
      title: "Phase 2 in the menu",
      body: "Opens the cases here in the side panel · Jump straight to one",
    },
  ],
};

const READINESS: Tour = {
  key: "purvex.tour.walk.readiness",
  when: (p) => p.startsWith("/range/readiness"),
  min: 2,
  kicker: "Getting started",
  title: "Readiness",
  tiles: [
    {
      sel: '[data-tour="ready-score"]',
      icon: Gauge,
      title: "One score",
      body: "Out of 100 · It starts at zero and climbs as you work",
    },
    {
      sel: '[data-tour="ready-rank"]',
      icon: BadgeCheck,
      title: "Rank",
      body: "Where you stand now and what the next rank takes",
    },
    {
      sel: '[data-tour="ready-comps"]',
      icon: Route,
      title: "Competencies",
      body: "Core job skills, each proven in your own lab",
    },
    {
      sel: '[data-tour="ready-log"]',
      icon: FileText,
      title: "Mission log",
      body: "Every attempt as a hiring manager sees it",
    },
  ],
};

const PORTFOLIO: Tour = {
  key: "purvex.tour.walk.portfolio",
  when: (p) => p.startsWith("/range/portfolio"),
  min: 2,
  kicker: "Getting started",
  title: "Portfolio",
  tiles: [
    {
      sel: '[data-tour="pf-views"]',
      icon: Image,
      title: "Two views",
      body: "Edit your portfolio, or see it the way an employer will",
    },
    {
      icon: FileText,
      title: "Resume bullets",
      body: "Written from your finished work for a CV or LinkedIn",
    },
    {
      icon: Image,
      title: "Screenshots",
      body: "Evidence from your own lab that a hiring manager can see",
    },
    {
      sel: '[data-tour="pf-share"]',
      icon: BadgeCheck,
      title: "Share it",
      body: "Publish a public page employers can check",
    },
  ],
};

const SHIFT: Tour = {
  key: "purvex.tour.walk.shift",
  when: (p) => p.startsWith("/range/shift"),
  min: 2,
  kicker: "Getting started",
  title: "Shift",
  tiles: [
    {
      sel: '[data-tour="shift-rules"]',
      icon: ShieldAlert,
      title: "How a shift runs",
      body: "Thirty minutes · Three incidents fire into your own lab",
    },
    {
      icon: Ticket,
      title: "Tickets arrive on their own",
      body: "They land while you are still working the last one",
    },
    {
      icon: Timer,
      title: "Every ticket has a clock",
      body: "Critical first then High then Routine",
    },
    {
      icon: Server,
      title: "Fixed in the lab not on paper",
      body: "A ticket closes when the change is real in your directory",
    },
  ],
};

// Most specific first. PORTAL is the fallback for any page in the portal
// that has no walkthrough of its own, so it has to stay last.
const TOURS: Tour[] = [HOME, DRILLS, READINESS, PORTFOLIO, SHIFT, PHASE2, LESSON, PORTAL];

/** Storage can throw in a private window, so a failed read means "show it". */
function seen(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
/** Remembered here and on the account, so another device does not repeat it. */
function markSeen(key: string) {
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    /* a walkthrough that repeats beats one that crashes */
  }
  persistPortalFlag(key);
}

/** The first element the selector matches that is actually rendered. A hidden
 *  element still matches, so size is what decides. */
function findTarget(sel?: string): HTMLElement | null {
  if (!sel) return null;
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/** Below this width every step is a centred card: there is no room beside a
 *  control for a card that does not cover it. */
const NARROW = 720;
const CARD_W = 380;
const GAP = 14;
const EDGE = 12;
/** Room the lit outline gets around its control. */
const PAD = 6;

type Box = { top: number; left: number; width: number; height: number };

/** Brings the control into view, with room above or below it for the card,
 *  clear of the sticky header. */
function reveal(el: HTMLElement, ch: number) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const chrome = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ax-chrome")) || 72;
  // Controls in a fixed header or drawer do not move with the page.
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    if (getComputedStyle(n).position === "fixed") return;
  }
  const room = vh - chrome - 2 * EDGE;
  const need = r.height + GAP + ch;
  const fits = r.bottom + GAP + ch <= vh - EDGE || r.top - GAP - ch >= chrome + EDGE;
  if (r.top >= chrome + EDGE && r.bottom <= vh - EDGE && fits) return;
  // Room for both: the pair sits mid-screen. Too tall for both: the top of the
  // control sits under the header and the card goes where it can.
  const y = need <= room ? r.top - chrome - EDGE - (room - need) / 2 : r.top - chrome - 24;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: window.scrollY + y, behavior: reduce ? "auto" : "smooth" });
}

/** Where the card goes: under the control, else over it, else beside it. */
function place(b: Box, cw: number, ch: number) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const x = (v: number) => Math.min(Math.max(v, EDGE), vw - cw - EDGE);
  const y = (v: number) => Math.min(Math.max(v, EDGE), vh - ch - EDGE);
  const below = b.top + b.height + GAP;
  if (below + ch <= vh - EDGE) return { top: below, left: x(b.left) };
  const above = b.top - GAP - ch;
  if (above >= EDGE) return { top: above, left: x(b.left) };
  const right = b.left + b.width + GAP;
  if (right + cw <= vw - EDGE) return { top: y(b.top), left: right };
  const left = b.left - GAP - cw;
  if (left >= EDGE) return { top: y(b.top), left };
  return { top: vh - ch - EDGE, left: x((vw - cw) / 2) };
}

/** The card is portaled to <body>, a sibling of .academy-bg rather than a child,
 *  so the portal's tokens are out of scope. Only the brand accent is copied
 *  across, because that is the one value this must not get wrong. The rest of
 *  the palette is the card's own, keyed off the theme. */
function useAcademySkin(): { skin: React.CSSProperties; theme: "light" | "dark" } {
  const [skin, setSkin] = useState<React.CSSProperties>({});
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => {
    const root = document.querySelector(".academy-bg");
    if (!root) return;
    const read = () => {
      setTheme(root.getAttribute("data-academy-theme") === "dark" ? "dark" : "light");
      const accent = window.getComputedStyle(root).getPropertyValue("--rd-accent").trim();
      setSkin(accent ? ({ "--tour-accent": accent } as React.CSSProperties) : {});
    };
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-academy-theme", "style", "class"] });
    return () => obs.disconnect();
  }, []);
  return { skin, theme };
}

export function AcademyTour() {
  const pathname = usePathname() ?? "";
  const { skin } = useAcademySkin();
  const [run, setRun] = useState<{ tour: Tour; steps: Tile[] } | null>(null);
  const [i, setI] = useState(0);
  const [replay, setReplay] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [cardH, setCardH] = useState(230);
  const card = useRef<HTMLDivElement>(null);
  const path = useRef(pathname);
  const forced = useRef(false);
  // The account's seen walkthroughs are copied into the browser when the
  // portal loads. Wait for that, or a new device would repeat them.
  const [synced, setSynced] = useState(
    () => typeof window !== "undefined" && Boolean((window as { __purvexPortalSynced?: boolean }).__purvexPortalSynced)
  );

  useEffect(() => {
    path.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (synced) return;
    const on = () => setSynced(true);
    window.addEventListener("purvex:portal-synced", on);
    const id = window.setTimeout(on, 4000);
    return () => {
      window.removeEventListener("purvex:portal-synced", on);
      window.clearTimeout(id);
    };
  }, [synced]);

  // "Show me around this page" runs this page's walkthrough again.
  useEffect(() => {
    const onReplay = () => {
      const tour = TOURS.find((t) => t.when(path.current));
      if (!tour) return;
      try {
        window.localStorage.removeItem(tour.key);
      } catch {
        /* nothing to clear */
      }
      forced.current = true;
      setSynced(true);
      setReplay((n) => n + 1);
    };
    window.addEventListener("purvex:tour-replay", onReplay);
    return () => window.removeEventListener("purvex:tour-replay", onReplay);
  }, []);

  useEffect(() => {
    if (!synced) return;
    // The first walkthrough that fits this page, and only if it is unseen.
    // Falling through to PORTAL after a page's own one was seen would show the
    // same course menu twice.
    const tour = TOURS.find((t) => t.when(pathname));
    if (!tour || seen(tour.key)) return;
    // The page needs a moment to finish rendering before its controls can be
    // found. A replay is a deliberate click, so it waits far less.
    const id = window.setTimeout(() => {
      const steps = tour.tiles.filter((t) => !t.sel || findTarget(t.sel));
      const min = forced.current ? 1 : tour.min;
      forced.current = false;
      if (steps.length >= min) {
        setI(0);
        setRun({ tour, steps });
      } else markSeen(tour.key);
    }, replay ? 80 : 900);
    return () => window.clearTimeout(id);
  }, [pathname, replay, synced]);

  // Light the current step's control and keep the light on it while the page
  // scrolls into place or reflows. One measure a frame is cheap and catches
  // sticky bars and smooth scrolling that events alone would miss.
  const step = run?.steps[i];
  useEffect(() => {
    if (!step) return;
    const el = findTarget(step.sel);
    if (!el || window.innerWidth < NARROW) {
      const raf = window.requestAnimationFrame(() => setBox(null));
      return () => window.cancelAnimationFrame(raf);
    }
    reveal(el, cardH);
    let raf = 0;
    let last = "";
    const tick = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const top = Math.max(r.top - PAD, 4);
      const bottom = Math.min(r.bottom + PAD, vh - 4);
      const next = { top, left: r.left - PAD, width: r.width + PAD * 2, height: Math.max(bottom - top, 24) };
      const sig = `${Math.round(next.top)},${Math.round(next.left)},${Math.round(next.width)},${Math.round(next.height)}`;
      if (sig !== last) {
        last = sig;
        setBox(next);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  // cardH is read once per step on purpose: re-scrolling as the card is
  // measured would jolt the page.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const lit = box !== null;
  useLayoutEffect(() => {
    if (card.current) setCardH(card.current.offsetHeight);
  }, [i, run, lit]);

  useEffect(() => {
    if (!run) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finish(run.tour);
        setRun(null);
      }
      if (e.key === "ArrowRight") setI((n) => Math.min(run.steps.length - 1, n + 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [run]);

  if (!run || !step || typeof document === "undefined") return null;

  const close = () => {
    finish(run.tour);
    setRun(null);
    setBox(null);
  };

  const steps = run.steps;
  const last = i + 1 === steps.length;
  const Icon = step.icon;
  const cw = Math.min(CARD_W, window.innerWidth - EDGE * 2);
  const at = box ? place(box, cw, cardH) : null;

  return createPortal(
    <div className={`tour${box ? " tour--lit" : ""}`} style={skin} role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* Clicks outside the card do nothing: Skip and Escape close it, so a
          stray click does not throw away a walkthrough that shows once. */}
      <div className="tour__scrim" aria-hidden="true" />
      {box && <div className="tour__spot" style={box} aria-hidden="true" />}

      <div className="tour__card" ref={card} style={at ? { top: at.top, left: at.left, width: cw } : undefined}>
        <header className="tour__strip">
          <span className="tour__kicker">{run.tour.kicker}</span>
          <strong>{run.tour.title}</strong>
          <span className="tour__count">
            {i + 1} / {steps.length}
          </span>
          <button type="button" className="tour__skip" onClick={close}>
            Skip
          </button>
        </header>

        {/* key on the index so each step fades in rather than swapping text
            under a static frame. */}
        <div className="tour__main" key={i}>
          <span className="tour__ic" aria-hidden="true">
            <Icon className={box ? "h-5 w-5" : "h-7 w-7"} />
          </span>
          <h2 id="tour-title">{step.title}</h2>
          <p className="tour__lede">{step.body}</p>
        </div>

        <footer className="tour__foot">
          <span className="tour__dots">
            {steps.map((st, n) => (
              <button
                key={st.title}
                type="button"
                className={n === i ? "is-on" : n < i ? "is-past" : ""}
                aria-label={`Step ${n + 1} of ${steps.length}: ${st.title}`}
                aria-current={n === i}
                onClick={() => setI(n)}
              />
            ))}
          </span>
          <span className="tour__btns">
            {i > 0 && (
              <button type="button" className="tour__back" onClick={() => setI(Math.max(0, i - 1))}>
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            )}
            <button type="button" className="tour__go" onClick={() => (last ? close() : setI(i + 1))}>
              {last ? "Got it" : "Next"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </span>
        </footer>
      </div>
    </div>,
    document.body
  );
}

/** Marks a walkthrough seen, with any it already covers. */
function finish(tour: Tour) {
  markSeen(tour.key);
  for (const k of tour.covers ?? []) markSeen(k);
}
