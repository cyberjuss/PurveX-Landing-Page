"use client";

// Phase 2 SOC mission console: one mission, six steps, on the student's own lab
// and Sentinel workspace. This version runs on demo data (DEMO below) so the
// design can be reviewed before the Sentinel back end exists. Every place that
// will read real data later is a "Range checks" line in the UI and a field on DEMO.

import { Fragment, useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Bot, Check, Circle, Clock, Compass, Database, ExternalLink, FileText,
  Fingerprint, Flag, Gavel, Lightbulb, LifeBuoy, ListOrdered, Loader2, MessageSquare, Moon, Play, Plus, Radio, Route, Search, Send, Server,
  Shield, ShieldCheck, Siren, Sparkles, Sun, Target, Terminal, Trophy, User, X, Zap, type LucideIcon,
} from "lucide-react";
import { persistPortalFlag } from "@/lib/academy-client";
import { useAcademyTheme } from "@/lib/use-academy-theme";
import "./soc-mission.css";

type StepId = 1 | 2 | 3 | 4 | 5 | 6;

const STEPS: { id: StepId; title: string; icon: LucideIcon; short: string }[] = [
  { id: 1, title: "Read the brief", icon: BookOpen, short: "Brief" },
  { id: 2, title: "Replay the activity", icon: Terminal, short: "Replay" },
  { id: 3, title: "Hunt the activity in Sentinel", icon: Search, short: "Hunt" },
  { id: 4, title: "Build a detection rule", icon: ShieldCheck, short: "Detection" },
  { id: 5, title: "Triage the incident", icon: Siren, short: "Triage" },
  { id: 6, title: "Write the incident report", icon: FileText, short: "Report" },
];

/**
 * Coach for this mockup: scripted, step-aware replies in Coach's voice (asks
 * back, never hands over the answer). In the portal this is the real Coach via
 * useCoach(): setPlace() with the step, flag and run record, and ask() to send.
 */
const COACH: Record<StepId, { nudge: string; prompts: string[]; replies: string[] }> = {
  1: {
    nudge: "Noor's core question is whether this is a user exploring the system or someone mapping the environment. Keep it in mind at every step.",
    prompts: ["What should I look for first?", "What is domain discovery?"],
    replies: [
      "A good place to start. Before you look at any logs, consider this: what would a curious finance clerk run on a domain controller, and what would someone mapping the network run? Write down two or three differences. You'll test them against your own telemetry in step 3.",
      "Discovery is an attacker asking the network to describe itself: who the users are, which groups have power, which domains trust each other. When you find the commands in step 3, ask which of those questions each one answers.",
    ],
  },
  2: {
    nudge: "You won't see the account or the commands here, just as you wouldn't see an attacker's screen. Your logs are the only witness, and you'll question them in step 3.",
    prompts: ["My events aren't appearing", "Why are the details hidden?"],
    replies: [
      "Let's work through it. Did every command finish without an error in PowerShell? Then think about the path the event takes: Sysmon on DC01, the monitoring agent, then your workspace. Which of those can you check from the Defender portal?",
      "In a real SOC you never watch the attacker type. You see only what Sysmon recorded and Sentinel kept. Range hides the account and the commands so the hunt is yours to solve. Which field would you check first to find out who ran them?",
    ],
  },
  3: {
    nudge: "Start broad, then narrow. Retrieve every process event from the last hour, then filter by account.",
    prompts: ["Which table should I query?", "How do I count distinct commands?", "I'm stuck on a flag"],
    replies: [
      "Sysmon process creation is Event ID 1. Which table does your workspace send Windows events to? Run a query for the last hour, look at the columns you get back, and tell me which one holds the user.",
      "You already know how to group rows by account. What happens if you count unique command lines instead of all rows? Try it inside a short time bin and see whether one account stands out.",
      "Tell me what you've run so far and what came back. What did you expect to see that wasn't there?",
    ],
  },
  4: {
    nudge: "Your rule should detect the pattern, not this one account. Consider what legitimate admin activity might also trigger it.",
    prompts: ["What should my threshold be?", "How do I avoid false alerts?"],
    replies: [
      "Look back at the burst you found. How many discovery commands, in how many minutes? Now consider a busy morning for an IT admin. Where would you set the threshold so the first triggers the rule and the second does not?",
      "Range will replay an approved admin change that runs net user. What is different about that activity: the account, the number of commands, or the mix? Which of those can your query check?",
    ],
  },
  5: {
    nudge: "Classify based on the evidence. Your comment should give Tier 2 everything they need to act.",
    prompts: ["True positive or benign?", "Are the two accounts connected?", "What goes in my comment?"],
    replies: [
      "What caused this incident? If the activity really happened and matches what the rule is looking for, which classification fits? What evidence in the incident backs that up?",
      "Compare the two bursts. Same host? Similar commands, in a similar order? A similar time window? What would two unrelated users exploring on their own look like, and does this match it?",
      "Imagine Tier 2 reading it with no context. Which account, which host, which commands, and when? What did you already rule out?",
    ],
  },
  6: {
    nudge: "Write for the analyst who picks this up next: both accounts, what they ran and when, how confident you are and what you decided.",
    prompts: ["Is my summary clear enough?", "Which decision fits?"],
    replies: [
      "Read your summary as if you'd just come on shift. In two lines, can you tell who did what, on which host, and when? What would you still need to ask?",
      "Go back to Noor's question: exploring, or mapping the domain? You now have two accounts running the same pattern. Which decision follows from that, and what did you check to rule out an approved change?",
    ],
  },
};

type CoachMsg = { role: "user" | "coach"; text: string };

const KILL_CHAIN = ["Reconnaissance", "Credential access", "Privilege escalation", "Lateral movement", "Persistence", "Exfiltration", "Impact"];

/**
 * The attack, built for each student. In production the AI returns a plan like
 * one of these (account, commands, order, timing) and Range checks it: every
 * command must come from the vetted technique list, must be one the lab's
 * collection rule captures (a process Sysmon logs, not an in-process cmdlet),
 * and Range's reference queries must find it in the workspace before the
 * student starts. The flag answers come from the plan, never from the AI.
 */
type Variant = {
  code: string;
  account: string;
  summary: string;
  techniques: { id: string; name: string }[];
  commands: string[];
  answers: Record<string, string[]>;
  answerHint: string;
};
const VARIANTS: Variant[] = [
  {
    code: "R-4821-A",
    account: "t.okafor",
    summary: "A quick sweep: who am I, what is this machine, who are the users and admins, and which domains do we trust.",
    techniques: [
      { id: "T1033", name: "Owner discovery" },
      { id: "T1082", name: "System info" },
      { id: "T1087", name: "Account discovery" },
      { id: "T1069", name: "Group discovery" },
      { id: "T1482", name: "Trust discovery" },
    ],
    commands: ["whoami /all", "systeminfo", "net user", 'net group "Domain Admins" /domain', "nltest /domain_trusts", "net view /domain"],
    answers: { f1: ["tokafor", "purvextokafor"], f2: ["6", "six"], f3: ["whoamiall", "whoami"], f4: ["domain"] },
    answerHint: "t.okafor · 6 · whoami /all · /domain",
  },
  {
    code: "R-4821-B",
    account: "m.reyes",
    summary: "Goes straight for power: local admins, the most privileged domain group, and where the domain controllers are.",
    techniques: [
      { id: "T1033", name: "Owner discovery" },
      { id: "T1069", name: "Group discovery" },
      { id: "T1018", name: "Remote system discovery" },
      { id: "T1087", name: "Account discovery" },
    ],
    commands: ["whoami /groups", "net localgroup administrators", 'net group "Enterprise Admins" /domain', "nltest /dclist:purvex.local", "dsquery user -limit 50"],
    answers: { f1: ["mreyes", "purvexmreyes"], f2: ["5", "five"], f3: ["whoamigroups", "whoami"], f4: ["domain"] },
    answerHint: "m.reyes · 5 · whoami /groups · /domain",
  },
  {
    code: "R-4821-C",
    account: "a.lindqvist",
    summary: "Starts with the network around the host, then the domain's users, admins, trusts and shares.",
    techniques: [
      { id: "T1016", name: "Network config discovery" },
      { id: "T1087", name: "Account discovery" },
      { id: "T1069", name: "Group discovery" },
      { id: "T1482", name: "Trust discovery" },
      { id: "T1135", name: "Share discovery" },
    ],
    commands: ["hostname", "ipconfig /all", "net user /domain", 'net group "Domain Admins" /domain', "nltest /domain_trusts /all_trusts", "arp -a", "net share"],
    answers: { f1: ["alindqvist", "purvexalindqvist"], f2: ["7", "seven"], f3: ["hostname"], f4: ["domain"] },
    answerHint: "a.lindqvist · 7 · hostname · /domain",
  },
];

/** Stand-in for the run record Range writes in step 1: this student's random values. */
const DEMO = {
  incident: "INC-1201",
  title: "Domain discovery from a finance account",
  week: "Phase 2 · SOC Center · Case 1 of 7",
  host: "DC01",
  workspace: "ws-soc-4821",
  flags: [
    { id: "f1", name: "Actor", q: "Which account ran the discovery commands?", hint: "Filter Sysmon process events (Event ID 1) to the last hour and look at the user on each one.", coach: "Start with every process event from the last hour. Which column tells you who started each process? If one name keeps showing up next to commands like whoami and net group, ask yourself whether that account has any reason to run them." },
    { id: "f2", name: "Activity volume", q: "How many distinct discovery commands did that account run during the burst?", hint: "Use summarize with dcount() on the command line, grouped by account, within a short time bin.", coach: "You found the account. Now, does the question ask for all of its events, or only the different commands? Which KQL function counts unique values? Try it on that account in a short time window and check the number against what you see in the rows." },
    { id: "f3", name: "First command", q: "Which command ran first?", hint: "Sort that account's events by TimeGenerated ascending and take the first one.", coach: "First means earliest. Which column holds the time of each event, and which direction do you need to sort it so the oldest one comes to the top?" },
    { id: "f4", name: "Command scope", q: "In the net group command line, which switch directs the query to a domain controller?", hint: "Read the full CommandLine field of the net group event. The switch appears at the end.", coach: "Open the net group event and read the whole command line, not just the command name. Which part tells Windows to ask a domain controller instead of the local machine?" },
  ],
  queries: [
    { t: "14:02", q: "Event | where EventID == 1 | where TimeGenerated > ago(1h)" },
    { t: "14:04", q: "Event | where EventID == 1 | summarize count() by UserName" },
    { t: "14:07", q: 'Event | where EventID == 1 and UserName has "{last}" | sort by TimeGenerated asc' },
  ],
  rule: {
    name: "Discovery burst by one account",
    kql: `Event
| where Source == "Microsoft-Windows-Sysmon" and EventID == 1
| extend Cmd = extract(@"CommandLine: (.*)", 1, RenderedDescription)
| where Cmd has_any ("whoami", "systeminfo", "hostname", "ipconfig", "net user", "net group", "net localgroup", "net view", "net share", "nltest", "dsquery", "arp")
| summarize Commands = dcount(Cmd) by UserName, Computer, bin(TimeGenerated, 5m)
| where Commands >= 4`,
  },
  replayAccount: "r.alvarez",
  lookalike: "IT admin j.chen running net user under approved change CHG-2210",
  triageIncident: "INC-1207",
};

/** Noor's reply to the report, by the decision the student made. */
const NOOR_CLOSE = {
  contain: "Thank you. I've disabled both accounts and passed your report to incident response; they'll work from your timeline.",
  escalate: "Thank you. I've taken the escalation, disabled both accounts and passed your note to incident response.",
  close: "Thank you for the report. With two accounts showing the same pattern, I've reopened it as a true positive and disabled both. Look at why in the Coach review.",
} as const;

const MAX_TRIES = 5;
/** Under purvex.tour.* so the portal restores it from the account on a new device. */
const CASE_GUIDE_KEY = "purvex.tour.case-guide";

const norm = (s: string) => s.trim().toLowerCase().replace(/^gtf\{|\}$/g, "").replace(/[\s._\-/\\]+/g, "");
const eventTime = (i: number) => `14:00:${String(12 + i * 9).padStart(2, "0")}`;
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
export function SocMission({ demo = false, preview = false, onExit, onNext }: { demo?: boolean; preview?: boolean; onExit?: () => void; onNext?: () => void }) {
  // Controls that stand in for the student's real lab and workspace.
  const sim = demo || preview;
  const simTag = preview ? "Preview" : "Demo";
  const theme = useAcademyTheme();
  const [step, setStep] = useState<StepId>(1);
  const [done, setDone] = useState<Set<StepId>>(new Set());
  const [elapsed, setElapsed] = useState(0);

  // step 2
  const [variant, setVariant] = useState(0);
  const [building, setBuilding] = useState(false);
  const V = VARIANTS[variant];
  const [seen, setSeen] = useState(0);
  const [watching, setWatching] = useState(false);
  // step 3
  const [guesses, setGuesses] = useState<Record<string, string>>({});
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [tries, setTries] = useState<Record<string, number>>({});
  const [missMsg, setMissMsg] = useState<Record<string, string>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState<string | null>(null);
  const [win, setWin] = useState<string | null>(null);
  const [firstTry, setFirstTry] = useState(false);
  const [streak, setStreak] = useState(0);
  // Rewards: a toast for every verified step.
  const [toast, setToast] = useState<{ n: number; title: string; sub: string; icon: LucideIcon } | null>(null);
  const [focusFlag, setFocusFlag] = useState<string | null>(null);
  // step 4
  const [ruleFound, setRuleFound] = useState(false);
  const [pipe, setPipe] = useState<Pipe>("idle");
  // step 5
  const [triaged, setTriaged] = useState(false);
  const [checking, setChecking] = useState(false);
  // step 6
  const [summary, setSummary] = useState("");
  const [timeline, setTimeline] = useState<{ t: string; e: string }[]>([
    { t: "14:00:12", e: `${VARIANTS[0].account} ran ${VARIANTS[0].commands[0]} on ${DEMO.host}` },
    { t: "", e: "" },
  ]);
  const [iocs, setIocs] = useState("");
  const [decision, setDecision] = useState<"" | "close" | "contain" | "escalate">("");
  const [escNote, setEscNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  // Coach
  const [coachOpen, setCoachOpen] = useState(false);
  // "How a case works": shown on a first visit, and again from Guide in the header.
  const [guideOpen, setGuideOpen] = useState(false);
  const [stuckOpen, setStuckOpen] = useState(false);
  const [previewHidden, setPreviewHidden] = useState(false);
  // Step 1's checklist ticks "read" once the end of the brief has been on screen.
  const [briefSeen, setBriefSeen] = useState(false);
  const briefEnd = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = briefEnd.current;
    if (!el || briefSeen) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setBriefSeen(true); }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [step, briefSeen]);
  const [coachClosing, setCoachClosing] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const [coachMsgs, setCoachMsgs] = useState<CoachMsg[]>([]);
  const [coachBusy, setCoachBusy] = useState(false);
  const [coachInput, setCoachInput] = useState("");
  const [coachTurn, setCoachTurn] = useState(0);

  const solvedCount = DEMO.flags.filter((f) => solved[f.id]).length;
  const activeFlag = focusFlag && !solved[focusFlag] ? focusFlag : DEMO.flags.find((f) => !solved[f.id])?.id;
  const queries = DEMO.queries.map((q) => ({ ...q, q: q.q.replace("{last}", V.account.split(".")[1]) }));
  const queriesSeen = queries.length + solvedCount;
  const complete = done.size === 6;
  const started = done.has(1);
  const verified = ([2, 3, 4, 5, 6] as StepId[]).filter((id) => done.has(id)).length;

  const celebrate = (title: string, sub: string, icon: LucideIcon) => {
    const n = Date.now();
    setToast({ n, title, sub, icon });
    setTimeout(() => setToast((t) => (t?.n === n ? null : t)), 3000);
  };

  const STEP_WIN: Partial<Record<StepId, [string, string, LucideIcon]>> = {
    2: ["Attack confirmed", "All commands recorded in your Sentinel workspace", Terminal],
    3: ["Hunt complete", "All four flags drawn from your own telemetry", Search],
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
    if (accepts.includes(g)) {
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
      setTries((t) => ({ ...t, [id]: (t[id] ?? 0) + 1 }));
      setMissMsg((m) => ({ ...m, [id]: "That answer doesn't match your telemetry. Review the events and try again." }));
      setShake(id);
      setStreak(0);
      setTimeout(() => setShake((s) => (s === id ? null : s)), 650);
    }
  };

  // Coach: one step's script at a time; prompts pick their own reply, free text cycles.
  const coach = COACH[step];
  const StepIcon = STEPS[step - 1].icon;
  const closeCoach = () => {
    setCoachClosing(true);
    setTimeout(() => {
      setCoachOpen(false);
      setCoachClosing(false);
    }, 220);
  };

  const askCoach = (text: string, fixedReply?: string) => {
    const q = text.trim();
    if (!q || coachBusy) return;
    setCoachOpen(true);
    setCoachInput("");
    setCoachMsgs((m) => [...m, { role: "user", text: q }]);
    setCoachBusy(true);
    const pi = coach.prompts.indexOf(q);
    const reply = fixedReply ?? coach.replies[pi >= 0 ? pi : coachTurn % coach.replies.length];
    setCoachTurn((n) => n + 1);
    setTimeout(() => {
      setCoachMsgs((m) => [...m, { role: "coach", text: reply }]);
      setCoachBusy(false);
    }, 1100);
  };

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

  const rebuild = () => {
    setBuilding(true);
    setTimeout(() => {
      const next = (variant + 1) % VARIANTS.length;
      setVariant(next);
      setTimeline([{ t: "14:00:12", e: `${VARIANTS[next].account} ran ${VARIANTS[next].commands[0]} on ${DEMO.host}` }, { t: "", e: "" }]);
      setBuilding(false);
    }, 1100);
  };


  // Live fact check while the report is written (in production: same checks, server-side).
  const reportText = `${summary} ${timeline.map((r) => r.e).join(" ")} ${iocs} ${escNote}`.toLowerCase();
  const liveChecks = [
    { label: "Both accounts identified", ok: reportText.includes(V.account.split(".")[1]) && reportText.includes(DEMO.replayAccount.split(".")[1]) },
    { label: "Host identified", ok: reportText.includes("dc01") },
    { label: `Incident ${DEMO.triageIncident} referenced`, ok: reportText.includes(DEMO.triageIncident.toLowerCase()) },
    { label: "Timeline within the attack window", ok: timeline.some((r) => r.t.trim().startsWith("14:00")) },
    { label: "Indicators listed", ok: iocs.split(",").filter((s) => s.trim()).length >= 2 },
    { label: "Decision recorded", ok: decision !== "" && (decision !== "escalate" || escNote.trim().length > 10) },
  ];
  const liveOk = liveChecks.filter((c) => c.ok).length;
  const reportReady = summary.trim().length > 20 && decision !== "" && (decision !== "escalate" || escNote.trim().length > 10);


  const stepSub = (id: StepId): string => {
    switch (id) {
      case 1: return started ? "Mission started" : "Mission briefing";
      case 2: return `${seen} of ${V.commands.length} events in Sentinel`;
      case 3: return `${solvedCount} of ${DEMO.flags.length} flags captured`;
      case 4: return pipe === "pass" ? "Rule passed testing" : ruleFound ? "Rule found, not yet tested" : "No rule yet";
      case 5: return triaged ? "Incident closed" : "Awaiting triage";
      case 6: return submitted ? "Report graded" : "Findings, timeline, decision";
    }
  };

  const toggleTheme = () => {
    document.documentElement.dataset.academyTheme = theme === "dark" ? "light" : "dark";
  };

  // detection test track
  const pipeIdx = PIPE_ORDER.indexOf(pipe);
  const nodes = [
    { at: "replay", done: "waiting", icon: Zap, title: "Replay a new variant", sub: "A different account and commands" },
    { at: "waiting", done: "raised", icon: Target, title: "Incident raised", sub: "Your rule must trigger" },
    { at: "lookalike", done: "quiet", icon: User, title: "Benign look-alike", sub: "Approved admin change" },
    { at: "quiet", done: "pass", icon: ShieldCheck, title: "No false positive", sub: "Your rule must stay silent" },
  ] as const;
  const nodesDone = nodes.filter((n) => pipeIdx >= PIPE_ORDER.indexOf(n.done)).length;
  const pipeMsg: Record<Pipe, string> = {
    idle: "Ready. Range will run a new attack variant that your rule has not seen before.",
    replay: `Running a new discovery variant on ${DEMO.host} as ${DEMO.replayAccount}…`,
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
    started && { t: "13:58", i: MessageSquare, e: <>{DEMO.incident} assigned to you by Noor</> },
    done.has(2) && { t: "14:01", i: Terminal, e: <>Activity replayed on {DEMO.host}: {V.commands.length} events</> },
    !!solved.f1 && { t: "14:05", i: User, e: <>Actor identified: <b>{V.account}</b></> },
    !!solved.f2 && { t: "14:08", i: ListOrdered, e: <>{V.commands.length} distinct commands in one burst</> },
    !!solved.f3 && { t: "14:09", i: Clock, e: <>First command: <b>{V.commands[0]}</b></> },
    !!solved.f4 && { t: "14:11", i: Server, e: <>Queries sent to the domain controller</> },
    ruleFound && { t: "14:16", i: ShieldCheck, e: <>Detection rule deployed</> },
    pipeIdx >= raisedIdx && { t: "14:21", i: Siren, e: <>{DEMO.triageIncident} raised: <b>{DEMO.replayAccount}</b></> },
    pipe === "pass" && { t: "14:22", i: Check, e: <>Rule tested: no false positive</> },
    triaged && { t: "14:26", i: Gavel, e: <>{DEMO.triageIncident} classified as true positive</> },
    submitted && { t: "14:33", i: Send, e: <>Report submitted to Noor</> },
  ] as (LogRow | false)[]).filter((x): x is LogRow => x !== false);

  // What each step asks for, as a goal and a short list that ticks itself as the
  // work lands. The first unticked item is the one to do now, so nobody has to
  // work out where they are from the page.
  const flagIcons: LucideIcon[] = [User, ListOrdered, Clock, Server];
  const GUIDE: Record<StepId, { goal: string; time: string; todos: { icon: LucideIcon; text: string; ok: boolean }[] }> = {
    1: {
      goal: "Find out what Noor is asking and take the case.",
      time: "3 min",
      todos: [
        { icon: MessageSquare, text: "Read Noor's message", ok: started || briefSeen },
        { icon: Server, text: `Note the host (${DEMO.host}) and your workspace`, ok: started || briefSeen },
        { icon: Check, text: "Accept the case", ok: started },
      ],
    },
    2: {
      goal: `Replay the recorded attack on ${DEMO.host} so its events reach your Sentinel logs.`,
      time: "5 min",
      todos: [
        { icon: Play, text: `Run the recorded session on ${DEMO.host}`, ok: watching || seen > 0 },
        { icon: Radio, text: `Watch all ${V.commands.length} events arrive in Sentinel`, ok: seen >= V.commands.length },
        { icon: ArrowRight, text: "Start the hunt", ok: done.has(2) },
      ],
    },
    3: {
      goal: "Use your own Sentinel logs to find who ran the commands and what they ran.",
      time: "15 min",
      todos: DEMO.flags.map((f, i) => ({ icon: flagIcons[i] ?? Flag, text: `Flag ${i + 1} · ${f.name}`, ok: !!solved[f.id] })),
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
        {todoBox(id)}
      </header>
    );
  };

  const todoBox = (id: StepId) => {
    const G = GUIDE[id];
    const now = G.todos.findIndex((t) => !t.ok);
    return (
        <div className="sm-todo">
          <p className="sm-todo__goal"><Target size={15} aria-hidden /><span><b>Your goal</b> {G.goal}</span></p>
          <ol className="sm-todo__list">
            {G.todos.map((t, i) => (
              <li key={t.text} className={t.ok ? "is-ok" : i === now ? "is-now" : undefined}>
                <span className="sm-todo__ic" aria-hidden>{t.ok ? <Check size={14} strokeWidth={3} /> : <t.icon size={14} />}</span>
                <span className="sm-todo__t">{t.text}</span>
                {t.ok ? <span className="sm-todo__tag sm-todo__tag--ok">Done</span> : i === now ? <span className="sm-todo__tag">Do this now</span> : null}
              </li>
            ))}
          </ol>
        </div>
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

  /** Noor, the Tier 2 lead, opens each step with what the last one changed. */
  const noor = (time: string, body: ReactNode) => (
    <div className="sm-card sm-msg sm-msg--step">
      <div className="sm-avatar" aria-hidden>N</div>
      <div>
        <p className="sm-msg__from"><strong>Noor</strong>Tier 2 lead · {time}</p>
        {body}
      </div>
    </div>
  );

  const nudge = (
    <button type="button" className="sm-nudge" onClick={() => setCoachOpen(true)}>
      <span className="sm-nudge__av"><Bot size={14} /></span>
      <span className="sm-nudge__t">{coach.nudge}</span>
      <span className="sm-nudge__go">Ask Coach <ArrowRight size={14} /></span>
    </button>
  );
  const upNext = (id: StepId) => <span className="sm-actions__note">Up next: {STEPS[id].title}</span>;
  const openDefender = (
    <a className="sm-btn" href="https://security.microsoft.com" target="_blank" rel="noreferrer">Open Defender <ExternalLink size={14} /></a>
  );

  return (
    <div className="sm-app" data-academy-theme={theme}>
      <header className="sm-top">
        {onExit && (
          <button type="button" className="sm-back" onClick={onExit} aria-label="Back to the SOC Center" title="Back to the SOC Center">
            <ArrowLeft size={17} />
          </button>
        )}
        <div className="sm-logo" aria-hidden><img src="/purvex-favicon.svg?v=3" alt="" width={34} height={34} /></div>
        <div className="sm-top__text">
          <p className="sm-top__kicker">{DEMO.week}</p>
          <p className="sm-top__name">{DEMO.incident} · {DEMO.title}</p>
        </div>
        <div className="sm-top__right">
          {preview ? (
            <span className="sm-status sm-status--preview"><span className="sm-dot" />Preview · sample data</span>
          ) : (
            <span className="sm-status" title={`Lab ${DEMO.host} and Sentinel workspace ${DEMO.workspace}`}><span className="sm-dot sm-dot--good" />Lab and Sentinel connected</span>
          )}
          <a className="sm-btn sm-btn--sm sm-defender" href="https://security.microsoft.com" target="_blank" rel="noreferrer" title="Open Microsoft Defender in a new tab" aria-label="Open Microsoft Defender in a new tab">
            <Shield size={15} /><span>Defender</span><ExternalLink size={12} />
          </a>
          <button type="button" className="sm-btn sm-btn--sm" onClick={() => setGuideOpen(true)} title="How a case works">
            <Compass size={15} /> Guide
          </button>
          <button type="button" className="sm-btn sm-btn--sm sm-btn--coach" onClick={() => setCoachOpen(true)} aria-expanded={coachOpen}>
            <Bot size={15} /> Ask Coach
          </button>
          {demo && (
            <button type="button" className="sm-btn sm-btn--sm" onClick={toggleTheme} aria-label="Switch theme">
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          )}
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
              <section>
                <p className="sm-eyebrow">Case 1 of 7 · Reconnaissance · about 45 minutes</p>
                <h1 className="sm-h">{DEMO.title}</h1>
                <p className="sm-lead">Earlier today, an account with no IT responsibilities ran a series of domain discovery commands on a domain controller in under two minutes. You are the Tier 1 analyst on shift, and the case is yours.</p>
                <div className="sm-todo--brief">{todoBox(1)}</div>
                <div className="sm-brief">
                  <div className="sm-card sm-msg">
                    <div className="sm-avatar" aria-hidden>N</div>
                    <div>
                      <p className="sm-msg__from"><strong>Noor</strong>Tier 2 lead · 13:58</p>
                      <p>Defender flagged a finance account enumerating the domain from {DEMO.host} late this morning. I need to know whether this is a user exploring the system or someone mapping our environment.</p>
                      <p>The alert gave us a summary but not the full process telemetry, so we will replay the session in your lab first. Then find out who did it and what they ran, build a rule so we catch the next one ourselves, and send me your report before you hand off.</p>
                    </div>
                  </div>
                </div>
                <dl className="sm-facts">
                  <div><dt><Database size={13} aria-hidden /> Workspace</dt><dd className="sm-mono">{DEMO.workspace}</dd></div>
                  <div><dt><Server size={13} aria-hidden /> Target host</dt><dd>{DEMO.host}</dd></div>
                  <div><dt><Flag size={13} aria-hidden /> Flags</dt><dd>{DEMO.flags.length} to capture</dd></div>
                  <div className="sm-facts__kc">
                    <dt><Route size={13} aria-hidden /> Kill chain · stage 1 of {KILL_CHAIN.length}</dt>
                    <dd><span className="sm-facts__bar">{KILL_CHAIN.map((k, i) => <i key={k} title={k} className={i === 0 ? "on" : undefined} />)}</span>Reconnaissance</dd>
                  </div>
                </dl>
                <div className="sm-sec">
                  <h2 className="sm-sec__h">What you will demonstrate</h2>
                  <div className="sm-prove">
                    {[
                      { icon: Search, t: "Investigation", s: "Identify the account, the commands and their sequence from your own Sentinel logs." },
                      { icon: ShieldCheck, t: "Detection", s: "Build a rule that detects a new variant of the attack and ignores legitimate admin activity." },
                      { icon: Target, t: "Triage", s: "Classify the incident correctly and attach the supporting evidence." },
                      { icon: FileText, t: "Reporting", s: "Write a report the next analyst can act on without needing to follow up with you." },
                    ].map((p) => (
                      <div key={p.t} className="sm-prove__item">
                        <span className="sm-prove__ic"><p.icon size={17} /></span>
                        <span><span className="sm-prove__t">{p.t}</span><span className="sm-prove__s">{p.s}</span></span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="sm-values"><Fingerprint size={15} /> The accounts, timestamps and commands in this mission were generated for you. Every flag and every fact in your report must come from your own logs.</p>
                <div className="sm-actions" ref={briefEnd}>
                  <button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(1)}><Check size={16} strokeWidth={3} /> Accept the case</button>
                </div>
              </section>
            )}

            {step === 2 && !complete && (
              <section>
                {head(2)}
                {noor("13:59", <p>Range has the session from the alert. Replay it on {DEMO.host} and confirm every event lands in Sentinel. I&apos;ve kept the account and the commands out of this view: finding them is your job.</p>)}
                <p className="sm-lead">Range runs the recorded session on your {DEMO.host}, exactly as it happened. The details stay sealed here and appear only in your Sentinel logs.</p>
                <div className={building ? "sm-attck is-building" : "sm-attck"} key={V.code}>
                  <div className="sm-attck__head">
                    <span className="sm-attck__k">{building ? <><Loader2 size={13} className="sm-spin" /> Generating a new variant</> : "MITRE ATT&CK mapping"}</span>
                    <a className="sm-attck__more" href="https://attack.mitre.org/tactics/TA0007/" target="_blank" rel="noreferrer">Discovery · TA0007 <ExternalLink size={12} /></a>
                  </div>
                  <ul className="sm-attck__list">
                    {V.techniques.map((t) => (
                      <li key={t.id}>
                        <a href={`https://attack.mitre.org/techniques/${t.id}/`} target="_blank" rel="noreferrer"><b>{t.id}</b>{t.name}<ExternalLink size={11} /></a>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="sm-term">
                  <div className="sm-term__bar">
                    <span className="sm-term__dots" aria-hidden><i /><i /><i /></span>
                    <span className="sm-term__title">Recorded session · {DEMO.host} · account sealed</span>
                    {seen >= V.commands.length ? (
                      <span className="sm-ran"><Check size={13} strokeWidth={3} /> Ran {V.commands.length} of {V.commands.length}</span>
                    ) : (
                      <button type="button" className="sm-run" onClick={() => setWatching(true)} disabled={watching || building}>
                        {watching ? <><Loader2 size={13} className="sm-spin" /> Running</> : <><Play size={13} /> Run on {DEMO.host}</>}
                      </button>
                    )}
                  </div>
                  <div className="sm-term__lines">
                    {V.commands.map((c, i) => {
                      const state = i < seen ? "is-done" : watching && i === seen ? "is-run" : "";
                      return (
                        <div key={c} className={`sm-cmd ${state}`}>
                          <span className="sm-cmd__code"><span className="ps">PS C:\&gt; </span><span className="sm-seal-bar" style={{ width: `${Math.min(c.length, 34)}ch` }} aria-label="Sealed command" /></span>
                          <span className="sm-cmd__st">{i < seen ? <Check size={13} strokeWidth={3} /> : watching && i === seen ? <Loader2 size={13} className="sm-spin" /> : null}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="sm-sec">
                  <div className="sm-card">
                    <div className="sm-feed__head">
                      <span className={seen < V.commands.length ? "sm-live" : "sm-live sm-live--off"}><i />{seen < V.commands.length ? "LIVE" : "DONE"}</span>
                      <span>{seen < V.commands.length ? <>Range is monitoring <strong>{DEMO.workspace}</strong></> : <><strong>All events confirmed</strong> in your workspace</>}</span>
                      <span className="sm-feed__count">{seen} / {V.commands.length}</span>
                    </div>
                    <table className="sm-table">
                      <thead><tr><th>Time</th><th>Event</th><th>Host</th><th>Command line</th><th>Status</th></tr></thead>
                      <tbody>
                        {V.commands.map((c, i) => i < seen ? (
                          <tr key={c} className={i === seen - 1 ? "is-new" : undefined}>
                            <td className="sm-mono">{eventTime(i)}</td>
                            <td>Sysmon 1</td>
                            <td className="sm-mono">{DEMO.host}</td>
                            <td><span className="sm-seal-bar" style={{ width: `${Math.min(c.length, 26)}ch` }} aria-label="Sealed until you find it" /></td>
                            <td><span className="sm-pill sm-pill--good"><Check size={11} strokeWidth={3} /> In Sentinel</span></td>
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
                </div>
                <div className="sm-actions">
                  {seen < V.commands.length ? (
                    demo && (
                      <>
                        {seen === 0 && !watching && <button type="button" className="sm-btn sm-btn--demo" onClick={rebuild} disabled={building}>Demo: generate another student&apos;s variant</button>}
                      </>
                    )
                  ) : (
                    <><button type="button" className="sm-btn sm-btn--prim" onClick={() => finish(2)}>Start the hunt</button>{upNext(2)}</>
                  )}
                </div>
              </section>
            )}

            {step === 3 && !complete && (
              <section>
                {head(3)}
                {noor("14:01", <p>Everything is in Sentinel. Answer four questions for me: who ran it, how much they ran, where they started, and whether they went after the domain itself.</p>)}
                <p className="sm-lead">Open your workspace in the Microsoft Defender portal and query your logs with KQL. Each answer comes from your own telemetry, so no two students share the same flags.</p>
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
                    if (f.id !== activeFlag) {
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
                              <button type="button" className="sm-linkbtn" onClick={() => askCoach(`I'm stuck on flag ${i + 1}: ${f.q}`, f.coach)}><Bot size={14} /> Ask Coach</button>
                              <span className="sm-tries">{left} of {MAX_TRIES} tries left</span>
                            </div>
                            {hints[f.id] && <p className="sm-hint"><Lightbulb size={14} /> <span>{f.hint}</span></p>}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                {solvedCount === DEMO.flags.length && (
                  <div className="sm-sec sm-unsealed">
                    <h2 className="sm-sec__h"><Fingerprint size={17} className="sm-ic--accent" /> What you uncovered<small>Unsealed from your logs</small></h2>
                    <div className="sm-card">
                      <table className="sm-table">
                        <thead><tr><th>Time</th><th>Account</th><th>Host</th><th>Command line</th></tr></thead>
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
                  {sim && (
                    <p className="sm-demo-ans">
                      <span>{preview ? "Sample answers" : "Demo answers"}</span>
                      {V.answerHint.split(" · ").map((a) => <code key={a}>{a}</code>)}
                    </p>
                  )}
                </div>
                <div className="sm-actions">
                  <button type="button" className="sm-btn sm-btn--prim" disabled={solvedCount < DEMO.flags.length} onClick={() => finish(3)}>Build the detection</button>
                  {openDefender}
                  {solvedCount < DEMO.flags.length && <span className="sm-actions__note">Capture all {DEMO.flags.length} flags to continue.</span>}
                </div>
              </section>
            )}

            {step === 4 && !complete && (
              <section>
                {head(4)}
                {noor("14:12", <p>So it was <strong>{V.account}</strong>: {V.commands.length} commands in under two minutes, starting with <span className="sm-mono">{V.commands[0]}</span>. We only caught it because Defender happened to flag it. Build me a rule that catches the next one on its own, without paging us every time IT runs net user.</p>)}
                <p className="sm-lead">Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new variant from a different account, and against legitimate admin activity that looks similar.</p>
                {nudge}
                {!ruleFound ? (
                  <div className="sm-card sm-scan">
                    <span className="sm-scan__ring" aria-hidden><i /></span>
                    <span><strong>Scanning {DEMO.workspace} for new analytics rules</strong><span>No new rules since the mission started · last checked 14:12</span></span>
                  </div>
                ) : (
                  <div className="sm-card sm-rule">
                    <div className="sm-rule__head"><ShieldCheck size={17} className="sm-ic--good" /><span className="sm-rule__name">{DEMO.rule.name}</span><span className="sm-rule__meta">Scheduled · every 5 min · found 14:16</span></div>
                    <div className="sm-term"><pre><Kql code={DEMO.rule.kql} /></pre></div>
                  </div>
                )}
                {ruleFound && (
                  <div className="sm-sec">
                    <h2 className="sm-sec__h">Live test<small>{nodesDone} of {nodes.length} checks</small></h2>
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
                        <div><p className="sm-pass__t">Rule passed</p><p className="sm-pass__s">It detected the new variant and ignored legitimate admin activity. It has been added to your portfolio.</p></div>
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
              </section>
            )}

            {step === 5 && !complete && (
              <section>
                {head(5)}
                {noor("14:22", <><p>Your rule has its first catch: <strong>{DEMO.replayAccount}</strong>, running the same pattern on {DEMO.host}. Treat it as real from here on. Two finance accounts mapping the domain on the same day is no longer one curious user.</p><p>Work the incident and tell me whether the two are connected.</p></>)}
                <p className="sm-lead">Work {DEMO.triageIncident} in the Defender portal as a Tier 1 analyst would. Range reads the owner, status, classification and comments you set there.</p>
                {nudge}
                <div className="sm-card sm-inc">
                  <div className="sm-inc__head">
                    <div className="sm-inc__meta">
                      <span className="sm-sev">Medium</span>
                      <span className="sm-inc__no">{DEMO.triageIncident}</span>
                      <span>· Raised 14:21 by your rule</span>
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
                  <h2 className="sm-sec__h">What Range checks<small>{triaged ? "4 of 4" : "0 of 4"}</small></h2>
                  <div className="sm-card">
                    <ul className="sm-checks">
                      {[
                        ["Assigned to you", "Owner"],
                        ["Closed, or escalated with a note", "Status"],
                        ["Classified as true positive", "Range ran a real attack"],
                        ["Comment links the activity to the first account", "Comments"],
                      ].map(([c, s], i) => (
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
                      <a className="sm-btn" href="https://security.microsoft.com" target="_blank" rel="noreferrer">Open the incident <ExternalLink size={14} /></a>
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
                {noor("14:27", <p>Good triage. This leaves the SOC tonight, so whoever picks it up must be able to act without calling you. Give me both accounts, the timeline, your decision and what you checked to rule out an approved change.</p>)}
                <p className="sm-lead">Range verifies your facts against what actually happened in your lab, and Coach assesses your reasoning.</p>
                {nudge}
                {!submitted ? (
                  <div className="sm-report">
                    <form onSubmit={(e) => { e.preventDefault(); if (reportReady) setSubmitted(true); }}>
                      <label className="sm-field">
                        <span className="sm-field__label"><FileText size={15} /> Summary</span>
                        <span className="sm-field__help">What happened, who was involved and how confident you are.</span>
                        <textarea id="rep-summary" className="sm-input sm-textarea" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={`At 14:00, the account ${V.account} ran ${V.commands.length} domain discovery commands on ${DEMO.host}. At 14:21, ${DEMO.replayAccount} ran the same pattern…`} />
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
                        <span className="sm-field__help">Accounts, hosts and commands, separated by commas.</span>
                        <input id="rep-iocs" className="sm-input sm-input--mono" value={iocs} onChange={(e) => setIocs(e.target.value)} placeholder={`${V.account}, ${DEMO.replayAccount}, ${DEMO.host}, net group /domain`} />
                      </label>
                      <div className="sm-field">
                        <span className="sm-field__label"><Gavel size={15} /> Decision</span>
                        <div className="sm-choices" role="radiogroup" aria-label="Decision">
                          {([
                            ["close", "Close as benign", "The activity has a legitimate explanation, such as an approved change."],
                            ["contain", "Contain", "Disable both accounts and close as a true positive."],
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
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>Both accounts and the host match the activity Range generated.</li>
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>Timeline entries fall within the attack window.</li>
                        <li><span className="sm-ic sm-ic--good"><Check size={16} strokeWidth={3} /></span>Incident {DEMO.triageIncident} is referenced.</li>
                      </ul>
                    </div>
                    <div className="sm-card sm-grade">
                      <div className="sm-grade__head"><span className="sm-coach__av sm-coach__av--sm"><Bot size={14} /></span><strong>Coach review</strong><span className="sm-grade__score">Strong</span></div>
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
                <div className="sm-done__noor">{noor("14:34", <p>{NOOR_CLOSE[decision || "contain"]} Your rule stays on in production, so next time we&apos;ll know within five minutes.</p>)}</div>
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
                    <p className="sm-pcard__s">Detected a new attack variant and ignored approved admin activity. The KQL, test results, the incident it raised and your report are attached.</p>
                  </div>
                </div>
                <div className="sm-actions">
                  {preview ? (
                    <button type="button" className="sm-btn sm-btn--prim" onClick={onNext}>Back to the SOC Center <ArrowRight size={16} /></button>
                  ) : (
                    <>
                      <button type="button" className="sm-btn sm-btn--prim" onClick={onNext}>Next case: Credential access <ArrowRight size={16} /></button>
                      <button type="button" className="sm-btn">View my portfolio</button>
                    </>
                  )}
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

      {guideOpen && (
        <div className="sm-guide" role="dialog" aria-modal="true" aria-labelledby="sm-guide-h">
          <div className="sm-guide__scrim" onClick={closeGuide} aria-hidden />
          <div className="sm-guide__card">
            <p className="sm-eyebrow"><Compass size={13} aria-hidden /> Guide</p>
            <h2 id="sm-guide-h" className="sm-guide__h">How a case works</h2>
            <ul className="sm-guide__list">
              {[
                { icon: ListOrdered, t: "Six steps, in order", s: "They run down the left. Each one opens when the one before it is done, and you can go back to any step you have finished." },
                { icon: Target, t: "One thing at a time", s: "Every step starts with your goal and a short list. The thing to do now is marked, and items tick themselves as your work lands." },
                { icon: ShieldCheck, t: "Range checks your work", s: "Your answers come from your own lab and Sentinel logs, and Range verifies them there. Typing a guess is not enough." },
                { icon: LifeBuoy, t: "Stuck? Ask for a hint", s: "Stuck? at the foot of every step has hints, the brief and Coach. Coach asks you questions back rather than giving you the answer." },
              ].map((r) => (
                <li key={r.t}>
                  <span className="sm-guide__ic" aria-hidden><r.icon size={18} /></span>
                  <span><b>{r.t}</b><small>{r.s}</small></span>
                </li>
              ))}
            </ul>
            <button type="button" className="sm-btn sm-btn--prim sm-guide__go" onClick={closeGuide} autoFocus>
              {started ? "Back to the case" : "Start the case"} <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        </div>
      )}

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
            <div className="sm-drawer__head">
              <span className="sm-coach__av"><Bot size={17} /></span>
              <span className="sm-drawer__title"><strong>Coach</strong><span>Guides you with questions · never gives the answer</span></span>
              <button type="button" className="sm-x" onClick={closeCoach} aria-label="Close Coach"><X size={16} /></button>
            </div>
            <div className="sm-drawer__ctx">
              <span className="sm-tag sm-tag--accent"><StepIcon size={12} /> Step {step} · {STEPS[step - 1].short}</span>
              <span className="sm-tag"><Database size={12} /> {DEMO.workspace}</span>
            </div>
            <div className="sm-drawer__body">
              {coachMsgs.length === 0 && (
                <div className="sm-turn">
                  <p className="sm-turn__who"><Bot size={12} /> Coach</p>
                  <p className="sm-turn__text">{coach.nudge} What are you working on?</p>
                </div>
              )}
              {coachMsgs.map((m, i) =>
                m.role === "user" ? (
                  <p key={i} className="sm-turn__user">{m.text}</p>
                ) : (
                  <div key={i} className="sm-turn">
                    <p className="sm-turn__who"><Bot size={12} /> Coach</p>
                    <p className="sm-turn__text">{m.text}</p>
                  </div>
                ),
              )}
              {coachBusy && (
                <div className="sm-turn">
                  <p className="sm-turn__who"><Bot size={12} /> Coach</p>
                  <span className="sm-dots" aria-label="Coach is thinking"><i /><i /><i /></span>
                </div>
              )}
              {!coachBusy && (
                <div className="sm-followups">
                  <span className="sm-followups__label"><Sparkles size={12} /> Keep going</span>
                  {coach.prompts.map((q) => (
                    <button key={q} type="button" className="sm-followup" onClick={() => askCoach(q)}>{q}</button>
                  ))}
                </div>
              )}
            </div>
            <form className="sm-drawer__foot" onSubmit={(e) => { e.preventDefault(); askCoach(coachInput); }}>
              <input className="sm-input" id="coach-input" aria-label="Message Coach" placeholder="Ask about this step" value={coachInput} onChange={(e) => setCoachInput(e.target.value)} autoComplete="off" />
              <button type="submit" className="sm-btn sm-btn--prim" aria-label="Send" disabled={!coachInput.trim() || coachBusy}><Send size={16} /></button>
            </form>
          </aside>
        </>
      )}
    </div>
  );
}
