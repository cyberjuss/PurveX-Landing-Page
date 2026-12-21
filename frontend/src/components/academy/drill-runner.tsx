"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, Loader2, RefreshCw, Timer, X } from "lucide-react";
import { useCoach } from "@/components/academy/coach-context";
import { useHostedLab } from "@/components/academy/hosted-lab-button";
import { academyFetch, localDay, READINESS_PATH, useResults } from "@/lib/academy-client";
import { DeskQueue, type DeskTicket } from "@/components/academy/desk-queue";
import type { FeedRow } from "@/lib/academy-lab-feed";
import { lessonFor } from "@/lib/academy-job-lessons";
import { currentRank } from "@/lib/academy-badges";
import { askForProofShot } from "@/lib/academy-proof";
import { SKILLS, type Skill } from "@/lib/academy-score";
import "./drill.css";

// A lab fix the check just confirmed can go on the Proof Profile with a screenshot.
function offerProofShot(entry: DrillEntry) {
  const fix = (entry.detail ?? []).find((d) => d.k === "change" && d.c === 1 && d.j);
  if (fix?.j) askForProofShot(fix.j, entry.mode === "ctf" ? "Weekly CTF" : "Daily drill");
}

export type DrillStatus = {
  /** This week's live shift has been worked. */
  shiftDone?: boolean;
  stats: {
    days: string[];
    streak: number;
    longest: number;
    total: number;
    today: DrillEntry | null;
    bestTimed: DrillEntry | null;
    lastTimed: DrillEntry | null;
    lastDay: string | null;
  };
  lab: { synced: boolean; live: boolean; syncedAt: string | null; ago: string | null; days: number | null; security: boolean; events: boolean; verified?: boolean; feed?: FeedRow[] };
  focus: string | null;
  level: { n: number; name: string };
  ctf: { week: string; entry: DrillEntry | null };
  report: Report;
  missed: Missed[];
  chats: { base: number; bonus: number; parts: { label: string; n: number }[] };
  incidentUntil: string | null;
  jobs: JobRow[];
  nextJob: string | null;
  findings: Finding[];
};

type Finding = { id: string; severity: "high" | "medium" | "low"; title: string; facts: string; fixable: boolean; job: string; ticket?: string | null };

type JobRow = { id: string; label: string; skill: Skill; lab: boolean; security: boolean; status: "new" | "practiced" | "proven"; correct: number; asked: number };

type Missed = { day: string; mode: string; title: string; skill: Skill; prompt: string; picked: string; answer: string; explain: string };

type Report = {
  from: string;
  to: string;
  drills: number;
  daysActive: number;
  asked: number;
  correct: number;
  accuracy: number | null;
  levelName: string;
  skills: { skill: Skill; label: string; asked: number; correct: number; pct: number | null }[];
  weakest: { label: string; pct: number | null } | null;
  themes: { theme: string; missed: number; asked: number }[];
  next: string;
};

type Mode = "daily" | "timed" | "ctf";
const MODE_LABEL: Record<string, string> = { daily: "Daily case", timed: "Timed cases", ctf: "Weekly investigation", coach: "Practice", shift: "Shift" };

type DrillEntry = { id: string; day: string; mode: string; correct: number; total: number; seconds: number; detail?: { t: string; k?: string; c?: number; j?: string }[] };
type Item = { skill: Skill; title: string; story?: string; prompt: string; evidence?: string[]; choices: string[]; free?: boolean; format?: string; kind?: "decide" | "respond" | "change"; long?: boolean; checklist?: string[]; checkCount?: number; setup?: { note: string; script: string }; job?: string; gated?: boolean };
type TaskInfo = { setup?: { note: string; script: string }; checklist?: string[]; checkCount?: number };
type CheckRes = { needsSetup?: boolean; fresh: boolean; results: { label: string; ok: boolean }[]; syncedAgo: string | null; passed: boolean };
type Review = { title: string; skill: Skill; picked: string | null; answer: string; correct: boolean; explain: string; steps?: string[]; runbook?: string[]; exam?: string[] };
type Run = { mode: Mode; token: string; items: Item[]; limit: number; ai: boolean; startedAt: number };
type Result = { entry: DrillEntry; review: Review[]; late: boolean; counted: boolean; items: Item[] } & DrillStatus;

export { localDay };

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const LETTERS = ["A", "B", "C", "D"];

export function scoreLabel(e: DrillEntry) {
  return e.total === 1 ? (e.correct ? "Solved" : "Missed") : `${e.correct}/${e.total}`;
}

export function drillPassed(e: DrillEntry) {
  return e.total > 0 && e.correct * 2 >= e.total;
}

export function labLine(lab: DrillStatus["lab"]) {
  if (!lab.synced) return "";
  const stale = lab.days !== null && lab.days >= 7;
  return stale ? "Turn your domain controller on to refresh it" : "";
}

export function streakLine(s: DrillStatus["stats"]) {
  if (s.today) return s.streak > 1 ? `${s.streak} days in a row · See you tomorrow` : "Done for today · Come back tomorrow to start a streak";
  if (s.streak > 0) return `${s.streak}-day streak. Do today's case to keep it.`;
  if (s.total > 0) return s.longest > 1 ? `Your best is ${s.longest} days · Start a new streak today` : "Start a streak today";
  return "One case a day · About five minutes";
}

// The queue's teasers change with the calendar: today's ticket by the day,
// the weekly alert by the ISO week. Each pick holds for its whole day or week,
// so a reload never reshuffles the desk, and the next one reads differently.
const pick = <T,>(list: readonly T[], seed: number) => list[((seed % list.length) + list.length) % list.length];

type Person = { requester: string; requesterRole: string };
const STAFF: Record<"security" | "access" | "it", Person[]> = {
  security: [
    { requester: "CISO", requesterRole: "Security" },
    { requester: "Priya Shah", requesterRole: "SOC Lead" },
    { requester: "Marcus Lee", requesterRole: "Security Analyst" },
  ],
  access: [
    { requester: "Devon Brooks", requesterRole: "Compliance Officer" },
    { requester: "Hannah Cole", requesterRole: "Internal Audit" },
    { requester: "Sam Ortiz", requesterRole: "HR Partner" },
  ],
  it: [
    { requester: "Alex Rivera", requesterRole: "IT Systems Administrator" },
    { requester: "Jordan Kim", requesterRole: "Help Desk Lead" },
    { requester: "Taylor Nguyen", requesterRole: "Office Manager" },
    { requester: "Chris Patel", requesterRole: "Finance Analyst" },
  ],
};

/** Who hands out today's ticket: someone from PurveX's staff whose area is today's focus, a different one day to day. */
function lead(focus: string | null | undefined, day: number): Person {
  const f = (focus ?? "").toLowerCase();
  const area = /security|log/.test(f) ? "security" : /access|risk/.test(f) ? "access" : "it";
  return pick(STAFF[area], day);
}

const DAILY_TITLES = [
  "New ticket waiting for triage",
  "A user is waiting on the help desk",
  "Unassigned ticket in the queue",
  "Request passed up from the front desk",
  "Call logged before you came in",
  "Ticket reopened by the requester",
  "Urgent ask from down the hall",
];

const WEEKLY_ALERTS: { title: string; summary: string; requester: string; requesterRole: string }[] = [
  { title: "Escalated alert in your Security log", summary: "One hard investigation from your own lab", requester: "CISO", requesterRole: "Escalated from monitoring" },
  { title: "Suspicious activity on your domain controller", summary: "Trace it through your lab's own events and name what happened", requester: "Priya Shah", requesterRole: "SOC Lead" },
  { title: "Monitoring raised an alert overnight", summary: "Nobody has looked at it yet · Work out what fired and why", requester: "Microsoft Defender", requesterRole: "Automated detection" },
  { title: "Odd pattern in this week's sign-ins", summary: "Read your Security log and find the account behind it", requester: "Marcus Lee", requesterRole: "Threat Intel" },
  { title: "Tier 2 handed down an open alert", summary: "They want an answer before the weekly review", requester: "Riley Grant", requesterRole: "Tier 2 Lead" },
  { title: "An alert nobody triaged since Friday", summary: "Find what it caught in your own lab before it ages out", requester: "CISO", requesterRole: "Escalated from monitoring" },
];

/** The day of the year, for the daily ticket number. Matches the Desk. */
function dayOfYear(d = new Date()) {
  return Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86_400_000);
}

/** The ISO week number, for the weekly alert's ticket number. */
function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
}

function lastSeven() {
  const out: { day: string; label: string; date: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({
      day: localDay(d),
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      date: String(d.getDate()),
    });
  }
  return out;
}

function TaskPanel({ task, checkRes }: { task: TaskInfo; checkRes: CheckRes | null }) {
  // Once a fresh result is in, it says the same thing the plain checklist
  // did, plus pass/fail -- showing both just repeats every line twice.
  const showResults = Boolean(checkRes?.fresh && !checkRes.needsSetup);
  return (
    <div className="dr-task">
      <span className="rd-kicker">Fix it in your lab</span>
      {showResults ? (
        <ul className="dr-task__list">
          {checkRes!.results.map((r) => (
            <li key={r.label} className={r.ok ? "is-ok" : "is-bad"}>
              <i aria-hidden>{r.ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}</i>
              {r.label}
            </li>
          ))}
        </ul>
      ) : task.checklist ? (
        <ul className="dr-task__list">
          {task.checklist.map((c) => (
            <li key={c}>
              <i aria-hidden />
              {c}
            </li>
          ))}
        </ul>
      ) : (
        <p>
          You are checked on the result: {task.checkCount} things must be true when you are done. Work out what the job needs.
        </p>
      )}
      <p className="dr-task__sync">
        Your lab reports about every minute · Make the change then check
      </p>
      {checkRes?.needsSetup && (
        <p className="dr-checks__stale">
          The practice account is not in your lab yet · Run the setup script on the domain controller then check again
        </p>
      )}
      {checkRes && !checkRes.fresh && (
        <p className="dr-checks__stale">
          Your lab has not reported since you started{checkRes.syncedAgo ? ` (last report ${checkRes.syncedAgo})` : ""}. Make the change, sync, then check again.
        </p>
      )}
    </div>
  );
}

function Scenario({
  caseNo,
  item,
  picked,
  onPick,
  hint,
  onHint,
  checkRes,
  unlock,
  jobLabel,
}: {
  jobLabel?: string;
  caseNo: string;
  item: Item;
  picked: string | null;
  onPick: (c: string) => void;
  hint: string | null;
  onHint: () => void;
  checkRes: CheckRes | null;
  unlock: TaskInfo | null;
}) {
  const lesson = lessonFor(item.job, item.skill);
  return (
    <div className="dr-card">
      <div className="dr-card__top">
        <span className="rd-kicker">
          Case {caseNo} · {SKILLS[item.skill].label}
          {jobLabel ? ` · ${jobLabel}` : ""}
        </span>
        {/* A new tab, so the case and its clock stay where they are. */}
        <a className="dr-readup" href={lesson.href} target="_blank" rel="noopener" title={`Opens the ${lesson.label} lesson in a new tab`}>
          <BookOpen className="h-3.5 w-3.5" /> Read up · {lesson.label}
        </a>
      </div>
      <h2 className="dr-card__title">{item.title}</h2>
      {item.story && <p className="dr-story">{item.story}</p>}
      {item.evidence && (
        <div className="dr-term" aria-label="Evidence">
          <div className="dr-term__bar">
            <i />
            <i />
            <i />
            <span>Evidence</span>
          </div>
          <pre>{item.evidence.join("\n")}</pre>
        </div>
      )}
      <h3 className="dr-question">{item.prompt}</h3>
      {item.kind === "change" ? (
        <TaskPanel task={item} checkRes={checkRes} />
      ) : item.kind === "respond" ? (
        <div className="dr-free">
          <label htmlFor="dr-answer">{item.format || "Write your answer"}</label>
          <textarea
            id="dr-answer"
            rows={6}
            value={picked ?? ""}
            onChange={(e) => onPick(e.target.value)}
            maxLength={1200}
            placeholder="First I would… because… Before that I would check…"
          />
          <span className="dr-free__count">{(picked ?? "").length} / 1200</span>
        </div>
      ) : item.free ? (
        <div className="dr-free">
          <label htmlFor="dr-answer">{item.format || "Type your answer"}</label>
          <input
            id="dr-answer"
            type="text"
            value={picked ?? ""}
            onChange={(e) => onPick(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="answer"
            disabled={Boolean(item.gated && unlock)}
          />
          {hint ? (
            <p className="dr-hint">Hint: {hint}</p>
          ) : (
            <button type="button" className="dr-link" onClick={onHint}>
              Need a hint?
            </button>
          )}
          {item.gated && unlock && <TaskPanel task={unlock} checkRes={checkRes} />}
        </div>
      ) : (
        <div className="dr-choices" role="radiogroup">
          {item.choices.map((c, i) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={picked === c}
              className={`dr-choice${picked === c ? " dr-choice--on" : ""}`}
              onClick={() => onPick(c)}
            >
              <b>{LETTERS[i]}</b>
              <span>{c}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}


type Challenge = { code: string; target: string; command: string; expiresAt: string };
type VerifyState = { verified: boolean; verifiedAt: string | null; live: boolean; challenge: Challenge | null };

// Proves the lab is live: plant a one-time code, and the next snapshot has to contain it.
function VerifyLab({ verified, onVerified }: { verified: boolean; onVerified: () => void }) {
  const [state, setState] = useState<VerifyState | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const call = useCallback(async (action?: "start" | "check") => {
    const res = await academyFetch("/academy/api/lab-verify", action
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }
      : undefined);
    const data = await res.json();
    if (!res.ok && !data.challenge) throw new Error(data.error || "Could not reach the lab check");
    return data as VerifyState & { passed?: boolean; fresh?: boolean; error?: string };
  }, []);

  useEffect(() => {
    call().then(setState).catch(() => {});
  }, [call]);

  async function run(action: "start" | "check") {
    setBusy(true);
    setNote(null);
    try {
      const data = await call(action);
      setState(data);
      if (action === "check") {
        if (data.passed) {
          setNote("Verified · You can remove the code from the description now");
          onVerified();
        } else {
          setNote(data.fresh ? "The code is not in your lab yet · Check the description and try again" : "Waiting for a report that includes this code");
        }
      }
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not check your lab");
    } finally {
      setBusy(false);
    }
  }

  const open = state?.challenge ?? null;
  // Once the lab is verified there is nothing to do here, so the section
  // stays out of the way; it shows again only while a check is under way.
  if (verified && !open && !note) return null;
  return (
    <section className="rd-sec dr-findings">
      <div className="rd-sec__head">
        <h2>Verify your lab</h2>
        <p>
          {verified
            ? "Lab verified · A code you planted showed up live"
            : "Plant a one-time code to prove the lab is yours"}
        </p>
      </div>
      {open ? (
        <div className="dr-verify">
          <div className="dr-verify__code">
            <span>Your code</span>
            <strong>{open.code}</strong>
            <em>4 hours</em>
          </div>
          <p>Set the description of {open.target} to this code, then check.</p>
          <div className="dr-verify__cmd">
            <code>{open.command}</code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(open.command);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1200);
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <button type="button" className="dr-verify__go" disabled={busy} onClick={() => void run("check")}>
            {busy ? "Checking…" : "Check my lab"}
          </button>
          {note && <p className="dr-verify__note">{note}</p>}
        </div>
      ) : (
        <button type="button" className="dr-verify__go" disabled={busy} onClick={() => void run("start")}>
          {busy ? "Starting…" : verified ? "Verify again" : "Start verification"}
        </button>
      )}
      {!open && note && <p className="dr-verify__note">{note}</p>}
    </section>
  );
}

export function DrillRunner() {
  const { ask } = useCoach();
  const rank = currentRank(useResults());
  // The lab's own state as well as whether they have one. A stopped lab is
  // never going to send anything, so "waiting for your lab" is a lie told to
  // somebody who only needs to be handed the start button.
  const { available: hostedLab, state: labState, primary: startLab, waiting: labBusy } = useHostedLab();
  // Which row is working, and which row failed. A single flag made every button
  // say "Writing…" at once, and a single error landed under all four rows
  // rather than against the one the person had just pressed.
  const [starting, setStarting] = useState<Mode | null>(null);
  const [errorMode, setErrorMode] = useState<Mode | null>(null);
  const [status, setStatus] = useState<DrillStatus | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const finishing = useRef(false);

  // The portfolio links here naming the job it wants done. Read it once, aim
  // the next start at it, and take it off the URL so a reload is a normal day.
  const [wantJob, setWantJob] = useState<string | null>(null);
  useEffect(() => {
    const job = new URLSearchParams(window.location.search).get("job");
    if (!job) return;
    setWantJob(job);
    const url = new URL(window.location.href);
    url.searchParams.delete("job");
    window.history.replaceState(null, "", url.toString());
  }, []);

  const load = useCallback(() => {
    academyFetch(`/academy/api/drill?day=${localDay()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setStatus(d))
      .catch(() => {});
  }, []);

  useEffect(load, [load]);

  // The drill status is read once, so a lab that came up after the page loaded
  // left the investigation row on "Waiting for your lab" until it was clicked.
  // Re-read it while the lab is up and its Security log has not landed yet.
  const labUp = hostedLab && (labState === "ready" || labState === "starting");
  const ctfWaiting = Boolean(status && !status.ctf.entry && !status.lab.events);
  // The lab reported in the last few minutes and its digest was still empty: its
  // Security log has nothing in the window to draw from, and waiting will not
  // change that. Anything done in the lab writes events, and the next minute's
  // report carries them.
  const syncedAt = status?.lab.syncedAt ? Date.parse(status.lab.syncedAt) : NaN;
  const ctfQuietLog = labUp && ctfWaiting && Date.now() - syncedAt < 3 * 60_000;
  useEffect(() => {
    if (!labUp || !ctfWaiting) return;
    load();
    const t = window.setInterval(load, 15_000);
    return () => window.clearInterval(t);
  }, [labUp, ctfWaiting, load]);

  // The live feed: the lab reports about once a minute, so the Desk re-reads
  // it on the same beat while it is on screen, and stops while a case is open.
  const onFloor = !run && !result;
  const labSynced = Boolean(status?.lab.synced);
  useEffect(() => {
    if (!onFloor || !labSynced) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60_000);
    return () => window.clearInterval(t);
  }, [onFloor, labSynced, load]);

  // Pressing "Start your lab" on the investigation row means they want the
  // investigation, so it opens on its own once the lab has something to draw from.
  const ctfAfterLab = useRef(false);
  const startLabForCtf = () => {
    ctfAfterLab.current = true;
    void startLab();
  };
  useEffect(() => {
    if (!ctfAfterLab.current || !status?.lab.events || status.ctf.entry || run || busy) return;
    ctfAfterLab.current = false;
    void start("ctf");
  }, [status, run, busy]);

  async function getHint(token: string) {
    try {
      const res = await academyFetch("/academy/api/drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "hint", token }),
      });
      const data = await res.json();
      setHint(typeof data.hint === "string" ? data.hint : "No hint for this one");
    } catch {
      setHint("Could not load a hint");
    }
  }

  const [checkRes, setCheckRes] = useState<CheckRes | null>(null);
  const [unlock, setUnlock] = useState<TaskInfo | null>(null);

  async function unlockTask(current: Run, given: (string | null)[]) {
    setBusy(true);
    setError(null);
    try {
      const res = await academyFetch("/academy/api/drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unlock", token: current.token, answers: given }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not check your answer");
      if (!data.ok) {
        setError("Not right · Read the evidence again or ask for the hint");
        return;
      }
      setUnlock({ setup: data.setup, checklist: data.checklist, checkCount: data.checkCount });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check your answer");
    } finally {
      setBusy(false);
    }
  }

  async function checkLab(current: Run, given: (string | null)[] = []) {
    setBusy(true);
    setError(null);
    try {
      const res = await academyFetch("/academy/api/drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check", token: current.token, answers: given, day: localDay() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not check your lab");
      if (data.passed && data.entry) {
        offerProofShot(data.entry);
        setResult({ ...data, items: current.items });
        setStatus(data);
        setRun(null);
        return;
      }
      setCheckRes({ needsSetup: Boolean(data.needsSetup), fresh: Boolean(data.fresh), results: data.results ?? [], syncedAgo: data.syncedAgo ?? null, passed: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check your lab");
    } finally {
      setBusy(false);
    }
  }

  async function start(mode: Mode, format?: string, job?: string | null) {
    setBusy(true);
    setStarting(mode);
    setError(null);
    setErrorMode(null);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 70_000);
    try {
      const res = await academyFetch("/academy/api/drill", {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", mode, day: localDay(), format, job: job ?? undefined }),
      });
      const text = await res.text();
      let data: { error?: string; done?: boolean; items?: unknown[]; token?: string; limitSeconds?: number; ai?: boolean } | null = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (!res.ok || !data) throw new Error(data?.error || "Could not open the case · Try again in a minute");
      if (data.done) {
        setStatus(data as DrillStatus);
        return;
      }
      if (!data.token || !Array.isArray(data.items) || data.items.length === 0) {
        throw new Error(data.error || "Could not write this one · Try again in a minute");
      }
      finishing.current = false;
      setResult(null);
      setHint(null);
      setCheckRes(null);
      setUnlock(null);
      setIdx(0);
      setAnswers(data.items.map(() => null));
      setNow(Date.now());
      setRun({ mode, token: data.token, items: data.items as Run["items"], limit: data.limitSeconds ?? 0, ai: Boolean(data.ai), startedAt: Date.now() });
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      setError(aborted ? "That took too long · Try again in a minute" : err instanceof Error ? err.message : "Could not open the case");
      setErrorMode(mode);
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
      setStarting(null);
    }
  }

  function exitDrill() {
    finishing.current = false;
    setLeaving(false);
    setRun(null);
    setAnswers([]);
    setHint(null);
    setCheckRes(null);
    setUnlock(null);
    setIdx(0);
    setError(null);
  }

  const finish = useCallback(async (current: Run, given: (string | null)[], final = false) => {
    if (finishing.current) return;
    finishing.current = true;
    setBusy(true);
    try {
      const res = await academyFetch("/academy/api/drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "finish", token: current.token, answers: given, day: localDay(), final }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not score the case");
      // A wrong typed answer to the weekly CTF does not close it. They can try again or give up.
      if (data.retry) {
        finishing.current = false;
        setError("Not right · Read the evidence again or ask for the hint");
        return;
      }
      if (data.entry) offerProofShot(data.entry);
      setResult({ ...data, items: current.items });
      setStatus(data);
      setRun(null);
    } catch (err) {
      finishing.current = false;
      setError(err instanceof Error ? err.message : "Could not score the case");
    } finally {
      setBusy(false);
    }
  }, []);

  // The clock ticks while a drill is running. A timed drill ends itself.
  useEffect(() => {
    if (!run) return;
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, [run]);

  const elapsed = run ? Math.max(0, Math.floor((now - run.startedAt) / 1000)) : 0;
  const left = run && run.limit > 0 ? Math.max(0, run.limit - elapsed) : null;

  useEffect(() => {
    if (run && left === 0) void finish(run, answers);
  }, [run, left, answers, finish]);

  if (run) {
    const single = run.items.length === 1;
    const item = run.items[idx];
    const last = idx === run.items.length - 1;
    const picked = answers[idx];
    const pick = (c: string) => setAnswers((a) => a.map((v, i) => (i === idx ? c : v)));
    return (
      <div className="rd dr dr--play dr--ws">
        <div className="dr-bar dr-bar--ticket">
          <span className="dr-ticket">
            <span className={`dr-ticket__pri${run.mode === "ctf" ? " is-p2" : ""}`}>{run.mode === "ctf" ? "High" : "Routine"}</span>
            <code className="dr-ticket__no">{run.mode === "ctf" ? `SEC-${isoWeek()}` : `INC-${20000 + dayOfYear()}`}</code>
          </span>
          <span className="rd-kicker">
            {run.mode === "timed"
              ? `Timed cases · ${idx + 1} of ${run.items.length}`
              : run.mode === "ctf"
                ? run.items[0]?.gated
                  ? "Weekly investigation · find it then contain it"
                  : "Weekly investigation · type your answer"
                : run.items[0]?.kind === "change"
                  ? "Daily lab task · make the change"
                  : run.items[0]?.kind === "respond"
                    ? "Daily written case"
                    : run.ai
                      ? "Daily case · written for you"
                      : "Daily case"}
          </span>
          <span className="dr-bar__end">
            <span className={`dr-clock dr-clock--big${left !== null && left <= 30 ? " dr-clock--low" : ""}`}>
              <Timer className="h-4 w-4" />
              {clock(left ?? elapsed)}
            </span>
          </span>
        </div>
        {!single && (
          <div className="dr-segs" aria-hidden>
            {run.items.map((_, i) => (
              <i key={i} className={i < idx ? "rd-tone-good" : i === idx ? "rd-tone-live" : "rd-tone-none"} />
            ))}
          </div>
        )}

        <div key={idx} className={dir === 1 ? "ax-enter-fwd" : "ax-enter-back"}>
          <Scenario jobLabel={status?.jobs.find((j) => j.id === item.job)?.label} caseNo={String((status?.stats.total ?? 0) + 1).padStart(2, "0")} item={item} picked={picked} onPick={pick} hint={hint} onHint={() => void getHint(run.token)} checkRes={checkRes} unlock={unlock} />
        </div>

        <div className="dr-actions">
          <span className="dr-actions__side">
            {leaving ? (
              <span className="dr-leave" role="alertdialog" aria-label="Leave this case?">
                <strong>Leave this case?</strong>
                <button type="button" className="dr-leave__stay" onClick={() => setLeaving(false)}>
                  Keep working
                </button>
                <button type="button" className="dr-leave__go" onClick={exitDrill}>
                  Leave
                </button>
              </span>
            ) : (
              <button type="button" className="dr-exit" onClick={() => setLeaving(true)}>
                <X className="h-4 w-4" /> Exit
              </button>
            )}
            {item.gated && !unlock ? (
              <button type="button" className="dr-link" disabled={busy} onClick={() => void finish(run, answers, true)}>
                Give up and see the answer
              </button>
            ) : item.kind === "change" || (item.gated && unlock) ? null : idx > 0 ? (
              <button type="button" className="dr-link" onClick={() => { setDir(-1); setIdx(idx - 1); }}>
                Back
              </button>
            ) : run.mode === "ctf" ? (
              <button type="button" className="dr-link" disabled={busy} onClick={() => void finish(run, answers, true)}>
                Give up and see the answer
              </button>
            ) : null}
          </span>
          {item.gated && !unlock ? (
            <button type="button" className="rd-cta" disabled={busy || !picked || !picked.trim()} onClick={() => void unlockTask(run, answers)}>
              {busy ? "Checking…" : "Check my answer"} <ArrowRight className="h-4 w-4" />
            </button>
          ) : item.kind === "change" || (item.gated && unlock) ? (
            <button type="button" className="rd-cta" disabled={busy} onClick={() => void checkLab(run, answers)}>
              {busy ? "Checking…" : "Check my lab"} <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              className="rd-cta"
              disabled={busy || !picked || !picked.trim() || (item.kind === "respond" && picked.trim().length < 40)}
              onClick={() => (last ? void finish(run, answers) : (setDir(1), setIdx(idx + 1)))}
            >
              {busy && item.kind === "respond" ? "Marking…" : last ? (single ? "Submit answer" : "Finish") : "Next"} <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
        {(item.kind === "change" || (item.gated && unlock)) && (
          <div className="dr-escape">
            <span className="dr-escape__label">Stuck?</span>
            <button type="button" className="dr-escape__link" disabled={busy} onClick={() => void finish(run, item.gated ? answers : [""], true)}>
              Give up and see the steps
            </button>
            {run.mode === "daily" && item.kind === "change" && (
              <button type="button" className="dr-escape__link" disabled={busy} onClick={() => void start("daily", "respond")}>
                Can&apos;t reach your lab? Do a written case instead
              </button>
            )}
          </div>
        )}
        {error && <p className="dr-error">{error}</p>}
      </div>
    );
  }

  if (result) {
    const { entry, review, items } = result;
    const single = review.length === 1;
    const first = review[0];
    const misses = [...new Set(review.filter((r) => !r.correct).map((r) => SKILLS[r.skill].label))];
    return (
      <div className="rd dr dr--play ax-enter">
        <span className="rd-kicker">{MODE_LABEL[entry.mode] ?? "Case"} · Result</span>

        {single ? (
          <div className={`dr-verdict ${first.correct ? "is-right" : "is-wrong"}`}>
            <span className="dr-verdict__mark">{first.correct ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />}</span>
            <div>
              <strong>{first.correct ? "Solved" : "Missed"}</strong>
              {entry.mode !== "ctf" && <span>{clock(entry.seconds)}</span>}
            </div>
          </div>
        ) : (
          <div className="dr-score">
            <strong>
              {entry.correct}
              <small>/{entry.total}</small>
            </strong>
            <span>
              {clock(entry.seconds)}
              {result.late ? " · over the clock, not recorded" : ""}
            </span>
          </div>
        )}

        {entry.mode === "daily" && <p className="dr-note">{streakLine(result.stats)}</p>}
        {entry.mode === "ctf" && <p className="dr-note">One investigation a week · The next one opens Monday</p>}
        {!result.counted && entry.mode === "daily" && <p className="dr-note">Today&apos;s first result is your score for the day</p>}

        <ol className="dr-review">
          {review.map((r, i) => (
            <li key={i} className={r.correct ? "is-right" : "is-wrong"}>
              <span className="dr-review__mark">{r.correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}</span>
              <div>
                <strong>{r.title}</strong>
                {single && items[i]?.story && <p className="dr-review__story">{items[i].story}</p>}
                {!r.correct && items[i]?.kind !== "change" && (
                  <p className="dr-pick dr-pick--bad">
                    <span>{items[i]?.free ? "You wrote" : "You picked"}</span>
                    {r.picked ?? "Nothing"}
                  </p>
                )}
                <p className={`dr-pick${r.correct ? " dr-pick--good" : " dr-pick--best"}`}>
                  <span>
                  {items[i]?.kind === "respond"
                    ? "A strong answer"
                    : items[i]?.kind === "change"
                      ? "Outcome"
                      : items[i]?.format
                        ? items[i].format
                        : "Best answer"}
                  </span>
                  <b>{/flag/i.test(items[i]?.format ?? "") ? `gtf{${r.answer}}` : r.answer}</b>
                </p>
                {(() => {
                  // explain is written as "Outcome: <answer>. Steps: ..." while
                  // the line above already prints the same label and answer, so
                  // rendering it whole said the outcome twice. Only what is left
                  // after the repeat is new.
                  const detail = (r.explain ?? "").replace(/^\s*Outcome:\s*/i, "").trim();
                  const ans = (r.answer ?? "").trim();
                  const rest = ans && detail.startsWith(ans) ? detail.slice(ans.length).replace(/^[.\s]+/, "") : detail;
                  return rest ? <p>{rest}</p> : null;
                })()}
                {r.steps && r.steps.length > 0 && (
                  <div className="dr-fix">
                    <p className="dr-fix__label">{items[i]?.kind === "change" ? "How to fix it" : "To finish it"}</p>
                    <ol className="dr-fix__steps">
                      {r.steps.map((step, n) => (
                        <li key={n}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}
                {r.exam && r.exam.length > 0 && <p className="dr-review__exam">Exam practice: {r.exam.join(", ")}</p>}
                {r.runbook && r.runbook.length > 0 && (
                  <div className="dr-term dr-term--small">
                    <div className="dr-term__bar">
                      <i />
                      <i />
                      <i />
                      <span>The same thing in PowerShell on the job</span>
                    </div>
                    <pre>{r.runbook.join("\n")}</pre>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>

        <div className="dr-actions dr-actions--result">
          {entry.mode === "daily" && !result.incidentUntil ? (
            <button type="button" className="rd-cta" disabled={busy} onClick={() => void start("timed")}>
              Try timed cases <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" className="rd-cta" onClick={() => setResult(null)}>
              Done <ArrowRight className="h-4 w-4" />
            </button>
          )}
          {misses.length > 0 && (
            <button
              type="button"
              className="dr-link"
              onClick={() =>
                ask(
                  single
                    ? `I just missed today's case "${first.title}" (${misses[0]}). Coach me on the thinking behind it without quizzing me on mission answers.`
                    : `I just missed timed cases on ${misses.join(" and ")}. Coach me on those without giving away mission answers.`
                )
              }
            >
              Ask Coach about it
            </button>
          )}
          {entry.mode === "daily" && !result.incidentUntil && (
            <button type="button" className="dr-link" onClick={() => setResult(null)}>
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  const s = status?.stats;
  const week = lastSeven();
  const today = localDay();
  const nameOf = (e: DrillEntry | null | undefined) => e?.detail?.[0]?.t ?? null;
  const aimed = wantJob ? (status?.jobs.find((j) => j.id === wantJob) ?? null) : null;
  // The queue: the weekly alert and today's case as tickets, the shift as clocking in.
  const doy = dayOfYear();
  const daily: DeskTicket | null =
    status && s
      ? {
          key: "daily",
          tour: "case",
          number: `INC-${20000 + doy}`,
          priority: 3,
          type: aimed ? "Service request" : "Incident",
          title: s.today ? (nameOf(s.today) ?? "Today’s case") : aimed ? aimed.label : pick(DAILY_TITLES, doy * 3),
          summary: s.today
            ? aimed
              ? "Open that task again tomorrow for the next one"
              : streakLine(s)
            : `One case from your own lab${status.focus ? ` on ${status.focus.toLowerCase()}` : ""} · About five minutes`,
          ...lead(status.focus, doy),
          due: s.today ? `Closed in ${clock(s.today.seconds)}` : "Today",
          state: s.today ? { label: scoreLabel(s.today), tone: s.today.correct ? "done" : "missed" } : { label: "New", tone: "new" },
          error: errorMode === "daily" ? error : null,
          action: s.today ? null : (
            <button type="button" className="dk-go" disabled={busy} onClick={() => void start("daily", undefined, wantJob)}>
              {starting === "daily" ? (
                <>
                  Writing… <Loader2 className="h-4 w-4 animate-spin" />
                </>
              ) : (
                <>
                  Pick up <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          ),
        }
      : null;
  const ctfEntry = status?.ctf.entry ?? null;
  const wk = isoWeek();
  const alert = pick(WEEKLY_ALERTS, wk * 5 + new Date().getFullYear());
  const weekly: DeskTicket | null = status
    ? {
        key: "weekly",
        tour: "ctf",
        number: `SEC-${wk}`,
        priority: 2,
        type: "Security alert",
        title: ctfEntry ? (nameOf(ctfEntry) ?? "This week’s investigation") : alert.title,
        summary: ctfEntry
          ? "A new alert opens Monday"
          : status.lab.events
            ? `${alert.summary} · About twenty minutes`
            : ctfQuietLog
              ? "Nothing has happened in your lab to investigate yet · Work one ticket in the Ticket Queue to open this"
              : hostedLab && labState !== "ready" && labState !== "starting"
                ? "Your lab is off · Start it to open this alert"
                : hostedLab
                  ? "Your lab is sending its Security log"
                  : "Waiting for your domain controller to send its Security log",
        requester: alert.requester,
        requesterRole: alert.requesterRole,
        due: ctfEntry ? "Next Monday" : "Sunday",
        state: ctfEntry
          ? ctfEntry.correct
            ? { label: "Solved", tone: "done" }
            : { label: "Missed", tone: "missed" }
          : status.lab.events
            ? { label: "New", tone: "new" }
            : { label: "Blocked", tone: "blocked" },
        error: errorMode === "ctf" ? error : null,
        action: ctfEntry ? null : status.lab.events ? (
          <button type="button" className="dk-go" disabled={busy} onClick={() => void start("ctf")}>
            {starting === "ctf" ? (
              <>
                Writing… <Loader2 className="h-4 w-4 animate-spin" />
              </>
            ) : (
              <>
                Investigate <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        ) : ctfQuietLog ? (
          <Link className="dk-go dk-go--quiet" href="/range/phase-1/home-lab-challenges#challenge-ticket-queue">
            Ticket Queue <ArrowRight className="h-4 w-4" />
          </Link>
        ) : hostedLab && (labState === "ready" || labState === "starting") ? (
          <button type="button" className="dk-go dk-go--quiet" onClick={load}>
            <RefreshCw className="h-4 w-4" /> Check again
          </button>
        ) : hostedLab ? (
          <button type="button" className="dk-go dk-go--quiet" disabled={labBusy} onClick={startLabForCtf}>
            {labBusy ? "Starting…" : "Start lab"} <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <Link className="dk-go dk-go--quiet" href="/range/phase-1/home-lab-setup#build-the-environment">
            Update lab script <ArrowRight className="h-4 w-4" />
          </Link>
        ),
      }
    : null;

  return (
    <div className="rd dr dr--floor">
      {status && s ? (
        <>
          <DeskQueue
            tickets={[weekly, daily].filter((t): t is DeskTicket => Boolean(t))}
            shift={
              hostedLab && status.shiftDone
                ? { href: "/range/shift", label: "See this week's report", note: "Your next shift opens Monday", locked: true }
                : hostedLab
                ? { href: "/range/shift", label: "Clock in", note: "Three live incidents fire into your lab · Work them by priority before the clock runs out", locked: false }
                : { href: "/range/upgrade", label: "See Range Pro", note: "Live shifts run in a hosted lab that comes with Range Pro", locked: true }
            }
            streak={s.streak}
            week={week.map((d) => ({ ...d, done: s.days.includes(d.day), today: d.day === today }))}
            level={status.level.name}
            rank={rank ? { title: rank.title, href: `${READINESS_PATH}#rank` } : null}
            feed={status.lab.feed ?? []}
            feedAgo={status.lab.ago}
            labOn={status.lab.live}
          />
          {error && !errorMode && <p className="dr-error">{error}</p>}
          {/* A hosted lab is verified by Range itself, so there is no code to plant. */}
          {status.lab.synced && !hostedLab && (
            <VerifyLab
              verified={Boolean(status.lab.verified)}
              onVerified={() => setStatus((s) => (s ? { ...s, lab: { ...s.lab, verified: true } } : s))}
            />
          )}

          {labLine(status.lab) && <p className="dr-lab">{labLine(status.lab)}</p>}
        </>
      ) : (
        <div className="dk-skel" aria-label="Loading your desk" aria-busy="true">
          <div className="dk-skel__head">
            <span className="dk-skel__mark sk" />
            <span className="dk-skel__lines">
              <i className="sk" style={{ width: "140px" }} />
              <i className="sk" style={{ width: "90px", height: "20px" }} />
            </span>
          </div>
          <div className="dk-skel__band sk" />
          <div className="dk-skel__kpis">
            <span className="sk" />
            <span className="sk" />
            <span className="sk" />
          </div>
          <div className="dk-skel__rows">
            <span className="sk" />
            <span className="sk" />
          </div>
        </div>
      )}
    </div>
  );
}
