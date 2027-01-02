"use client";

// Phase 2 SOC case console: one case, six steps, on the student's own lab
// and Sentinel workspace. Each case's words and sample data come from
// soc-cases.tsx (caseDef); the console itself is the same for every case.

import { Fragment, useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Bot, Check, Circle, Clock, Compass, Database, ExternalLink, Eye, EyeOff, FileText,
  Fingerprint, Flag, Gavel, Lightbulb, LifeBuoy, ListOrdered, Loader2, MessageSquare, Moon, Play, Plus, Radio, RotateCw, Route, Search, Send, Server,
  Shield, ShieldCheck, Shuffle, Siren, Sparkles, Sun, Target, Terminal, Trash2, Trophy, User, X, Zap, type LucideIcon,
} from "lucide-react";
import { persistPortalFlag } from "@/lib/academy-client";
import { CaseFace, CoachFace } from "./case-face";
import { CaseGuide } from "./case-guide";
import { CoachChat, CoachHeader } from "./coach-chat";
import { HostedLabButton } from "./hosted-lab-button";
import { useCoach } from "./coach-context";
import { CASE_DEMO, type CaseVariant, type SocCaseDef } from "./soc-cases";
import "./soc-mission.css";

import type { CaseStepId } from "./soc-cases";
type StepId = CaseStepId;

const STEPS: { id: StepId; title: string; icon: LucideIcon; short: string }[] = [
  { id: 1, title: "Read the brief", icon: BookOpen, short: "Brief" },
  { id: 2, title: "Replay the activity", icon: Terminal, short: "Replay" },
  { id: 3, title: "Hunt the activity in Sentinel", icon: Search, short: "Hunt" },
  { id: 4, title: "Build a detection rule", icon: ShieldCheck, short: "Detection" },
  { id: 5, title: "Triage the incident", icon: Siren, short: "Triage" },
  { id: 6, title: "Write the incident report", icon: FileText, short: "Report" },
];

const MAX_TRIES = 5;
/** Under purvex.tour.* so the portal restores it from the account on a new device. */
const CASE_GUIDE_KEY = "purvex.tour.case-guide";

const norm = (s: string) => s.trim().toLowerCase().replace(/^gtf\{|\}$/g, "").replace(/[\s._\-/\\]+/g, "");
const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** A ring of small squares that fly out from a point: purely CSS, driven by two custom properties. */
function Burst({ count = 16 }: { count?: number }) {
  return (
    <span className="sm-burst" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ "--a": `${(i * 360) / count}deg`, "--d": `${44 + (i % 3) * 16}px`, "--dl": `${(i % 4) * 25}ms` } as CSSProperties} />
      ))}
    </span>
  );
}

/** True when the student has asked their system for less motion. */
const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The lab's Microsoft Defender XDR tenant. The hunt runs in advanced hunting
// (DeviceProcessEvents etc., where command-line activity lands once a lab host
// is onboarded to Defender for Endpoint); triage works the incident queue. The
// tenant id is not a secret, but it can move to NEXT_PUBLIC_DEFENDER_TID if this
// repo should not carry it.
const DEFENDER_TID = "175a4ab8-bcb2-4229-9d91-052b78bb6f06";
const DEFENDER_HUNT_URL = `https://security.microsoft.com/v2/advanced-hunting?tid=${DEFENDER_TID}`;
const DEFENDER_INCIDENTS_URL = `https://security.microsoft.com/incidents?tid=${DEFENDER_TID}`;

type Pipe = "idle" | "replay" | "waiting" | "raised" | "lookalike" | "quiet" | "pass";
const PIPE_ORDER: Pipe[] = ["idle", "replay", "waiting", "raised", "lookalike", "quiet", "pass"];

/** KQL: pipe operators dimmed, the operator after them in purple, strings in green. */
function Kql({ code }: { code: string }) {
  return (
    <>
      {code.split("\n").map((line, li) => {
        const parts = line.split(/(@?"[^"]*"|^\| \w+)/g).filter(Boolean);
        return (
          <Fragment key={li}>
            {parts.map((p, i) =>
              p.startsWith("| ") ? <Fragment key={i}><span className="op">| </span><span className="kw">{p.slice(2)}</span></Fragment>
                : /^@?"/.test(p) ? <span key={i} className="str">{p}</span>
                : <span key={i}>{p}</span>,
            )}
            {"\n"}
          </Fragment>
        );
      })}
    </>
  );
}

/** One-line KQL for the query history: operators after pipes in purple, strings in green. */
function KqlInline({ code }: { code: string }) {
  return (
    <>
      {code.split(/(\| \w+|"[^"]*")/g).filter(Boolean).map((p, i) =>
        p.startsWith("| ") ? <Fragment key={i}><span className="op">| </span><span className="kw">{p.slice(2)}</span></Fragment>
          : p.startsWith('"') ? <span key={i} className="str">{p}</span>
          : <span key={i}>{p}</span>,
      )}
    </>
  );
}

/**
 * demo: the design review controls (/dev). preview: the live portal before the
 * Sentinel back end exists, Case 1 on sample data, with the steps that would
 * wait on the student's lab simulated by a labelled button and nothing saved.
 */
export function SocMission({ demo = false, preview = false, live = false, onExit, onNext, onHuntComplete, onReplay, onReset, onDraftReport, onRunDetection, onDeployDetection, initialVariant, caseDef = CASE_DEMO }: { demo?: boolean; preview?: boolean; live?: boolean; onExit?: () => void; onNext?: () => void; onHuntComplete?: (answers: Record<string, string>) => void; onReplay?: () => Promise<CaseVariant | string>; onReset?: () => Promise<string | null>; onDraftReport?: (findings: Record<string, string>) => Promise<{ draft?: string; error?: string }>; onRunDetection?: (kql: string) => Promise<{ ok: boolean; count?: number; detail?: string }>; onDeployDetection?: (input: { name: string; kql: string; severity: string }) => Promise<{ ok: boolean; detail?: string }>; initialVariant?: CaseVariant | null; caseDef?: SocCaseDef }) {
  const DEMO = caseDef;
  const VARIANTS = caseDef.variants;
  const P = caseDef.person;
  // When the lead speaks: the brief, then each step, then the close.
  const T = caseDef.clock ?? ["13:58", "13:59", "14:01", "14:12", "14:22", "14:27", "14:34"];
  /** Nine seconds apart from the burst's start. Carried into minutes and hours
   *  rather than printed straight into the seconds field, which gave a seventh
   *  event the time 08:47:66. */
  const eventTime = (i: number) => {
    const [hh, mm] = caseDef.burstAt.split(":").map(Number);
    const total = hh * 3600 + mm * 60 + 12 + i * 9;
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(Math.floor(total / 3600) % 24)}:${p(Math.floor(total / 60) % 60)}:${p(total % 60)}`;
  };
  /** Every case runs on its own shift: Week 0 opens at 06:10, Week 7 at 13:00.
   *  The case log and the rule panel used to be stamped with Week 1's
   *  afternoon, so a 06:10 alert logged its findings at 14:05. These place a
   *  moment on the case's own clock instead, between two of its messages. */
  const mins = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const clock = (total: number) => `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  /** Step n of the way from a to b, so n findings land in order between two messages. */
  const between = (a: string, b: string, n: number, of: number) => clock(mins(a) + Math.round(((mins(b) - mins(a)) * (n + 1)) / (of + 1)));
  const ruleAt = between(T[3], T[4], 0, 1);
  const raisedAt = T[4];
  // Controls that stand in for the student's real lab and workspace. In live
  // mode the hunt runs on the real plant, but the Sentinel-backed steps
  // (detection, triage, report) are still simulated until that integration.
  const sim = demo || preview || live;
  const simTag = preview ? "Preview" : "Demo";
  // The console owns its own theme and opens dark, so it is reliably the dark
  // immersive workspace regardless of the academy shell's global light/dark
  // (the shell writes <html data-academy-theme> from a parent effect that would
  // otherwise clobber a child-set value on a fresh page load). The toggle flips
  // this and also writes <html> so portaled pieces (Coach, panels) follow.
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [step, setStep] = useState<StepId>(1);
  const [done, setDone] = useState<Set<StepId>>(new Set());
  const [elapsed, setElapsed] = useState(0);

  // step 2
  // Each run opens on a random variant, so the replayed attack is not always
  // the same one. In production Range assigns the variant from the run record.
  const [variant, setVariant] = useState(() => Math.floor(Math.random() * caseDef.variants.length));
  const [building, setBuilding] = useState(false);
  // With onReplay the recorded session does not exist until the student runs
  // it: the run happens on their own domain controller and Range reads back
  // what it did, so there are no commands to show beforehand. The placeholder
  // keeps every V.* read below valid while step 2 shows its own empty state,
  // and nothing from it reaches the screen before the real one lands.
  const [liveVariant, setLiveVariant] = useState<CaseVariant | null>(initialVariant ?? null);
  const [running, setRunning] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [runErr, setRunErr] = useState("");
  // When a genuine run came back, so the recorded session can show its own
  // wall-clock provenance rather than reading like the written sample. Only set
  // on an onReplay run we watched finish; null for preview, demo and a restored
  // prior run, where we have no real moment to stand behind.
  const [ranAt, setRanAt] = useState<number | null>(null);
  const pending = Boolean(onReplay) && !liveVariant;
  // Step 2 has nothing of its own to show while it waits for a run, whether
  // that is the first one or a replacement for a run already on screen.
  const showEmpty = pending || running;
  // A run takes the better part of a minute: the script signs in as the actor,
  // runs the reads, then waits on the domain controller to audit them before
  // reporting back. Without a count that is a spinner and a guess.
  const [runSecs, setRunSecs] = useState(0);
  const V = liveVariant ?? VARIANTS[variant];
  const [seen, setSeen] = useState(() => (initialVariant ? initialVariant.commands.length : 0));
  const [watching, setWatching] = useState(false);
  // The recorded session is sealed so the hunt stays the student's to solve, but
  // they can choose to read what actually ran -- a deliberate peek, not the default.
  const [revealed, setRevealed] = useState(false);
  // step 3
  const [guesses, setGuesses] = useState<Record<string, string>>({});
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [tries, setTries] = useState<Record<string, number>>({});
  const [missMsg, setMissMsg] = useState<Record<string, string>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState<string | null>(null);
  const [win, setWin] = useState<string | null>(null);
  const [firstTry, setFirstTry] = useState(false);
  /** The flag whose answer is being shown, right after the last try is spent. */
  const [shown, setShown] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  // Rewards: a toast for every verified step.
  const [toast, setToast] = useState<{ n: number; title: string; sub: string; icon: LucideIcon } | null>(null);
  const [focusFlag, setFocusFlag] = useState<string | null>(null);
  // step 4
  const [ruleFound, setRuleFound] = useState(false);
  const [pipe, setPipe] = useState<Pipe>("idle");
  // Live build-a-detection: the student authors a rule, runs it against their
  // own workspace to see it fire, then deploys it as a real Sentinel rule. The
  // query box is seeded from the case's starter rule for them to edit.
  const [ruleName, setRuleName] = useState(caseDef.rule.name);
  const [ruleKql, setRuleKql] = useState(caseDef.rule.kql);
  const [ruleSeverity, setRuleSeverity] = useState("Medium");
  const [runBusy, setRunBusy] = useState(false);
  const [runRes, setRunRes] = useState<{ ok: boolean; count?: number; detail?: string } | null>(null);
  const [deployBusy, setDeployBusy] = useState(false);
  const [deployed, setDeployed] = useState(false);
  const [deployMsg, setDeployMsg] = useState("");
  // step 5
  const [triaged, setTriaged] = useState(false);
  const [checking, setChecking] = useState(false);
  // step 6
  const [summary, setSummary] = useState("");
  const [timeline, setTimeline] = useState<{ t: string; e: string }[]>([
    caseDef.timelineSeed(initialVariant ?? VARIANTS[variant]),
    { t: "", e: "" },
  ]);
  const [iocs, setIocs] = useState("");
  const [decision, setDecision] = useState<"" | "close" | "contain" | "escalate">("");
  const [escNote, setEscNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  // The write-up assistant: AI drafts the report from the student's own findings
  // (their step-3 flag answers), they verify and sign off. Live mode only, and
  // only when the handler is wired; preview and demo keep the blank form.
  const [drafting, setDrafting] = useState(false);
  const [draftErr, setDraftErr] = useState("");
  const runDraft = async () => {
    if (!onDraftReport || drafting) return;
    setDrafting(true);
    setDraftErr("");
    try {
      const r = await onDraftReport(guesses);
      if (r.draft) setSummary(r.draft);
      else setDraftErr(r.error || "Could not draft the report. Try again in a moment.");
    } catch {
      setDraftErr("Could not reach Range. Check your connection and try again.");
    } finally {
      setDrafting(false);
    }
  };
  const liveDetect = live && Boolean(onRunDetection);
  const runDetect = async () => {
    if (!onRunDetection || runBusy) return;
    setRunBusy(true);
    setRunRes(null);
    try {
      setRunRes(await onRunDetection(ruleKql));
    } catch {
      setRunRes({ ok: false, detail: "Could not reach your workspace. Try again in a moment." });
    } finally {
      setRunBusy(false);
    }
  };
  const deployDetect = async () => {
    if (!onDeployDetection || deployBusy) return;
    setDeployBusy(true);
    setDeployMsg("");
    try {
      const r = await onDeployDetection({ name: ruleName, kql: ruleKql, severity: ruleSeverity });
      if (r.ok) setDeployed(true);
      else setDeployMsg(r.detail || "Could not deploy the rule.");
    } catch {
      setDeployMsg("Could not reach your workspace. Try again in a moment.");
    } finally {
      setDeployBusy(false);
    }
  };
  // Coach
  const [coachOpen, setCoachOpen] = useState(false);
  // "How a case works": shown on a first visit, and again from Guide in the header.
  const [guideOpen, setGuideOpen] = useState(false);
  const [stuckOpen, setStuckOpen] = useState(false);
  const [previewHidden, setPreviewHidden] = useState(false);
  // Step 1's checklist ticks "read" once the end of the brief has been on screen.
  const [briefSeen, setBriefSeen] = useState(false);
  const briefEnd = useRef<HTMLDivElement | null>(null);
  // The SOC Center is meant to open as the dark, immersive workspace. Force the
  // academy theme to dark on mount and restore what it was on the way out, so
  // the console feels like its own space without flipping the rest of the portal.
  // The sun/moon toggle still works while inside.
  useEffect(() => {
    const root = document.documentElement;
    const prev = root.dataset.academyTheme === "dark" ? "dark" : "light";
    root.dataset.academyTheme = theme;
    return () => { root.dataset.academyTheme = prev; };
  }, [theme]);
  // Cinematic power-on: the console assembles from the void once on mount. The
  // class drives the boot animation, then clears so it never replays mid-case.
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    // Always clear via a timer so we never setState synchronously in the effect.
    // Under reduced motion the class is gone almost at once and the boot CSS is
    // disabled anyway, so nothing animates.
    const t = setTimeout(() => setBooting(false), calm() ? 0 : 1200);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const el = briefEnd.current;
    if (!el || briefSeen) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setBriefSeen(true); }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [step, briefSeen]);
  const [coachClosing, setCoachClosing] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  // Coach is the same PurveX Coach as everywhere else in Range: one real
  // conversation, the daily question limit included, not a scripted replay.
  const { busy: coachBusy, send: sendCoach, setPlace } = useCoach();

  const solvedCount = DEMO.flags.filter((f) => solved[f.id]).length;
  /** A flag nobody can answer any more: five misses and the answer is shown.
   *  It still counts as finished, or the case would be unwinnable from one
   *  bad run of guesses. "Captured" stays honest and counts only the ones
   *  the student actually got. */
  const spent = (id: string) => !solved[id] && (tries[id] ?? 0) >= MAX_TRIES;
  const flagsLeft = DEMO.flags.filter((f) => !solved[f.id] && !spent(f.id)).length;
  const activeFlag = focusFlag && !solved[focusFlag] && !spent(focusFlag) ? focusFlag : DEMO.flags.find((f) => !solved[f.id] && !spent(f.id))?.id;
  const queries = DEMO.queries.map((q) => ({ ...q, q: q.q.replace("{last}", V.account.split(".")[1]) }));
  const queriesSeen = queries.length + solvedCount;
  const complete = done.size === 6;

  // Live mode: once all ten flags are solved, hand the answers up so the wrapper
  // records the hunt score server-side. Fire once.
  const huntSent = useRef(false);
  useEffect(() => {
    if (live && onHuntComplete && !huntSent.current && DEMO.flags.length > 0 && flagsLeft === 0) {
      huntSent.current = true;
      onHuntComplete(guesses);
    }
  }, [live, onHuntComplete, flagsLeft, DEMO.flags.length, guesses]);
  const started = done.has(1);
  const verified = ([2, 3, 4, 5, 6] as StepId[]).filter((id) => done.has(id)).length;

  const celebrate = (title: string, sub: string, icon: LucideIcon) => {
    const n = Date.now();
    setToast({ n, title, sub, icon });
    setTimeout(() => setToast((t) => (t?.n === n ? null : t)), 3000);
  };

  const STEP_WIN: Partial<Record<StepId, [string, string, LucideIcon]>> = {
    2: ["Session run", "The activity is on your domain controller", Terminal],
    3: ["Hunt complete", "Every flag drawn from your own telemetry", Search],
    4: ["Detection verified", "Added to your portfolio", ShieldCheck],
    5: ["Incident closed", "Triage verified against the incident record", Siren],
  };

  const finish = (id: StepId) => {
    setDone((d) => new Set(d).add(id));
    if (id < 6) setStep((id + 1) as StepId);
    const w = STEP_WIN[id];
    if (w) celebrate(w[0], w[1], w[2]);
  };
  const unlocked = (id: StepId) => id === 1 || done.has((id - 1) as StepId) || done.has(id);

  // Mission clock: runs from "Start mission" until the last step is done.
  useEffect(() => {
    if (!started || complete) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [started, complete]);

  useEffect(() => {
    if (!running) return;
    setRunSecs(0);
    const t = setInterval(() => setRunSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  // Step 2: events arrive one at a time (in production: Range polling the workspace).
  useEffect(() => {
    if (!watching || seen >= V.commands.length) return;
    const t = setTimeout(() => {
      setSeen(seen + 1);
      if (seen + 1 >= V.commands.length) setWatching(false);
    }, 650);
    return () => clearTimeout(t);
  }, [watching, seen, V.commands.length]);

  // Reward the detection test passing; an effect event so the timer effect doesn't re-run for it.
  const onPipeStep = useEffectEvent((next: Pipe) => {
    if (next === "pass") celebrate("Rule passed", "Detected the new variant with no false positives", ShieldCheck);
  });

  // Step 4: the detection test walks its states (in production each waits on Sentinel).
  useEffect(() => {
    if (pipe === "idle" || pipe === "pass") return;
    const next = PIPE_ORDER[PIPE_ORDER.indexOf(pipe) + 1];
    const t = setTimeout(() => {
      setPipe(next);
      onPipeStep(next);
    }, pipe === "waiting" ? 1800 : 1000);
    return () => clearTimeout(t);
  }, [pipe]);

  const submitFlag = (id: string, accepts: string[]) => {
    const g = norm(guesses[id] ?? "");
    if (!g || win) return;
    // Normalize both sides: accepts may list a raw form (e.g. "powershell.exe")
    // whose normalized form isn't spelled out, so compare like against like.
    if (accepts.map(norm).includes(g)) {
      // Hold the card in its "captured" moment, then fold it into the list.
      const clean = (tries[id] ?? 0) === 0;
      setWin(id);
      setFirstTry(clean);
      setStreak((n) => (clean ? n + 1 : 0));
      setMissMsg((m) => ({ ...m, [id]: "" }));
      setTimeout(() => {
        setSolved((s) => ({ ...s, [id]: true }));
        setFocusFlag(null);
        setWin(null);
      }, 1300);
    } else {
      const spentNow = (tries[id] ?? 0) + 1 >= MAX_TRIES;
      setTries((t) => ({ ...t, [id]: (t[id] ?? 0) + 1 }));
      setMissMsg((m) => ({ ...m, [id]: "That answer doesn't match your telemetry. Review the events and try again." }));
      setShake(id);
      setStreak(0);
      setTimeout(() => setShake((s) => (s === id ? null : s)), 650);
      // Out of tries: show the answer rather than leaving a dead form behind.
      if (spentNow) setShown(id);
    }
  };

  // Each step keeps its own nudge and a few quick-start prompts; the replies
  // themselves now come from the real Coach, not a script.
  const coach = caseDef.coach[step];
  const StepIcon = STEPS[step - 1].icon;
  const closeCoach = () => {
    setCoachClosing(true);
    setTimeout(() => {
      setCoachOpen(false);
      setCoachClosing(false);
    }, 220);
  };

  const askCoach = (text: string) => {
    const q = text.trim();
    if (!q || coachBusy) return;
    setCoachOpen(true);
    sendCoach(q);
  };

  // Coach knows the case, the step, and which flag is open, so "I'm stuck"
  // means this one. It never holds the flag's value itself: each flag is
  // generated client-side from the student's own lab variant.
  const activeFlagQ = step === 3 ? DEMO.flags.find((f) => f.id === activeFlag)?.q : undefined;
  const placeTitle = activeFlagQ
    ? `"${DEMO.title}", flag ${DEMO.flags.findIndex((f) => f.id === activeFlag) + 1} of ${DEMO.flags.length}: ${activeFlagQ}`
    : `"${DEMO.title}", ${STEPS[step - 1].title.toLowerCase()}`;
  useEffect(() => {
    setPlace({ kind: "challenge", title: placeTitle });
  }, [placeTitle, setPlace]);
  useEffect(() => () => setPlace(null), [setPlace]);

  // Every new step starts at the top, scrolled there gently.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
  }, [step, complete]);

  // When a flag lands, the next one is ready to type into without a click.
  useEffect(() => {
    if (step !== 3 || !activeFlag) return;
    const el = document.getElementById(`flag-${activeFlag}`);
    if (!el) return;
    el.focus({ preventScroll: true });
    // On arrival the page is scrolling to the top; only follow the next flag once one has landed.
    if (solvedCount > 0) el.closest(".sm-flag")?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
  }, [step, activeFlag, solvedCount]);

  useEffect(() => {
    if (!coachOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCoach();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [coachOpen]);

  // First visit: open "How a case works" once the console has settled.
  useEffect(() => {
    let seenGuide = false;
    try {
      seenGuide = window.localStorage.getItem(CASE_GUIDE_KEY) === "1";
    } catch {
      /* treat as unseen */
    }
    if (seenGuide) return;
    const t = window.setTimeout(() => setGuideOpen(true), 500);
    return () => window.clearTimeout(t);
  }, []);
  // The Stuck menu closes on Escape or when the step changes.
  useEffect(() => {
    if (!stuckOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setStuckOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stuckOpen]);

  // Re-roll to a random, different variant: the same attack with fresh names,
  // addresses and files. Resets the run so the new commands can be played.
  const rebuild = () => {
    setBuilding(true);
    setTimeout(() => {
      let next = Math.floor(Math.random() * VARIANTS.length);
      if (VARIANTS.length > 1 && next === variant) next = (variant + 1) % VARIANTS.length;
      setVariant(next);
      setTimeline([caseDef.timelineSeed(VARIANTS[next]), { t: "", e: "" }]);
      setSeen(0);
      setWatching(false);
      setBuilding(false);
    }, 1100);
  };

  // Step 2's Run button. With onReplay this is the attack itself: the case
  // script runs on the student's own domain controller and comes back with
  // what it actually did, which is also what the hunt is graded against. There
  // is no sample session standing in for it, which is why the terminal above
  // is empty until this returns. Without onReplay (preview, the design review)
  // there is no lab, so the button plays the written session instead.
  const runReplay = async () => {
    if (!onReplay) {
      setRevealed(false);
      setSeen(0);
      setWatching(true);
      return;
    }
    setRunning(true);
    setRunErr("");
    try {
      const result = await onReplay();
      if (typeof result === "string") {
        setRunErr(result);
        return;
      }
      // Only on success, so a failed second run leaves the first one's
      // record on screen rather than emptying the terminal and saying why.
      setLiveVariant(result);
      setRanAt(Date.now());
      setTimeline([caseDef.timelineSeed(result), { t: "", e: "" }]);
      setRevealed(false);
      setSeen(0);
      setWatching(true);
    } finally {
      setRunning(false);
    }
  };

  // Clean up the run: undo what it planted on the lab and forget the record, so
  // step 2 goes back to "not run yet" and the student can run it again fresh.
  const doReset = async () => {
    if (!onReset || resetting) return;
    setResetting(true);
    setRunErr("");
    try {
      const err = await onReset();
      if (err) {
        setRunErr(err);
        return;
      }
      setLiveVariant(null);
      setRanAt(null);
      setSeen(0);
      setWatching(false);
      setRevealed(false);
      setTimeline([caseDef.timelineSeed(VARIANTS[variant]), { t: "", e: "" }]);
    } finally {
      setResetting(false);
    }
  };


  // Live fact check while the report is written (in production: same checks, server-side).
  const reportText = `${summary} ${timeline.map((r) => r.e).join(" ")} ${iocs} ${escNote}`.toLowerCase();
  const liveChecks = [
    ...caseDef.checks(reportText, V),
    { label: "Timeline within the attack window", ok: timeline.some((r) => r.t.trim().startsWith(caseDef.burstAt)) },
    { label: "Indicators listed", ok: iocs.split(",").filter((s) => s.trim()).length >= 2 },
    { label: "Decision recorded", ok: decision !== "" && (decision !== "escalate" || escNote.trim().length > 10) },
  ];
  const liveOk = liveChecks.filter((c) => c.ok).length;
  const reportReady = summary.trim().length > 20 && decision !== "" && (decision !== "escalate" || escNote.trim().length > 10);


  const stepSub = (id: StepId): string => {
    switch (id) {
      case 1: return started ? "Mission started" : "Mission briefing";
      case 2: return running ? `Running on ${DEMO.host}` : pending ? "Not run yet" : `${seen} of ${V.commands.length} events recorded`;
      case 3: return `${solvedCount} of ${DEMO.flags.length} flags captured`;
      case 4: return pipe === "pass" ? "Rule passed testing" : ruleFound ? "Rule found, not yet tested" : "No rule yet";
      case 5: return triaged ? "Incident closed" : "Awaiting triage";
      case 6: return submitted ? "Report graded" : "Findings, timeline, decision";
    }
  };

  const toggleTheme = () => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  };

  // detection test track
  const pipeIdx = PIPE_ORDER.indexOf(pipe);
  const nodes = [
    { at: "replay", done: "waiting", icon: Zap, title: "Replay a new variant", sub: "A different actor and activity" },
    { at: "waiting", done: "raised", icon: Target, title: "Incident raised", sub: "Your rule must trigger" },
    { at: "lookalike", done: "quiet", icon: User, title: "Benign look-alike", sub: caseDef.lookalikeSub },
    { at: "quiet", done: "pass", icon: ShieldCheck, title: "No false positive", sub: "Your rule must stay silent" },
  ] as const;
  const nodesDone = nodes.filter((n) => pipeIdx >= PIPE_ORDER.indexOf(n.done)).length;
  const pipeMsg: Record<Pipe, string> = {
    idle: "Ready. Range will run a new attack variant that your rule has not seen before.",
    replay: DEMO.replayMsg,
    waiting: "Waiting for Sentinel to run your rule. In a live lab this takes several minutes.",
    raised: `Your rule raised incident ${DEMO.triageIncident}.`,
    lookalike: `Replaying benign activity: ${DEMO.lookalike}.`,
    quiet: "Confirming that no incident was raised for the benign activity…",
    pass: "Both tests passed.",
  };

  // The case file, as Sentinel's incident activity log would show it: each finding is written in as it is made.
  const raisedIdx = PIPE_ORDER.indexOf("raised");
  type LogRow = { t: string; e: ReactNode; i: LucideIcon };
  const caseLog = ([
    started && { t: T[0], i: MessageSquare, e: <>{DEMO.incident} assigned to you by {P.name}</> },
    done.has(2) && { t: T[2], i: Terminal, e: <>Activity replayed on {DEMO.host}: {V.commands.length} events</> },
    ...DEMO.flags.map((f, i) => !!solved[f.id] && { t: between(T[2], T[3], i, DEMO.flags.length), i: [User, ListOrdered, Clock, Server][i] ?? Flag, e: f.log(V) }),
    ruleFound && { t: ruleAt, i: ShieldCheck, e: <>Detection rule deployed</> },
    pipeIdx >= raisedIdx && { t: raisedAt, i: Siren, e: <>{DEMO.triageIncident} raised: <b>{DEMO.replayAccount}</b></> },
    pipe === "pass" && { t: raisedAt, i: Check, e: <>Rule tested: no false positive</> },
    triaged && { t: between(T[4], T[5], 0, 1), i: Gavel, e: <>{DEMO.triageIncident} classified as true positive</> },
    submitted && { t: T[6], i: Send, e: <>Report submitted to {P.name}</> },
  ] as (LogRow | false)[]).filter((x): x is LogRow => x !== false);

  // What each step asks for, as a goal and a short list that ticks itself as the
  // work lands. The first unticked item is the one to do now, so nobody has to
  // work out where they are from the page.
  const flagIcons: LucideIcon[] = [User, ListOrdered, Clock, Server];
  const GUIDE: Record<StepId, { goal: string; time: string; todos: { icon: LucideIcon; text: string; ok: boolean }[] }> = {
    1: {
      goal: `Find out what ${P.name} is asking and take the case.`,
      time: "3 min",
      todos: [
        { icon: MessageSquare, text: `Read ${P.name}'s message`, ok: started || briefSeen },
        { icon: Server, text: `Note the host (${DEMO.host}) and your workspace`, ok: started || briefSeen },
        { icon: Check, text: "Accept the case", ok: started },
      ],
    },
    2: {
      goal: `Run the attacker's session on ${DEMO.host} so the activity is in your own logs to hunt.`,
      time: "5 min",
      todos: [
        { icon: Play, text: `Run the session on ${DEMO.host}`, ok: running || watching || seen > 0 },
        { icon: Radio, text: "Read back what it did", ok: !pending && seen >= V.commands.length },
        { icon: ArrowRight, text: "Start the hunt in Defender", ok: done.has(2) },
      ],
    },
    3: {
      goal: DEMO.huntGoal,
      time: "15 min",
      // A flag whose tries are spent is finished too, or the dock would keep
      // pointing at a flag nobody can answer any more.
      todos: DEMO.flags.map((f, i) => ({ icon: flagIcons[i] ?? Flag, text: `Flag ${i + 1} · ${f.name}`, ok: !!solved[f.id] || spent(f.id) })),
    },
    4: {
      goal: "Write a rule that catches this pattern again, then prove it on a new variant.",
      time: "10 min",
      todos: [
        { icon: ShieldCheck, text: "Write and save your detection rule", ok: ruleFound },
        { icon: Zap, text: "Catch a new variant of the attack", ok: pipeIdx >= raisedIdx },
        { icon: User, text: "Stay quiet on the approved admin change", ok: pipe === "pass" },
      ],
    },
    5: {
      goal: `Classify ${DEMO.triageIncident} and leave Tier 2 a comment they can act on.`,
      time: "5 min",
      todos: [
        { icon: ExternalLink, text: `Open ${DEMO.triageIncident} in Defender`, ok: triaged },
        { icon: Gavel, text: "Classify it and add your comment", ok: triaged },
        { icon: ShieldCheck, text: "Check your triage with Range", ok: triaged },
      ],
    },
    6: {
      goal: "Write the report the next analyst can act on without asking you anything.",
      time: "10 min",
      todos: [
        { icon: FileText, text: "Summarise what happened", ok: summary.trim().length > 20 },
        { icon: Clock, text: "Build the timeline", ok: liveChecks[3].ok },
        { icon: Fingerprint, text: "List the indicators", ok: liveChecks[4].ok },
        { icon: Gavel, text: "Record your decision", ok: liveChecks[5].ok },
      ],
    },
  };
  const g = GUIDE[step];
  const nextTodo = g.todos.findIndex((t) => !t.ok);
  const left = g.todos.filter((t) => !t.ok).length;

  const head = (id: StepId) => {
    const S = STEPS[id - 1];
    return (
      <header className="sm-stephead">
        <div className="sm-stephead__top">
          <span className="sm-stephead__ic" aria-hidden><S.icon size={22} /></span>
          <div>
            <p className="sm-eyebrow">Step {id} of 6 <span className="sm-stephead__time"><Clock size={12} aria-hidden /> about {GUIDE[id].time}</span></p>
            <h1 className="sm-h">{S.title}</h1>
          </div>
        </div>
      </header>
    );
  };

  const closeGuide = () => {
    setGuideOpen(false);
    try {
      window.localStorage.setItem(CASE_GUIDE_KEY, "1");
    } catch {
      /* shown again next time: harmless */
    }
    persistPortalFlag(CASE_GUIDE_KEY);
  };

  /** The Tier 2 lead opens each step with what the last one changed. */
  const noor = (time: string, body: ReactNode) => (
    <article className="sm-card sm-note sm-note--step">
      <header className="sm-note__top">
        <CaseFace name={P.name} size={38} />
        <span className="sm-note__who">
          <strong>{P.name}</strong>
          <small>{P.role}</small>
        </span>
        <span className="sm-note__at">{time}</span>
      </header>
      <div className="sm-note__body">{body}</div>
    </article>
  );

  // Only where the step has something of its own to say. The bar costs a
  // paragraph of vertical space above the panel, and one that amounts to
  // "ask Coach" is a button pretending to be advice.
  const nudge = coach.nudge ? (
    <button type="button" className="sm-nudge" onClick={() => setCoachOpen(true)}>
      <CoachFace size={28} />
      <span className="sm-nudge__t">{coach.nudge}</span>
      <span className="sm-nudge__go">Ask Coach <ArrowRight size={14} /></span>
    </button>
  ) : null;
  const upNext = (id: StepId) => <span className="sm-actions__note">Up next: {STEPS[id].title}</span>;
  const openDefender = (
    <a className="sm-btn" href={DEFENDER_HUNT_URL} target="_blank" rel="noreferrer">Open Defender <ExternalLink size={14} /></a>
  );

  return (
    <div className={`sm-app${win ? " sm-app--capture" : ""}${booting ? " sm-app--boot" : ""}`} data-academy-theme={theme}>
      <header className="sm-top">
        {onExit && (
          <button type="button" className="sm-back" onClick={onExit} aria-label="Back to the week" title="Back to the week">
            <ArrowLeft size={17} />
          </button>
        )}
        <div className="sm-logo" aria-hidden><img src="/purvex-favicon.svg?v=3" alt="" width={34} height={34} /></div>
        <div className="sm-top__text">
          <p className="sm-top__kicker">{DEMO.kicker}</p>
          <p className="sm-top__name">{DEMO.incident} · {DEMO.title}</p>
        </div>
        <div className="sm-top__right">
          {/* In a live case the lab is the thing the student is working on, so
              the row carries the portal's own lab chip rather than a line of
              text saying it is up: same light, same state, and the lab menu
              behind it, which the console otherwise puts out of reach. */}
          {live ? (
            <HostedLabButton className="sm-btn sm-btn--sm sm-lab" />
          ) : preview ? (
            <span className="sm-status sm-status--preview"><span className="sm-dot" />Preview · sample data</span>
          ) : (
            <span className="sm-status" title={`Lab ${DEMO.host} and Sentinel workspace ${DEMO.workspace}`}><span className="sm-dot sm-dot--good" />Lab and Sentinel connected</span>
          )}
          <a className="sm-btn sm-btn--sm sm-defender" href={DEFENDER_HUNT_URL} target="_blank" rel="noreferrer" title="Open Microsoft Defender in a new tab" aria-label="Open Microsoft Defender in a new tab">
            <Shield size={15} /><span>Defender</span><ExternalLink size={12} />
          </a>
          <button type="button" className="sm-btn sm-btn--sm" onClick={() => setGuideOpen(true)} title="How a case works">
            <Compass size={15} /> Guide
          </button>
          <button type="button" className="sm-btn sm-btn--sm sm-btn--coach" onClick={() => setCoachOpen(true)} aria-expanded={coachOpen}>
            <Bot size={15} /> Ask Coach
          </button>
          {/* The console covers the portal header, so this is the only way to
              change the theme while a case is open. It flips the console and
              everything portaled out of it, and the portal's own saved choice
              comes back on the way out. */}
          <button
            type="button"
            className="sm-btn sm-btn--sm"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme"}
            title={theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme"}
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
        <div className="sm-prog"><div className="sm-prog__fill" style={{ width: `${(done.size / 6) * 100}%` }} /></div>
      </header>

      <div className="sm-body">
        <nav className="sm-rail" aria-label="Mission steps">
          <p className="sm-label"><ListOrdered size={13} aria-hidden /> Your case</p>
          <ol className="sm-steps">
            {STEPS.map((s) => {
              const isDone = done.has(s.id);
              const open = unlocked(s.id);
              const cls = ["sm-step", step === s.id && !complete && "sm-step--on", isDone && "sm-step--done", !open && "sm-step--locked"].filter(Boolean).join(" ");
              return (
                <li key={s.id} className={isDone ? "is-done" : undefined}>
                  <button type="button" className={cls} disabled={!open} onClick={() => setStep(s.id)} aria-current={step === s.id ? "step" : undefined}>
                    <span className="sm-step__num">{isDone ? <Check size={15} strokeWidth={3} /> : <s.icon size={15} />}</span>
                    <span>
                      <span className="sm-step__title">{s.title}</span>
                      {isDone ? (
                        <span className="sm-step__sub sm-step__sub--ok">{s.id === 1 ? "Mission started" : "Verified by Range"}</span>
                      ) : step === s.id ? (
                        <span className="sm-step__sub">{stepSub(s.id)}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {caseLog.length > 0 && (
            <div className="sm-case">
              <p className="sm-label"><FileText size={13} aria-hidden /> Case log · {DEMO.incident}</p>
              <ol>
                {caseLog.map((c, i) => (
                  <li key={c.t + i} className={i === caseLog.length - 1 ? "is-new" : undefined}>
                    <time>{c.t}</time>
                    <span className="sm-case__ic" aria-hidden><c.i size={12} /></span>
                    <span>{c.e}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div className="sm-verified">
            <div className="sm-verified__row"><span><ShieldCheck size={14} /> Verified by Range</span><b key={verified} className={verified ? "sm-bump" : undefined}>{verified} / 5</b></div>
            <div className="sm-meter__bar">{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < verified ? "on" : undefined} />)}</div>
            <p>Range reads your lab and workspace directly. Nothing is verified from your input alone.</p>
          </div>
        </nav>

        <main className="sm-main" ref={mainRef}>
          <div className="sm-main__inner sm-enter" key={complete ? "done" : step}>
            {preview && !previewHidden && (
              <p className="sm-preview">
                <Sparkles size={14} aria-hidden />
                <span><strong>Preview on sample data.</strong> Nothing here touches your lab or is saved. Steps that wait on your lab and Sentinel are simulated with a button.</span>
                <button type="button" className="sm-preview__x" onClick={() => setPreviewHidden(true)} aria-label="Hide this note"><X size={14} /></button>
              </p>
            )}
            {step === 1 && !complete && (
              <section className="sm-open">
                <header className="sm-open__top">
                  <p className="sm-eyebrow">{DEMO.eyebrow}</p>
                  <h1 className="sm-h">{DEMO.title}</h1>
                </header>

                <div className="sm-open__grid">
                  <div className="sm-open__col">
                    <div className="sm-brief">
                      <article className="sm-card sm-note">
                        <header className="sm-note__top">
                          <CaseFace name={P.name} size={44} />
                          <span className="sm-note__who">
                            <strong>{P.name}</strong>
                            <small>{P.role}</small>
                          </span>
                          <span className="sm-note__at">{T[0]}</span>
                        </header>
                        <div className="sm-note__body">
                          {DEMO.brief.map((p, i) => <p key={i}>{p}</p>)}
                        </div>
                        {DEMO.briefTasks && (
                          <div className="sm-note__asks">
                            <p className="sm-note__k">What {P.name.split(" ")[0]} needs from you</p>
                            <ul className="sm-msg__asks">
                              {DEMO.briefTasks.map((t, i) => <li key={i}>{t}</li>)}
                            </ul>
                          </div>
                        )}
                      </article>
                    </div>
                    <div className="sm-sec">
                      <h2 className="sm-sec__h"><Compass size={17} className="sm-ic--accent" /> What you will demonstrate</h2>
                      <ol className="sm-prove">
                        {[
                          { icon: Search, t: "Investigation", at: "Steps 2 and 3", s: DEMO.investigation },
                          { icon: ShieldCheck, t: "Detection", at: "Step 4", s: "Write a rule that catches the next variant and ignores lookalikes." },
                          { icon: Target, t: "Triage", at: "Step 5", s: "Classify the incident and attach your evidence." },
                          { icon: FileText, t: "Reporting", at: "Step 6", s: "Write a report the next analyst can act on." },
                        ].map((p, i) => (
                          <li key={p.t} className="sm-prove__item">
                            <span className="sm-prove__ic"><p.icon size={20} /></span>
                            <span className="sm-prove__t">
                              <b aria-hidden>{i + 1}</b>{p.t}<span className="sm-prove__at">{p.at}</span>
                            </span>
                            <span className="sm-prove__s">{p.s}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="sm-actions sm-accept" ref={briefEnd}>
                      <button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(1)}><Check size={16} strokeWidth={3} /> Accept the case</button>
                    </div>
                  </div>

                  <aside className="sm-open__side" aria-label="Case file">
                    {DEMO.scene && (
                      <div className="sm-file">
                        <p className="sm-file__k"><Clock size={12} aria-hidden /> How it reached you</p>
                        <ol className="sm-scene" aria-label="How this case reached you">
                          <li className="sm-scene__beat">
                            <span className="sm-scene__ic"><Clock size={19} aria-hidden /></span>
                            <span className="sm-scene__k">{DEMO.burstAt}</span>
                            <span className="sm-scene__d">{DEMO.scene.signal}</span>
                          </li>
                          <li className="sm-scene__beat sm-scene__beat--alert">
                            <span className="sm-scene__ic"><Siren size={19} aria-hidden /></span>
                            <span className="sm-scene__k">Flagged</span>
                            <span className="sm-scene__d">{DEMO.scene.by}</span>
                          </li>
                          <li className="sm-scene__beat sm-scene__beat--you">
                            <span className="sm-scene__ic"><User size={19} aria-hidden /></span>
                            <span className="sm-scene__k">Now</span>
                            <span className="sm-scene__d">The case is yours</span>
                          </li>
                        </ol>
                      </div>
                    )}
                    <div className="sm-file">
                      <p className="sm-file__k"><FileText size={12} aria-hidden /> Case file</p>
                      <dl className="sm-facts">
                        <div><dt><Database size={13} aria-hidden /> Workspace</dt><dd className="sm-mono">{DEMO.workspace}</dd></div>
                        <div><dt><Server size={13} aria-hidden /> Target host</dt><dd>{DEMO.host}</dd></div>
                        <div><dt><Flag size={13} aria-hidden /> Flags</dt><dd>{DEMO.flags.length} to capture</dd></div>
                        {DEMO.chain && (
                        <div className="sm-facts__kc">
                          <dt><Route size={13} aria-hidden /> Kill chain · stage {DEMO.chain.at + 1} of {DEMO.chain.stages.length}</dt>
                          <dd><span className="sm-facts__bar">{DEMO.chain.stages.map((k, i) => <i key={k} title={k} className={i === DEMO.chain!.at ? "on" : undefined} />)}</span>{DEMO.chain.stages[DEMO.chain.at]}</dd>
                        </div>
                        )}
                      </dl>
                    </div>
                  </aside>
                </div>
              </section>
            )}

            {step === 2 && !complete && (
              <section>
                {head(2)}
                {noor(T[1], DEMO.msgs.replay)}
                <div className={building ? "sm-attck is-building" : "sm-attck"} key={V.code}>
                  <div className="sm-attck__head">
                    <span className="sm-attck__k">{building ? <><Loader2 size={13} className="sm-spin" /> Generating a new variant</> : "MITRE ATT&CK mapping"}</span>
                    <a className="sm-attck__more" href={`https://attack.mitre.org/tactics/${DEMO.tactic.id}/`} target="_blank" rel="noreferrer">{DEMO.tactic.name} · {DEMO.tactic.id} <ExternalLink size={12} /></a>
                  </div>
                  {showEmpty ? (
                    <p className="sm-attck__wait">Range maps the techniques from what your lab records, so this fills in once the session has run.</p>
                  ) : (
                    <ul className="sm-attck__list">
                      {V.techniques.map((t) => (
                        <li key={t.id}>
                          <a href={`https://attack.mitre.org/techniques/${t.id.replace(".", "/")}/`} target="_blank" rel="noreferrer"><b>{t.id}</b>{t.name}<ExternalLink size={11} /></a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="sm-term">
                  <div className="sm-term__bar">
                    <span className="sm-term__dots" aria-hidden><i /><i /><i /></span>
                    <span className="sm-term__title">{running ? <>Session in question · {DEMO.host} · running</> : pending ? <>Session in question · {DEMO.host} · not run yet</> : <>Recorded session · {DEMO.host} · {DEMO.sealTitle}</>}</span>
                    {!pending && seen >= V.commands.length && (
                      <button type="button" className="sm-seal-toggle" onClick={() => setRevealed((r) => !r)} aria-pressed={revealed}>
                        {revealed ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Reveal</>}
                      </button>
                    )}
                    {!pending && !running && seen >= V.commands.length && !done.has(2) && (
                      <button
                        type="button"
                        className="sm-seal-toggle"
                        onClick={runReplay}
                        disabled={building || resetting}
                        title={onReplay ? `Run the session on ${DEMO.host} again. The first run stays in your logs.` : "Play the session again"}
                      >
                        <RotateCw size={12} /> Run again
                      </button>
                    )}
                    {onReset && !pending && !running && seen >= V.commands.length && !done.has(2) && (
                      <button
                        type="button"
                        className="sm-seal-toggle"
                        onClick={doReset}
                        disabled={resetting || building}
                        title={`Clean up this run: undo what it planted on ${DEMO.host} and clear the record, so you can run it fresh.`}
                      >
                        {resetting ? <><Loader2 size={12} className="sm-spin" /> Resetting</> : <><Trash2 size={12} /> Reset</>}
                      </button>
                    )}
                    {!pending && !running && seen >= V.commands.length ? (
                      <span className="sm-ran"><Check size={13} strokeWidth={3} /> Ran {V.commands.length} of {V.commands.length}</span>
                    ) : (
                      <button type="button" className="sm-run" onClick={runReplay} disabled={watching || running || building || resetting}>
                        {running ? <><Loader2 size={13} className="sm-spin" /> Running on {DEMO.host}</> : watching ? <><Loader2 size={13} className="sm-spin" /> Running</> : <><Play size={13} /> Run on {DEMO.host}</>}
                      </button>
                    )}
                  </div>
                  {Boolean(onReplay) && !pending && !running && seen >= V.commands.length && (
                    <div className="sm-term__prov">
                      <span className="sm-prov sm-prov--veri"><ShieldCheck size={12} strokeWidth={2.5} /> Verified by Range</span>
                      <span className="sm-prov"><Server size={12} /> Read back from {DEMO.host}</span>
                      {ranAt && <span className="sm-prov"><Clock size={12} /> Ran {new Date(ranAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>}
                    </div>
                  )}
                  <div className="sm-term__lines">
                    {showEmpty ? (
                      running ? (
                        <div className="sm-term__run">
                          <p className="sm-term__empty">
                            Replaying the session in question on {DEMO.host}. It runs the activity a potential threat
                            actor, or the account itself, took, then waits for the domain controller to audit it, so
                            this takes about a minute.
                          </p>
                          <ol className="sm-runsteps" aria-hidden>
                            {[`Connecting to ${DEMO.host}`, "Running the session", "Recording telemetry"].map((label, i) => {
                              const stageIdx = runSecs < 6 ? 0 : runSecs < 22 ? 1 : 2;
                              const state = i < stageIdx ? "is-done" : i === stageIdx ? "is-now" : "";
                              return (
                                <li key={label} className={`sm-runstep ${state}`}>
                                  <span className="sm-runstep__i">
                                    {i < stageIdx ? <Check size={12} strokeWidth={3} /> : i === stageIdx ? <Loader2 size={12} className="sm-spin" /> : <span className="sm-runstep__dot" />}
                                  </span>
                                  <span className="sm-runstep__t">{label}</span>
                                </li>
                              );
                            })}
                          </ol>
                          <div className="sm-runbar" aria-hidden><i style={{ width: `${Math.min(95, (runSecs / 55) * 100)}%` }} /></div>
                          <p className="sm-term__meta">
                            <span className="sm-runstat"><i aria-hidden />{runSecs < 55 ? "Working" : "Nearly there"}</span>
                            <span>{runSecs}s of about 55s</span>
                          </p>
                        </div>
                      ) : (
                        <p className="sm-term__empty">
                          The session in question has not run on {DEMO.host} yet. Press Run on {DEMO.host} to replay it, then hunt it in Defender.
                        </p>
                      )
                    ) : V.commands.map((c, i) => {
                      const state = i < seen ? "is-done" : watching && i === seen ? "is-run" : "";
                      return (
                        <div key={c} className={`sm-cmd ${state}`}>
                          <span className="sm-cmd__code"><span className="ps">{DEMO.linePrompt}</span>{revealed ? <span className="sm-cmd__cmd">{c}</span> : <span className="sm-seal-bar" style={{ width: `${Math.min(c.length, 34)}ch` }} aria-label="Sealed command" />}</span>
                          <span className="sm-cmd__st">{i < seen ? <Check size={13} strokeWidth={3} /> : watching && i === seen ? <Loader2 size={13} className="sm-spin" /> : null}</span>
                        </div>
                      );
                    })}
                    {runErr && <p className="sm-term__err">{runErr} <button type="button" className="sm-term__retry" onClick={runReplay}>Try again</button></p>}
                  </div>
                </div>
                {!showEmpty && <div className="sm-sec">
                  <div className="sm-card">
                    <div className="sm-feed__head">
                      <span className={seen < V.commands.length ? "sm-live" : "sm-live sm-live--off"}><i />{seen < V.commands.length ? "LIVE" : "DONE"}</span>
                      <span>{seen < V.commands.length ? <>Reading back the run on <strong>{DEMO.host}</strong></> : <><strong>All {V.commands.length} events</strong> recorded on {DEMO.host}</>}</span>
                      <span className="sm-feed__count">{seen} / {V.commands.length}</span>
                    </div>
                    <table className="sm-table">
                      <thead><tr><th>Time</th><th>Event</th><th>Host</th><th>{DEMO.columnLabel}</th><th>Status</th></tr></thead>
                      <tbody>
                        {V.commands.map((c, i) => i < seen ? (
                          <tr key={c} className={i === seen - 1 ? "is-new" : undefined}>
                            <td className="sm-mono">{eventTime(i)}</td>
                            <td>{DEMO.eventLabel}</td>
                            <td className="sm-mono">{DEMO.host}</td>
                            <td>{revealed ? <span className="sm-mono">{c}</span> : <span className="sm-seal-bar" style={{ width: `${Math.min(c.length, 26)}ch` }} aria-label="Sealed until you find it" />}</td>
                            <td>
                              <span className="sm-status">
                                <span className="sm-pill sm-pill--good"><Check size={11} strokeWidth={3} /> Recorded</span>
                                {revealed && (
                                  <button
                                    type="button"
                                    className="sm-why"
                                    onClick={() => askCoach(`What does \`${c}\` do, and why would it show up in a ${DEMO.tactic.name.toLowerCase()} burst on ${DEMO.host}?`)}
                                    title="Ask Coach what this does"
                                    aria-label={`Ask Coach what ${c} does`}
                                  >
                                    <Bot size={13} />
                                  </button>
                                )}
                              </span>
                            </td>
                          </tr>
                        ) : (
                          <tr key={c} className="dim">
                            <td>—</td><td>—</td><td>—</td>
                            <td><span className="sm-seal-bar sm-seal-bar--dim" style={{ width: `${Math.min(c.length, 26)}ch` }} /></td>
                            <td><span className="sm-pill">Waiting</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>}
                <div className="sm-actions">
                  {showEmpty || seen < V.commands.length ? (
                    <>
                      {demo && seen === 0 && !watching && <button type="button" className="sm-btn sm-btn--demo" onClick={rebuild} disabled={building}>Demo: generate another student&apos;s variant</button>}
                      {!demo && !onReplay && VARIANTS.length > 1 && seen === 0 && !watching && (
                        <button type="button" className="sm-btn" onClick={rebuild} disabled={building}><Shuffle size={15} /> Generate different commands</button>
                      )}
                    </>
                  ) : (
                    <>
                      <button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(2)}>Start the hunt</button>
                      {!onReplay && VARIANTS.length > 1 && (
                        <button type="button" className="sm-btn" onClick={rebuild} disabled={building}><Shuffle size={15} /> Generate different commands</button>
                      )}
                    </>
                  )}
                </div>
              </section>
            )}

            {step === 3 && !complete && (
              <section>
                {head(3)}
                {noor(T[2], DEMO.msgs.hunt)}
                {nudge}
                <div className="sm-ctf">
                  <div className="sm-ctf__row">
                    <span><b>{solvedCount} of {DEMO.flags.length}</b> flags captured</span>
                  </div>
                  <div className="sm-ctf__bar">{DEMO.flags.map((f) => <i key={f.id} className={solved[f.id] ? "on" : f.id === activeFlag ? "now" : undefined} />)}</div>
                </div>
                <div className="sm-flags">
                  {DEMO.flags.map((f, i) => {
                    const ok = !!solved[f.id];
                    const left = MAX_TRIES - (tries[f.id] ?? 0);
                    if (ok) {
                      return (
                        <div key={f.id} className="sm-frow sm-frow--ok">
                          <span className="sm-frow__ic"><Check size={14} strokeWidth={3} /></span>
                          <span className="sm-frow__name">Flag {i + 1} · {f.name}</span>
                          <span className="sm-frow__q sm-mono">{guesses[f.id]}</span>
                          <span className="sm-frow__pts">Captured</span>
                        </div>
                      );
                    }
                    if (left <= 0 && shown !== f.id) {
                      return (
                        <div key={f.id} className="sm-frow sm-frow--shown">
                          <span className="sm-frow__ic"><Eye size={14} /></span>
                          <span className="sm-frow__name">Flag {i + 1} · {f.name}</span>
                          <span className="sm-frow__q sm-mono">{V.answers[f.id]?.[0]}</span>
                          <span className="sm-frow__pts">Answer shown</span>
                        </div>
                      );
                    }
                    if (f.id !== activeFlag && f.id !== shown) {
                      return (
                        <button key={f.id} type="button" className="sm-frow" onClick={() => setFocusFlag(f.id)}>
                          <span className="sm-frow__ic"><Flag size={13} /></span>
                          <span className="sm-frow__name">Flag {i + 1} · {f.name}</span>
                          <span className="sm-frow__q">{f.q}</span>
                        </button>
                      );
                    }
                    return (
                      <div key={f.id} className={`sm-flag sm-flag--active${win === f.id ? " sm-flag--win" : ""}${shake === f.id ? " sm-flag--miss" : ""}`}>
                        <div className="sm-flag__top">
                          <span className="sm-flag__name"><Flag size={13} /> Flag {i + 1} · {f.name}</span>
                        </div>
                        <p className="sm-flag__q">{f.q}</p>
                        {win === f.id ? (
                          <div className="sm-win" role="status">
                            <span className="sm-win__check" aria-hidden>
                              <Burst />
                              <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                            </span>
                            <span className="sm-win__t">
                              <strong>Flag captured</strong>
                              <span><span className="sm-mono">{guesses[f.id]}</span> matches the activity recorded in your lab.</span>
                            </span>
                            {firstTry && (
                              <span className="sm-badge"><Sparkles size={13} /> {streak > 1 ? `${streak} consecutive first attempts` : "First attempt"}</span>
                            )}
                          </div>
                        ) : shown === f.id ? (
                          <div className="sm-shown" role="status">
                            <span className="sm-shown__ic" aria-hidden><Eye size={18} /></span>
                            <span className="sm-shown__t">
                              <strong>Out of tries</strong>
                              {/* Only name the answer when there is one to name. A flag whose
                                  key did not come through is a fault on our side, and saying
                                  "the answer was undefined" turns it into the student's. */}
                              {V.answers[f.id]?.[0] ? (
                                <span>The answer was <span className="sm-mono">{V.answers[f.id][0]}</span>. Find it in your own logs before you move on, so the next one is yours.</span>
                              ) : (
                                <span>Range could not read the answer for this one, so there is nothing to check you against. Find it in your own logs and carry on.</span>
                              )}
                            </span>
                            <button type="button" className="sm-btn" onClick={() => setShown(null)}>Next flag <ArrowRight size={15} /></button>
                          </div>
                        ) : (
                          <>
                            <form className="sm-guess" onSubmit={(e) => { e.preventDefault(); submitFlag(f.id, V.answers[f.id]); }}>
                              <input
                                className={shake === f.id ? "sm-input sm-input--mono sm-input--shake" : "sm-input sm-input--mono"}
                                id={`flag-${f.id}`}
                                aria-label={`Answer for flag ${i + 1}`}
                                placeholder="gtf{your answer}"
                                autoComplete="off"
                                spellCheck={false}
                                value={guesses[f.id] ?? ""}
                                onChange={(e) => setGuesses((g) => ({ ...g, [f.id]: e.target.value }))}
                                disabled={left <= 0}
                              />
                              <button type="submit" className="sm-btn sm-btn--prim" disabled={left <= 0}>Submit flag</button>
                            </form>
                            <div className="sm-flag__foot">
                              {missMsg[f.id] && <span className="sm-miss" role="status" key={tries[f.id]}><X size={14} strokeWidth={3} /> {missMsg[f.id]}</span>}
                              {!hints[f.id] && <button type="button" className="sm-linkbtn" onClick={() => setHints((h) => ({ ...h, [f.id]: true }))}><Lightbulb size={14} /> Show a hint</button>}
                              <button type="button" className="sm-linkbtn" onClick={() => askCoach(`I'm stuck on flag ${i + 1}: ${f.q}`)}><Bot size={14} /> Ask Coach</button>
                              <span className={left === 1 ? "sm-tries sm-tries--last" : "sm-tries"}>{left === 1 ? "Last try, then the answer is shown" : `${left} of ${MAX_TRIES} tries left`}</span>
                            </div>
                            {hints[f.id] && <p className="sm-hint"><Lightbulb size={14} /> <span>{f.hint}</span></p>}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                {flagsLeft === 0 && (
                  <div className="sm-sec sm-unsealed">
                    <h2 className="sm-sec__h"><Fingerprint size={17} className="sm-ic--accent" /> What you uncovered<small>Unsealed from your logs</small></h2>
                    <div className="sm-card">
                      <table className="sm-table">
                        <thead><tr><th>Time</th><th>{DEMO.whoLabel}</th><th>Host</th><th>{DEMO.columnLabel}</th></tr></thead>
                        <tbody>
                          {V.commands.map((c, i) => (
                            <tr key={c} style={{ animationDelay: `${i * 70}ms` }}>
                              <td className="sm-mono">{eventTime(i)}</td>
                              <td className="sm-mono">{V.account}</td>
                              <td className="sm-mono">{DEMO.host}</td>
                              <td className="sm-mono">{c}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                <div className="sm-sec">
                  <div className="sm-card sm-qcard">
                    <div className="sm-qcard__head">
                      <span className="sm-qcard__ic"><Search size={14} /></span>
                      <span className="sm-qcard__t"><strong>Your queries</strong><span>Range reads these from your workspace query log</span></span>
                      <span className="sm-qcard__n">{queriesSeen} seen</span>
                    </div>
                    <ol className="sm-qlist">
                      {queries.map((q) => (
                        <li key={q.t}>
                          <time>{q.t}</time>
                          <code><KqlInline code={q.q} /></code>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
                <div className="sm-actions">
                  <button type="button" className="sm-btn sm-btn--prim" disabled={flagsLeft > 0} onClick={() => finish(3)}>Build the detection</button>
                  {openDefender}
                  {flagsLeft > 0 && <span className="sm-actions__note">{flagsLeft} {flagsLeft === 1 ? "flag" : "flags"} still open.</span>}
                </div>
              </section>
            )}

            {step === 4 && !complete && (
              <section>
                {head(4)}
                {noor(T[3], DEMO.msgs.detect(V))}
                <p className="sm-lead">{DEMO.ruleLead}</p>
                {nudge}
                {liveDetect ? (
                  <>
                    <div className="sm-sec">
                      <h2 className="sm-sec__h"><ShieldCheck size={17} className="sm-ic--accent" /> Your detection rule</h2>
                      <div className="sm-card">
                        <label className="sm-field">
                          <span className="sm-field__label">Rule name</span>
                          <input className="sm-input" value={ruleName} maxLength={80} onChange={(e) => setRuleName(e.target.value)} />
                        </label>
                        <label className="sm-field">
                          <span className="sm-field__label">Query (KQL)</span>
                          <span className="sm-field__help">Seeded from the case. Edit it to catch the new variant and ignore the look-alike activity, then run it against your own workspace.</span>
                          <textarea className="sm-input sm-textarea sm-input--mono" rows={9} spellCheck={false} value={ruleKql} onChange={(e) => setRuleKql(e.target.value)} />
                        </label>
                        <label className="sm-field">
                          <span className="sm-field__label">Severity</span>
                          <select className="sm-input" value={ruleSeverity} onChange={(e) => setRuleSeverity(e.target.value)}>
                            <option>Informational</option>
                            <option>Low</option>
                            <option>Medium</option>
                            <option>High</option>
                          </select>
                        </label>
                      </div>
                    </div>
                    {runRes && (
                      <div className="sm-card">
                        <div className="sm-track__msg">
                          {runRes.ok ? <Check size={15} className="sm-ic--good" /> : <X size={15} className="sm-ic--bad" />}
                          {runRes.ok
                            ? `${runRes.count ?? 0} event${runRes.count === 1 ? "" : "s"} matched in your workspace${runRes.count ? "" : " · refine the query until it catches the attack"}`
                            : runRes.detail}
                        </div>
                      </div>
                    )}
                    {deployed && (
                      <div className="sm-pass">
                        <span className="sm-seal"><ShieldCheck size={28} /></span>
                        <div><p className="sm-pass__t">Rule deployed</p><p className="sm-pass__s">It is live in your Sentinel workspace as a scheduled analytics rule. It has been added to your portfolio.</p></div>
                      </div>
                    )}
                    <div className="sm-actions">
                      <button type="button" className="sm-btn" disabled={runBusy || !ruleKql.trim()} onClick={runDetect}>
                        {runBusy ? <><Loader2 size={16} className="sm-spin" /> Running</> : <><Zap size={16} /> Run against my workspace</>}
                      </button>
                      <button type="button" className="sm-btn sm-btn--prim" disabled={deployBusy || !ruleKql.trim() || !ruleName.trim()} onClick={deployDetect}>
                        {deployBusy ? <><Loader2 size={16} className="sm-spin" /> Deploying</> : <><ShieldCheck size={16} /> Deploy to my workspace</>}
                      </button>
                      {deployMsg && <span className="sm-actions__note">{deployMsg}</span>}
                      {deployed && <button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(4)}>Take the incident</button>}
                      {deployed && upNext(4)}
                    </div>
                  </>
                ) : (
                  <>
                    {!ruleFound ? (
                      <div className="sm-card sm-scan">
                        <span className="sm-scan__ring" aria-hidden><i /></span>
                        <span><strong>Scanning {DEMO.workspace} for new analytics rules</strong><span>No new rules since the mission started · last checked {T[3]}</span></span>
                      </div>
                    ) : (
                      <div className="sm-card sm-rule">
                        <div className="sm-rule__head"><ShieldCheck size={17} className="sm-ic--good" /><span className="sm-rule__name">{DEMO.rule.name}</span><span className="sm-rule__meta">Scheduled · every 5 min · found {ruleAt}</span></div>
                        <div className="sm-term"><pre><Kql code={DEMO.rule.kql} /></pre></div>
                      </div>
                    )}
                    {ruleFound && (
                      <div className="sm-sec">
                        <h2 className="sm-sec__h"><Zap size={17} className="sm-ic--accent" /> Live test<small>{nodesDone} of {nodes.length} checks</small></h2>
                        <div className="sm-card">
                          <div className="sm-track">
                            <div className="sm-track__line"><div className="sm-track__fill" style={{ width: `${(Math.min(nodesDone, nodes.length - 1) / (nodes.length - 1)) * 100}%` }} /></div>
                            {nodes.map((n) => {
                              const finished = pipeIdx >= PIPE_ORDER.indexOf(n.done);
                              const running = pipe === n.at;
                              const Icon = n.icon;
                              return (
                                <div key={n.at} className={`sm-node ${finished ? "sm-node--ok" : running ? "sm-node--run" : "sm-node--wait"}`}>
                                  <span className="sm-node__dot">{finished ? <Check size={18} strokeWidth={3} /> : running ? <Loader2 size={18} className="sm-spin" /> : <Icon size={17} />}</span>
                                  <span className="sm-node__t">{n.title}</span>
                                  <span className="sm-node__s">{n.sub}</span>
                                </div>
                              );
                            })}
                          </div>
                          <div className="sm-track__msg">
                            {pipe === "pass" ? <Check size={15} className="sm-ic--good" /> : pipe === "idle" ? <Circle size={13} className="sm-ic" /> : <Loader2 size={15} className="sm-spin sm-ic--accent" />}
                            {pipeMsg[pipe]}
                          </div>
                        </div>
                        {pipe === "pass" && (
                          <div className="sm-pass">
                            <span className="sm-seal"><ShieldCheck size={28} /></span>
                            <div><p className="sm-pass__t">Rule passed</p><p className="sm-pass__s">It detected the new variant and ignored the look-alike activity. It has been added to your portfolio.</p></div>
                            <div className="sm-pass__stats">
                              <div><b>1/1</b><span>Attacks detected</span></div>
                              <div><b>0</b><span>False positives</span></div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="sm-actions">
                      {!ruleFound && sim && <button type="button" className="sm-btn sm-btn--demo" onClick={() => setRuleFound(true)}>{simTag}: I saved my rule</button>}
                      {ruleFound && pipe === "idle" && <button type="button" className="sm-btn sm-btn--prim" onClick={() => setPipe("replay")}><Zap size={16} /> Run the live test</button>}
                      {pipe === "pass" && <button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(4)}>Take the incident</button>}
                      {pipe === "pass" && upNext(4)}
                      {!ruleFound && openDefender}
                    </div>
                  </>
                )}
              </section>
            )}

            {step === 5 && !complete && (
              <section>
                {head(5)}
                {noor(T[4], DEMO.msgs.triage)}
                <p className="sm-lead">Work {DEMO.triageIncident} in the Defender portal as a Tier 1 analyst would. Range reads the owner, status, classification and comments you set there.</p>
                {nudge}
                <div className="sm-card sm-inc">
                  <div className="sm-inc__head">
                    <div className="sm-inc__meta">
                      <span className="sm-sev">{DEMO.severity}</span>
                      <span className="sm-inc__no">{DEMO.triageIncident}</span>
                      <span>· Raised {raisedAt} by your rule</span>
                    </div>
                    <p className="sm-inc__title">{DEMO.rule.name} on {DEMO.host}</p>
                    <div className="sm-ents">
                      <span className="sm-ent"><User size={13} /> <b>{DEMO.replayAccount}</b></span>
                      <span className="sm-ent"><Server size={13} /> <b>{DEMO.host}</b></span>
                      <span className="sm-ent"><ShieldCheck size={13} /> {DEMO.rule.name}</span>
                    </div>
                  </div>
                  <div className="sm-inc__grid">
                    <div className="sm-inc__cell"><span className="sm-inc__k">Owner</span><span className={triaged ? "sm-inc__v sm-inc__v--set" : "sm-inc__v"}>{triaged ? "You" : <span className="sm-muted">Unassigned</span>}</span></div>
                    <div className="sm-inc__cell"><span className="sm-inc__k">Status</span><span className={triaged ? "sm-inc__v sm-inc__v--set" : "sm-inc__v"}>{triaged ? "Closed" : "New"}</span></div>
                    <div className="sm-inc__cell"><span className="sm-inc__k">Classification</span><span className={triaged ? "sm-inc__v sm-inc__v--set" : "sm-inc__v"}>{triaged ? "True positive" : <span className="sm-muted">Not set</span>}</span></div>
                    <div className="sm-inc__cell"><span className="sm-inc__k">Comments</span><span className={triaged ? "sm-inc__v sm-inc__v--set" : "sm-inc__v"}>{triaged ? "2" : "0"}</span></div>
                  </div>
                </div>
                <div className="sm-sec">
                  <h2 className="sm-sec__h"><ShieldCheck size={17} className="sm-ic--accent" /> What Range checks<small>{triaged ? "4 of 4" : "0 of 4"}</small></h2>
                  <div className="sm-card">
                    <ul className="sm-checks">
                      {DEMO.triageChecks.map(([c, s], i) => (
                        <li key={c} className={triaged ? "ok" : undefined} style={triaged ? { animationDelay: `${i * 90}ms` } : undefined}>
                          <span className={triaged ? "sm-ic sm-ic--good" : "sm-ic"}>{triaged ? <Check size={16} strokeWidth={3} /> : <Circle size={14} />}</span>
                          <span>{c}</span>
                          <small>{s}</small>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="sm-actions">
                  {!triaged ? (
                    <>
                      <a className="sm-btn" href={DEFENDER_INCIDENTS_URL} target="_blank" rel="noreferrer">Open the incident <ExternalLink size={14} /></a>
                      <button type="button" className="sm-btn sm-btn--prim" disabled={checking} onClick={() => { setChecking(true); setTimeout(() => { setTriaged(true); setChecking(false); }, 1200); }}>
                        {checking ? <><Loader2 size={16} className="sm-spin" /> Checking your incident</> : "Check triage"}
                      </button>
                      {sim && <span className="sm-actions__note">{simTag}: all checks pass.</span>}
                    </>
                  ) : (
                    <><button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(5)}>Write the report</button>{upNext(5)}</>
                  )}
                </div>
              </section>
            )}

            {step === 6 && !complete && (
              <section>
                {head(6)}
                {noor(T[5], DEMO.msgs.report)}
                <p className="sm-lead">Range verifies your facts against what actually happened in your lab, and Coach assesses your reasoning.</p>
                {nudge}
                {!submitted ? (
                  <div className="sm-report">
                    <form onSubmit={(e) => { e.preventDefault(); if (reportReady) setSubmitted(true); }}>
                      {live && onDraftReport && (
                        <div className="sm-field">
                          <div className="sm-actions" style={{ marginTop: 0 }}>
                            <button type="button" className="sm-btn" disabled={drafting} onClick={runDraft}>
                              {drafting ? <><Loader2 size={16} className="sm-spin" /> Drafting from your findings</> : <><Zap size={16} /> Draft from my findings</>}
                            </button>
                            <span className="sm-actions__note">A first pass from what you found. Read it, fix anything marked &ldquo;to confirm&rdquo;, and make it your own before you submit.</span>
                          </div>
                          {draftErr && <span className="sm-field__help">{draftErr}</span>}
                        </div>
                      )}
                      <label className="sm-field">
                        <span className="sm-field__label"><FileText size={15} /> Summary</span>
                        <span className="sm-field__help">What happened, who was involved and how confident you are.</span>
                        <textarea id="rep-summary" className="sm-input sm-textarea" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={DEMO.summaryPlaceholder(V)} />
                      </label>
                      <div className="sm-field">
                        <span className="sm-field__label"><ListOrdered size={15} /> Timeline</span>
                        <span className="sm-field__help">Timestamps from your logs, in chronological order.</span>
                        <div className="sm-tl">
                          {timeline.map((r, i) => (
                            <div className="sm-tl__row" key={i}>
                              <input className="sm-input sm-input--mono" id={`tl-t-${i}`} aria-label={`Time ${i + 1}`} placeholder="hh:mm:ss" value={r.t} onChange={(e) => setTimeline((tl) => tl.map((x, j) => (j === i ? { ...x, t: e.target.value } : x)))} />
                              <input className="sm-input" id={`tl-e-${i}`} aria-label={`Event ${i + 1}`} placeholder="What happened" value={r.e} onChange={(e) => setTimeline((tl) => tl.map((x, j) => (j === i ? { ...x, e: e.target.value } : x)))} />
                              <button type="button" className="sm-x" aria-label={`Remove row ${i + 1}`} onClick={() => setTimeline((tl) => tl.filter((_, j) => j !== i))}><X size={14} /></button>
                            </div>
                          ))}
                        </div>
                        <div><button type="button" className="sm-btn sm-btn--sm" onClick={() => setTimeline((tl) => [...tl, { t: "", e: "" }])}><Plus size={14} /> Add a row</button></div>
                      </div>
                      <label className="sm-field">
                        <span className="sm-field__label"><Fingerprint size={15} /> Indicators</span>
                        <span className="sm-field__help">Accounts, addresses, hosts and commands, separated by commas.</span>
                        <input id="rep-iocs" className="sm-input sm-input--mono" value={iocs} onChange={(e) => setIocs(e.target.value)} placeholder={DEMO.iocPlaceholder(V)} />
                      </label>
                      <div className="sm-field">
                        <span className="sm-field__label"><Gavel size={15} /> Decision</span>
                        <div className="sm-choices" role="radiogroup" aria-label="Decision">
                          {([
                            ["close", "Close as benign", "The activity has a legitimate explanation, such as an approved change."],
                            ["contain", "Contain", DEMO.containHelp],
                            ["escalate", "Escalate to Tier 2", "Hand off with a note Tier 2 can act on."],
                          ] as const).map(([v, label, help]) => (
                            <label key={v} className={decision === v ? "sm-choice sm-choice--on" : "sm-choice"}>
                              <input type="radio" name="decision" id={`dec-${v}`} checked={decision === v} onChange={() => setDecision(v)} />
                              {label}
                              <small>{help}</small>
                            </label>
                          ))}
                        </div>
                      </div>
                      {decision === "escalate" && (
                        <label className="sm-field">
                          <span className="sm-field__label"><Siren size={15} /> Escalation note</span>
                          <textarea id="rep-esc" className="sm-input sm-textarea" value={escNote} onChange={(e) => setEscNote(e.target.value)} placeholder="What Tier 2 needs to know and do first" />
                        </label>
                      )}
                      <div className="sm-actions">
                        <button type="submit" className="sm-btn sm-btn--prim" disabled={!reportReady}>Submit report</button>
                      </div>
                    </form>
                    <aside className="sm-card sm-live-check" aria-label="Live fact check">
                      <div className="sm-live-check__head">
                        <p>Live fact check</p>
                        <span>{liveOk} of {liveChecks.length} · against your run record</span>
                        <div className="sm-live-check__bar"><i style={{ width: `${(liveOk / liveChecks.length) * 100}%` }} /></div>
                      </div>
                      <ul>
                        {liveChecks.map((c) => (
                          <li key={c.label} className={c.ok ? "ok" : undefined}>
                            <span className={c.ok ? "sm-ic sm-ic--good" : "sm-ic"}>{c.ok ? <Check size={15} strokeWidth={3} /> : <Circle size={13} />}</span>
                            {c.label}
                          </li>
                        ))}
                      </ul>
                    </aside>
                  </div>
                ) : (
                  <>
                    <div className="sm-card sm-grade">
                      <div className="sm-grade__head"><ShieldCheck size={18} className="sm-ic--good" /><strong>Facts checked against your run record</strong><span className="sm-grade__score">3 of 3</span></div>
                      <ul>
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>{DEMO.gradeFacts}</li>
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>Timeline entries fall within the attack window.</li>
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>Incident {DEMO.triageIncident} is referenced.</li>
                      </ul>
                    </div>
                    <div className="sm-card sm-grade">
                      <div className="sm-grade__head"><CoachFace size={26} /><strong>Coach review</strong><span className="sm-grade__score">Strong</span></div>
                      <ul>
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>Connects the two accounts and supports who, what and when with timestamps from the logs.</li>
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>The decision is supported by the evidence.</li>
                        <li><span className="sm-ic sm-ic--bad"><X size={16} strokeWidth={3} /></span>State what you checked to rule out a legitimate explanation, such as an open change ticket.</li>
                      </ul>
                    </div>
                    <div className="sm-actions"><button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(6)}>Finish the mission</button></div>
                  </>
                )}
              </section>
            )}

            {complete && (
              <section className="sm-done">
                <span className="sm-confetti" aria-hidden>
                  {Array.from({ length: 42 }, (_, i) => (
                    <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--dl": `${(i % 7) * 90}ms`, "--dur": `${1800 + (i % 5) * 260}ms`, "--r": `${(i * 53) % 360}deg` } as CSSProperties} />
                  ))}
                </span>
                <span className="sm-done__seal"><Burst count={20} /><Trophy size={34} /></span>
                <h1 className="sm-done__h">Case closed</h1>
                <p className="sm-p">{preview
                  ? "That was the full case on sample data. When Phase 2 opens, you'll work it on your own lab and Sentinel workspace, and five pieces of work go to your portfolio, each marked Verified by Range: the replayed activity, the flags you captured, the detection rule that passed testing, the incident you closed and your report."
                  : "Five pieces of work from this case have been added to your portfolio, each marked Verified by Range: the replayed activity, the flags you captured, the detection rule that passed testing, the incident you closed and your report."}</p>
                <div className="sm-done__noor">{noor(T[6], <p>{DEMO.close[decision || "contain"]} {DEMO.closeTail}</p>)}</div>
                <div className="sm-stats">
                  <div className="sm-stat"><b>{fmtClock(elapsed)}</b><span>Mission time</span></div>
                  <div className="sm-stat"><b>{solvedCount}/{DEMO.flags.length}</b><span>Flags</span></div>
                  <div className="sm-stat"><b>{queriesSeen}</b><span>Queries</span></div>
                  <div className="sm-stat"><b>Strong</b><span>Coach grade</span></div>
                </div>
                <div className="sm-pcard">
                  <div className="sm-pcard__top"><span>{preview ? "Goes to your portfolio when Phase 2 opens" : "Added to your portfolio"}</span><span className="sm-pcard__badge"><Check size={11} strokeWidth={3} /> Verified by Range</span></div>
                  <div className="sm-pcard__body">
                    <p className="sm-pcard__t">Detection: {DEMO.rule.name}</p>
                    <p className="sm-pcard__s">Detected a new attack variant and ignored the look-alike activity. The KQL, test results, the incident it raised and your report are attached.</p>
                  </div>
                </div>
                <div className="sm-actions">
                  {/* Each later week opens from its own page, so no caller
                      wires a next-case jump yet. The finish screen therefore
                      always offers a working way back. A generic "Next case"
                      appears only once onNext is passed, and it never names a
                      fixed tactic (that string was wrong for every week but
                      one, and its button did nothing without onNext). */}
                  {onNext && (
                    <button type="button" className="sm-btn sm-btn--prim" onClick={onNext}>Next case <ArrowRight size={16} /></button>
                  )}
                  <button type="button" className={onNext ? "sm-btn" : "sm-btn sm-btn--prim"} onClick={onExit}>Back to the week <ArrowRight size={16} /></button>
                </div>
              </section>
            )}
          </div>

          {/* Always at the foot of the step: where you are, a way back, a way
              forward once it is open, and help when you are stuck. */}
          {!complete && (
            <div className="sm-dock">
              <button type="button" className="sm-dock__btn" disabled={step === 1} onClick={() => { setStuckOpen(false); setStep((step - 1) as StepId); }}>
                <ArrowLeft size={16} aria-hidden /><span>{step > 1 ? STEPS[step - 2].short : "Back"}</span>
              </button>
              <div className="sm-dock__mid" aria-live="polite">
                <span className="sm-dock__dots" aria-hidden>
                  {STEPS.map((x) => <i key={x.id} className={done.has(x.id) ? "is-ok" : x.id === step ? "is-on" : undefined} />)}
                </span>
                <span className="sm-dock__t">
                  {left === 0 ? <><Check size={13} strokeWidth={3} aria-hidden /> Step done</> : nextTodo >= 0 ? <>Now: {g.todos[nextTodo].text}</> : null}
                </span>
              </div>
              <div className="sm-dock__stuck">
                <button type="button" className={`sm-dock__btn${stuckOpen ? " is-on" : ""}`} onClick={() => setStuckOpen((v) => !v)} aria-expanded={stuckOpen}>
                  <LifeBuoy size={16} aria-hidden /><span>Stuck?</span>
                </button>
                {stuckOpen && (
                  <div className="sm-stuck" role="menu">
                    <p className="sm-stuck__h"><Lightbulb size={14} aria-hidden /> Hints for this step</p>
                    {coach.prompts.map((q) => (
                      <button key={q} type="button" role="menuitem" className="sm-stuck__item" onClick={() => { setStuckOpen(false); askCoach(q); }}>
                        <Bot size={14} aria-hidden /><span>{q}</span>
                      </button>
                    ))}
                    {/* Reveal is only sound on sample data, where the answer is known. On a real
                        run each answer lives in the student's own logs, so there is nothing to reveal. */}
                    {sim && step === 3 && activeFlag && (
                      <button type="button" role="menuitem" className="sm-stuck__item sm-stuck__item--reveal" onClick={() => {
                        const af = activeFlag;
                        const idx = DEMO.flags.findIndex((f) => f.id === af);
                        const chip = V.answerHint.split(" · ")[idx];
                        setStuckOpen(false);
                        if (af && chip) {
                          setGuesses((gs) => ({ ...gs, [af]: chip }));
                          const el = document.getElementById(`flag-${af}`);
                          el?.scrollIntoView({ block: "center" });
                          (el as HTMLInputElement | null)?.focus();
                        }
                      }}>
                        <Eye size={14} aria-hidden /><span>Reveal the answer for this flag</span>
                      </button>
                    )}
                    <span className="sm-stuck__rule" />
                    <button type="button" role="menuitem" className="sm-stuck__item" onClick={() => { setStuckOpen(false); setStep(1); }}>
                      <BookOpen size={14} aria-hidden /><span>Read the brief again</span>
                    </button>
                    <button type="button" role="menuitem" className="sm-stuck__item" onClick={() => { setStuckOpen(false); setGuideOpen(true); }}>
                      <Compass size={14} aria-hidden /><span>How a case works</span>
                    </button>
                    <button type="button" role="menuitem" className="sm-stuck__item" onClick={() => { setStuckOpen(false); setCoachOpen(true); }}>
                      <MessageSquare size={14} aria-hidden /><span>Ask Coach your own question</span>
                    </button>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="sm-dock__btn sm-dock__btn--next"
                disabled={step === 6 || !unlocked((step + 1) as StepId)}
                title={step < 6 && !unlocked((step + 1) as StepId) ? "Finish this step to open the next" : undefined}
                onClick={() => { setStuckOpen(false); setStep((step + 1) as StepId); }}
              >
                <span>{step < 6 ? STEPS[step].short : "Last step"}</span><ArrowRight size={16} aria-hidden />
              </button>
            </div>
          )}
        </main>

      </div>

      {guideOpen && <CaseGuide onClose={closeGuide} started={started} />}

      {toast && (
        <div className="sm-toast" key={toast.n} role="status">
          <span className="sm-toast__ic"><toast.icon size={17} /></span>
          <span className="sm-toast__t"><strong>{toast.title}</strong><span>{toast.sub}</span></span>
          <span className="sm-toast__ok"><Check size={14} strokeWidth={3} /> {preview ? "Preview" : "Verified"}</span>
        </div>
      )}

      {coachOpen && (
        <>
          <div className={coachClosing ? "sm-scrim is-closing" : "sm-scrim"} onClick={closeCoach} aria-hidden />
          <aside className={coachClosing ? "sm-drawer is-closing" : "sm-drawer"} role="dialog" aria-label="Coach">
            {/* The portal's own coach header, not a second design of it: the same
                live dot, the same type, the same New conversation control. The
                console used to draw its own with an avatar and a tagline, so
                Coach looked like a different product depending on the page. */}
            <CoachHeader>
              <button type="button" className="pc-icon" onClick={closeCoach} aria-label="Close Coach"><X className="h-4 w-4" /></button>
            </CoachHeader>
            <div className="sm-drawer__ctx">
              <span className="sm-tag sm-tag--accent"><StepIcon size={12} /> Step {step} · {STEPS[step - 1].short}</span>
              <span className="sm-tag"><Database size={12} /> {DEMO.workspace}</span>
            </div>
            <CoachChat />
          </aside>
        </>
      )}
    </div>
  );
}
