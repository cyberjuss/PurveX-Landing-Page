"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Check, Copy, Eye, EyeOff, Info, LifeBuoy, Loader2, RotateCcw, Server, Shield, Waypoints } from "lucide-react";
import { academyFetch } from "@/lib/academy-client";
import { openHelp } from "@/components/academy/get-help";
import { LabBriefing, labBriefed, markLabBriefed } from "@/components/academy/lab-briefing";
import { PodMap } from "@/components/academy/pod-map";
import "./hosted-lab.css";

// The student's own hosted domain controller: a button in the header and a
// panel on every challenge. Both read one shared status, so starting the lab
// from either updates both.

type State = "none" | "starting" | "ready" | "stopping" | "stopped";
/** locked: hosted labs exist here, but this account is on Explore and has not bought one. */
/** notEnabled: this account is Pro, but cloud labs are not switched on for it yet. */
// resetting: a reset is replanting the lab in place. The instance itself
// stays "running" throughout (see advanceReset in academy-hosted.ts), so
// this is the only signal that one is underway -- state alone would say
// nothing changed. Persisted server-side, so it is accurate on every poll.
type Status = { available: boolean; locked?: boolean; notEnabled?: boolean; state?: State; stopAt?: string | null; startedAt?: string | null; firstBoot?: boolean; instanceType?: string; linux?: boolean; error?: string; resetting?: boolean; hoursUsed?: number; minutesUsed?: number; hoursLimit?: number | null; hoursLeft?: number | null; sessionHours?: number; idleStopMinutes?: number; idleReadyMinutes?: number };
type Snapshot = { status: Status | null; busy: boolean; error: string | null };

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

// ---- shared store ---------------------------------------------------------

let snap: Snapshot = { status: null, busy: false, error: null };
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;
let poll = 0;
let movingSince = 0;

// A hibernated lab is back in about half a minute, so asking every ten
// seconds spent a third of the wait showing a stale answer. Ask quickly while
// that is the likely case, then back off for the cold boot, which takes
// minutes and does not reward impatience.
const POLL_FAST_MS = 2_500;
const POLL_SLOW_MS = 10_000;
const FAST_WINDOW_MS = 60_000;

function schedulePoll() {
  if (poll) window.clearInterval(poll);
  const fast = Date.now() - movingSince < FAST_WINDOW_MS;
  poll = window.setInterval(() => {
    void load();
    // Crossing out of the fast window re-arms the slower one.
    if (fast && Date.now() - movingSince >= FAST_WINDOW_MS) schedulePoll();
  }, fast ? POLL_FAST_MS : POLL_SLOW_MS);
}

// A tab left in the background long enough gets frozen by the browser (Page
// Lifecycle), which halts setInterval outright rather than merely slowing
// it -- so a reset or a start left running in a tab nobody is looking at can
// sit exactly where it was for as long as the tab stays hidden, no matter how
// quickly advanceReset could otherwise have moved it forward. One poll the
// moment the tab is visible again catches it straight back up, and set()
// already restarts the interval on its own once that poll reports anything
// still moving. Guarded so Fast Refresh in dev does not wire this twice.
if (typeof document !== "undefined") {
  const w = window as typeof window & { __purvexLabVisibilityWired?: boolean };
  if (!w.__purvexLabVisibilityWired) {
    w.__purvexLabVisibilityWired = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      // A long-hidden tab's interval can be throttled or frozen without its id
      // ever clearing, so set()'s "already polling" check would otherwise skip
      // re-arming it. Drop the id and let the next load() recreate it fresh.
      if (poll) {
        window.clearInterval(poll);
        poll = 0;
      }
      void load();
    });
  }
}

function set(patch: Partial<Snapshot>) {
  snap = { ...snap, ...patch };
  listeners.forEach((l) => l());
  const moving = snap.status?.state === "starting" || snap.status?.state === "stopping" || Boolean(snap.status?.resetting);
  if (moving && !poll) {
    movingSince = Date.now();
    schedulePoll();
  }
  if (!moving && poll) {
    window.clearInterval(poll);
    poll = 0;
    movingSince = 0;
  }
}

function load(): Promise<void> {
  loading ??= academyFetch("/academy/api/hosted-lab")
    .then((r) => (r.ok ? r.json() : null))
    .then((data: Status | null) => {
      // A status read carries its own failure when AWS cannot be reached. That
      // landed in status.error, which nothing rendered, so a lab that could not
      // be reached was indistinguishable from one that was simply off.
      if (data) set({ status: data, error: data.error ?? null });
    })
    .catch(() => {})
    .finally(() => {
      loading = null;
    });
  return loading;
}

async function act(action: "start" | "stop" | "extend" | "reset") {
  set({ busy: true, error: null });
  try {
    const r = await academyFetch("/academy/api/hosted-lab", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const data = await r.json();
    if (!r.ok) set({ error: data.error ?? "Something went wrong" });
    else {
      set({ status: { available: true, ...data } });
      // A start that answers with a lab still sitting at "none" leaves nothing
      // moving, so nothing polls and the panel goes on showing Offline. One
      // re-read a few seconds later picks up a machine AWS was not ready to
      // describe at the moment the start returned. A stop has the same race
      // the other way: if AWS's own state read still says "running" the
      // instant StopInstances returns, the panel settles back on Online with
      // nothing polling, and sits there until something else happens to
      // trigger a re-check.
      if (action === "start" && snap.status?.state !== "starting" && snap.status?.state !== "ready") window.setTimeout(() => void load(), 5_000);
      if (action === "stop" && snap.status?.state !== "stopping" && snap.status?.state !== "stopped") window.setTimeout(() => void load(), 5_000);
    }
  } catch {
    set({ error: "Could not reach Range · Try again" });
  } finally {
    set({ busy: false });
  }
}

async function open() {
  // Open the tab inside the click, so the browser does not block it, then point it at the lab.
  const tab = window.open("about:blank", "_blank");
  set({ busy: true, error: null });
  try {
    const r = await academyFetch("/academy/api/hosted-lab", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "open" }) });
    const data = await r.json();
    if (!r.ok || !data.url) {
      tab?.close();
      set({ error: data.error ?? "Could not open your lab" });
      void load();
      return;
    }
    if (tab) {
      tab.opener = null;
      tab.location.href = data.url;
    } else {
      window.location.href = data.url;
    }
  } catch {
    tab?.close();
    set({ error: "Could not reach Range · Try again" });
  } finally {
    set({ busy: false });
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER_SNAP: Snapshot = { status: null, busy: false, error: null };

export function useHostedLab() {
  const s = useSyncExternalStore(subscribe, () => snap, () => SERVER_SNAP);
  useEffect(() => {
    if (!snap.status) void load();
  }, []);
  const state: State = s.status?.state ?? "none";
  // The client-side reset lock (see resetLockedUntil) is already folded into
  // status.resetting by set(), the one place outside a component that reads
  // the clock, so this just reads the flag like any other synced field.
  const resetting = Boolean(s.status?.resetting);
  const moving = state === "starting" || state === "stopping" || resetting;
  // Always a promise, so a caller can wait for the start it asked for instead
  // of guessing when it landed.
  const primary = (): Promise<void> => (state === "ready" ? open() : state === "none" || state === "stopped" ? act("start") : Promise.resolve());
  return { ...s, state, resetting, waiting: s.busy || moving, primary, available: Boolean(s.status?.available), locked: Boolean(s.status?.locked), notEnabled: Boolean(s.status?.notEnabled) };
}

/** For code outside React (the answer check): does this student have a hosted lab, and start it. */
export const hasHostedLab = () => Boolean(snap.status?.available);
export const startHostedLabNow = () => act("start");

// A page with its own themed wait for the lab coming up (the SOC case's
// console-styled gate) holds this open while it is showing it, so the
// generic full-screen takeover below does not also render on top of it.
// Ref-counted so two such screens mounting briefly during a route change
// cannot uncover it early.
let setupSuppressCount = 0;
const setupSuppressListeners = new Set<() => void>();
export function useLabSetupSuppressed(): boolean {
  return useSyncExternalStore(
    (l) => {
      setupSuppressListeners.add(l);
      return () => setupSuppressListeners.delete(l);
    },
    () => setupSuppressCount > 0,
    () => false,
  );
}
export function suppressLabSetupScreen(on: boolean) {
  setupSuppressCount += on ? 1 : -1;
  setupSuppressListeners.forEach((l) => l());
}

// ---- one anchored menu, opened from the header, the question strip, or a mission's lab light ----

export function useLabMenu<T extends HTMLElement>() {
  const anchor = useRef<T>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 16 });

  useEffect(() => {
    if (!isOpen) return;
    const place = () => {
      const r = anchor.current?.getBoundingClientRect();
      if (r) setPos({ top: r.bottom + 8, right: Math.max(16, window.innerWidth - r.right) });
    };
    place();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      // A modal the menu opened (the lab briefing) portals to the body, so it
      // is outside both refs. Without this, its own mousedown closed the menu
      // and tore the briefing down with it before any button inside it could
      // fire, so the first start just made the box vanish.
      if (t instanceof Element && t.closest('[aria-modal="true"]')) return;
      if (!anchor.current?.contains(t) && !menu.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      anchor.current?.focus();
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const popover = isOpen
    ? createPortal(
        <div ref={menu} className="hl-pop" style={{ top: pos.top, right: pos.right }} role="dialog" aria-label="Your lab">
          <HostedLabMenu />
        </div>,
        document.body
      )
    : null;
  return { anchor, isOpen, toggle: () => setOpen((v) => !v), popover };
}

const CHIP: Record<State, string> = { none: "Offline", starting: "Starting", ready: "Online", stopping: "Stopping", stopped: "Offline" };

/** Green online, amber while it changes, red offline: the lab light's colors. */
const labTone = (state: State) => (state === "ready" ? "on" : state === "starting" || state === "stopping" ? "wait" : "off");

// ---- header chip ----------------------------------------------------------

/* The top bar's own look. A host with its own surface, like the SOC console,
   passes its own class instead so the chip sits in that row rather than
   carrying the portal header's white pill into a dark console. */
const CHIP_CLASS =
  "flex h-9 items-center gap-2 rounded-md border border-[var(--pvrx-border-light)] bg-white px-3 text-sm font-semibold text-slate-600 transition hover:border-[rgba(106,92,255,0.35)] hover:text-[#5546e0]";

/** A small status chip in the top bar, on every page. Opens the lab menu. */
export function HostedLabButton({ className = CHIP_CLASS }: { className?: string } = {}) {
  const { available, state, busy, error } = useHostedLab();
  const { anchor, isOpen, toggle, popover } = useLabMenu<HTMLButtonElement>();
  if (!available) return null;
  // A start takes a few seconds to be accepted, and the menu it was pressed in
  // is often closed by then. Without busy the chip went on reading "Offline"
  // under a red light while the lab was already starting, so a start that
  // worked looked like a button that did nothing.
  const starting = busy && (state === "none" || state === "stopped");
  const tone = starting ? "wait" : labTone(state);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title={error ?? "Your lab"}
        data-tour="lab"
        className={className}
      >
        <span className={`flex hl-lab--${tone}`}>
          <LabMonitorIcon size={20} />
        </span>
        <span className="hidden sm:inline">{starting ? "Starting" : CHIP[state]}</span>
        {/* A start can fail after the menu is closed. The dot is the only thing
            left on screen that can say so. */}
        {error && !starting && (
          <>
            <span className="hl-chip__bad" aria-hidden="true" />
            <span className="sr-only">Your lab reported a problem</span>
          </>
        )}
      </button>
      {popover}
    </>
  );
}

/** The computer icon the lab light and the top-bar chip use. */
export const LabMonitorIcon = ({ size = 30 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <rect x="3" y="4" width="18" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
    <path d="M8 20h8M12 16v4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

// ---- setup tabs -----------------------------------------------------------

/** On the Home Lab setup tabs: hosted students skip building their own server. */
export function HostedLabSetupNote() {
  const { available, locked, notEnabled, state, busy, primary } = useHostedLab();
  // The one place the cloud lab is worth selling: this student is reading
  // the instructions for building a domain controller by hand, which is
  // exactly the work Pro does for them.
  if (locked) {
    return (
      <aside className="hl-note" aria-label="Range Pro builds this lab for you">
        <span className="hl-note__mark" aria-hidden="true">
          <Server className="h-5 w-5" />
        </span>
        <div className="hl-note__text">
          <p className="hl-note__title">Pro builds this lab for you</p>
          <p className="hl-note__body">Pro gives you a ready Windows domain in a browser tab · Or build it yourself for free here</p>
        </div>
        <a href="/range/upgrade" className="hl-note__go">
          Get Pro
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </aside>
    );
  }
  // Paid for, not handed over yet. Without this the tab reads as though they
  // have no cloud lab at all, which is the wrong thing to tell someone whose
  // class seat includes one.
  if (notEnabled) {
    return (
      <aside className="hl-note" aria-label="Your cloud lab is not switched on yet">
        <span className="hl-note__mark" aria-hidden="true">
          <Server className="h-5 w-5" />
        </span>
        <div className="hl-note__text">
          <p className="hl-note__title">Your cloud lab is not on yet</p>
          <p className="hl-note__body">Email support and we will turn it on · Until then you can build it on your own machine</p>
        </div>
        <a href="mailto:support@purvex.io?subject=Switch%20on%20my%20cloud%20lab" className="hl-note__go">
          Email support
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </aside>
    );
  }
  if (!available) return null;
  return (
    <aside className="hl-note" aria-label="Your lab is hosted">
      <span className="hl-note__mark" aria-hidden="true">
        <Server className="h-5 w-5" />
      </span>
      <div className="hl-note__text">
        <p className="hl-note__title">Your lab is hosted · Skip this setup</p>
        <p className="hl-note__body">Range already built PurveX Financial for you · Read on to see what the setup does</p>
      </div>
      <button type="button" className="hl-note__go" onClick={primary} disabled={busy || state === "starting" || state === "stopping"}>
        {state === "ready" ? "Open" : state === "starting" ? "Starting" : state === "stopping" ? "Stopping" : state === "stopped" ? "Resume" : "Start"}
        {state === "ready" && <ArrowUpRight className="h-4 w-4" />}
      </button>
    </aside>
  );
}

// ---- challenge panel ------------------------------------------------------

// What a start goes through, with rough seconds from the click to the end of each step.
const FIRST_BOOT = [
  { label: "Starting the server", until: 45 },
  { label: "Booting Windows", until: 110 },
  { label: "Starting Active Directory", until: 160 },
  // First boot builds the firm now rather than trusting whatever the image was
  // baked with, so the lab reports ready a couple of minutes later than it used
  // to. The old estimate left the bar sitting on "Almost there" for the whole
  // build.
  { label: "Building PurveX Financial", until: 265 },
  { label: "Linking to Range", until: 300 },
];
// A resumed pod answers SSM in well under a minute once the agent user can
// actually see it -- the "several minutes" estimate this used to carry came
// from a missing ssm:DescribeInstanceInformation permission that made every
// readiness check fail and look stuck, not from the pod itself being slow.
const RESUME = [
  { label: "Waking the server", until: 15 },
  { label: "Resuming Windows", until: 35 },
  { label: "Reconnecting to Range", until: 60 },
  { label: "Syncing your lab", until: 90 },
];

const SPECS: Record<string, string> = { "t3.small": "2 vCPU · 2 GB", "t3.medium": "2 vCPU · 4 GB", "t3.large": "2 vCPU · 8 GB", "t3.xlarge": "4 vCPU · 16 GB" };
// The Ubuntu server's size is fixed by var.linux_instance_type in Terraform.
const LINUX_SPEC = SPECS["t3.medium"];


const PRIMARY: Record<State, string> = { none: "Start", starting: "Starting", ready: "Open", stopping: "Stopping", stopped: "Resume" };

/**
 * What the meter is a meter of.
 *
 * The bar read "20/20" and nothing said over what: a student could only learn
 * the hours were a calendar month, and that a session has to fit whole, by
 * pressing Start and being refused. The cap resets at the start of the UTC
 * month, so the date is built in UTC and shown in their own wording.
 */
/** Hours and minutes, for a meter a twenty-minute session should move. */
const hm = (minutes: number) => `${Math.floor(minutes / 60)}h ${String(Math.max(0, Math.round(minutes % 60))).padStart(2, "0")}m`;

/**
 * What this week has actually cost them so far.
 *
 * A session is charged whole when it starts and the unused tail is handed back
 * when it stops, so the stored number reads three hours from the moment a lab
 * comes up. Taking the live session's remaining time off again shows the
 * student what they would be billed if they stopped now, which is the number
 * they can plan with.
 */
function spentMinutes(status: Status, state: State, now: number): number {
  const used = status.minutesUsed ?? Math.round((status.hoursUsed ?? 0) * 60);
  if (state !== "ready" || !status.stopAt) return used;
  const session = (status.sessionHours ?? 3) * 60;
  const left = Math.max(0, Math.min(session, (Date.parse(status.stopAt) - now) / 60_000));
  return Math.max(0, used - left);
}

/** Re-renders twice a minute so the hours clock moves while the lab runs. */
function useMinuteTick(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, [on]);
  return now;
}

/** Seconds since this start, ticking once a second while the lab starts. */
function useElapsed(startedAt: string | null | undefined, on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  const [seenAt] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [on]);
  const from = startedAt ? Math.min(Date.parse(startedAt), seenAt) : seenAt;
  return Math.max(0, (now - from) / 1000);
}

function StartTracker({ status }: { status: Status }) {
  const first = status.firstBoot;
  const steps = first ? FIRST_BOOT : RESUME;
  const elapsed = useElapsed(status.startedAt, true);
  const total = steps[steps.length - 1].until;
  const next = steps.findIndex((s) => s.until > elapsed);
  const current = next === -1 ? steps.length - 1 : next;
  // Never shows done before the lab says so.
  const pct = Math.min(94, (elapsed / total) * 100);
  const left = Math.max(0, Math.ceil((total - elapsed) / 60));
  return (
    <div className="hl__track" aria-live="polite">
      <p className="hl__eta">
        <span>{steps[current].label}</span>
        {/* Past the estimate, say so. A first build is usually about five
            minutes, but Active Directory can take its time coming up and the
            whole thing can run to twenty. "Almost there" for a quarter of an
            hour reads as broken, and the student has no way to tell whether
            it is. */}
        <em>{elapsed <= total ? `About ${left} min left` : first ? "Taking longer than usual · A first build can take 20 minutes" : "Taking longer than usual · Still waking up"}</em>
      </p>
      {/* A 4px rule with a 5% fill read as a stray dash, so the empty part of
          the track is drawn and the fill never shrinks below a visible stub.
          Same bar the full-screen lab takeover uses (lab-loading.tsx):
          a gradient fill with a travelling sheen, not a step list -- this is
          the compact version of the same "one bar, two end-labels" design. */}
      <div className="hl__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Lab start progress">
        <span style={{ width: `max(6px, ${pct}%)` }} />
      </div>
    </div>
  );
}

// Stopping hibernates the domain controller: its memory is written to disk so
// the next Resume takes about half a minute instead of five. That write runs
// in AWS whether or not anyone watches, and on a real pod it can run past
// what "a few minutes" suggests -- confirmed against a live instance still
// hibernating 7 minutes in, nothing hung, nothing erroring. A bare spinner
// over that long reads as broken, so this counts the wait up instead of
// hiding it, and says plainly that the length is normal.
function StopTracker() {
  const [seenAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const elapsed = Math.max(0, Math.floor((now - seenAt) / 1000));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  return (
    <div className="hl__track" aria-live="polite">
      <p className="hl__eta">
        <span className="hl__eta-label">
          <i className="hl__eta-spin" aria-hidden />
          Saving your lab
        </span>
        <em>
          {mm}:{ss}
        </em>
      </p>
    </div>
  );
}

// An in-place reset never stops the instance -- state stays "ready" the
// whole time it is replanting the directory -- so without this, the panel
// looked completely idle for however long the reset took. Takes precedence
// over the state-based trackers below: resetting can be true alongside any
// of "ready", "stopped" (resumed first) or "starting" (replaced instead).
function ResetTracker() {
  return (
    <div className="hl__track" aria-live="polite">
      <p className="hl__eta">
        <span className="hl__eta-label">
          <i className="hl__eta-spin" aria-hidden />
          Resetting your lab
        </span>
      </p>
    </div>
  );
}

/** The lab menu the lab icon opens on each mission: status, open, stop, start. */
/**
 * The Ubuntu box's local sign-in.
 *
 * Guacamole signs them in, so the desktop never asks. `sudo` does, and the
 * domain-join lab needs it, so this is the only place the password exists for
 * them to read. Fetched on request rather than with the status, so it is not
 * sitting in the page for a whole session, and hidden again when the panel
 * closes.
 */
/** How long a revealed password stays on screen before it hides itself. */
const SECRET_VISIBLE_MS = 90_000;

function LinuxSignIn() {
  const [creds, setCreds] = useState<{ username: string; password: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Students demonstrate these labs on a shared screen, and a class watches a
  // recording of one later. A password that stays up until the panel closes is
  // a password that ends up in someone's video. It goes away on its own, and
  // Show brings it straight back.
  useEffect(() => {
    if (!creds) return;
    const t = window.setTimeout(() => setCreds(null), SECRET_VISIBLE_MS);
    return () => window.clearTimeout(t);
  }, [creds]);

  function hide() {
    setCreds(null);
    setCopied(false);
    setErr(null);
  }

  async function reveal() {
    setLoading(true);
    setErr(null);
    try {
      const r = await academyFetch("/academy/api/hosted-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "credentials" }),
      });
      const data = await r.json();
      if (!r.ok) setErr(data.error ?? "Could not read the sign-in");
      else setCreds(data as { username: string; password: string });
    } catch {
      setErr("Could not reach Range · Try again");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!creds) return;
    try {
      await navigator.clipboard.writeText(creds.password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setErr("Your browser blocked the copy · Copy the password by hand");
    }
  }

  // One quiet row until it is asked for. This used to be a bordered card with
  // a heading, an explanation and two labelled rows, which made the busiest
  // thing on the panel the one thing a student needs least often.
  return (
    <div className="hl__creds">
      <p className="hl__creds__row">
        <span>Sudo password</span>
        {creds ? (
          <>
            <button type="button" className="hl__creds__btn" onClick={copy}>
              {copied ? <Check className="h-3 w-3" aria-hidden /> : <Copy className="h-3 w-3" aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" className="hl__creds__btn" onClick={hide}>
              <EyeOff className="h-3 w-3" aria-hidden />
              Hide
            </button>
          </>
        ) : (
          <button type="button" className="hl__creds__btn" onClick={reveal} disabled={loading}>
            {loading ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <Eye className="h-3 w-3" aria-hidden />}
            Show
          </button>
        )}
      </p>
      {creds && <code className="hl__creds__secret">{creds.password}</code>}
      {err && <p className="hl__creds__err" role="alert">{err}</p>}
    </div>
  );
}

export function HostedLabMenu() {
  const { status, state, waiting, busy, error, primary, resetting } = useHostedLab();
  // "start" stands in front of the first start; "read" is the same briefing
  // reopened from the footer link once they have been through it.
  const [brief, setBrief] = useState<null | "start" | "read">(null);
  const [showMap, setShowMap] = useState(false);
  const now = useMinuteTick(state === "ready");
  if (!status?.available) return null;
  // Nobody should meet a live Windows domain cold. The first start goes
  // through the briefing; every later one does not.
  const onPrimary = () => {
    if (state === "none" && !labBriefed()) setBrief("start");
    else primary();
  };
  // The briefing stays up until the start is accepted, so its own button is
  // what says "Starting". Closing first left the student watching the box
  // disappear with nothing in its place, which reads as a dead button.
  const startFromBrief = async () => {
    markLabBriefed();
    await primary();
    setBrief(null);
  };
  const spec = SPECS[status.instanceType ?? ""] ?? status.instanceType;
  // No lab yet means the next one is a pod, so describe what they will get.
  // An existing lab describes what it actually has, which for one built before
  // pods is a single machine.
  const bothMachines = state === "none" ? true : Boolean(status.linux);
  const legacySingle = state !== "none" && !status.linux;
  const note =
    state === "ready"
      ? status.stopAt ? `Stops at ${clock(status.stopAt)}` : "Running"
      : state === "starting" || state === "stopped" || state === "stopping"
        ? null
        : state === "none"
          ? "Your own Windows domain controller and Ubuntu desktop · Ready in a few minutes"
          : null;

  return (
    <section className={`hl hl--menu hl--${state}`} aria-label="Your lab">
      <header className="hl__top">
        <div className="hl__id">
          <p className="hl__title">PurveX Financial</p>
          <p className="hl__domain">purvexfinancial.local</p>
        </div>
      </header>

      {/* The lab is two machines, so they are the subject rather than a row in
          a spec table. One tile each, side by side, the way they actually sit. */}
      <ul className="hl__rigs">
        <li>
          <em>DC</em>
          <strong>Windows Server 2022</strong>
          <small>{spec ?? ""}</small>
        </li>
        {bothMachines && (
          <li>
            <em>Desktop</em>
            <strong>Ubuntu 24.04</strong>
            <small>{LINUX_SPEC}</small>
          </li>
        )}
      </ul>

      {state === "ready" && Boolean(status.linux) && <LinuxSignIn />}

      {/* A lab built before pods existed is one machine, and nothing else on
          this panel would ever tell them why their Ubuntu server is missing. */}
      {legacySingle && (
        <p className="hl__legacy">
          This lab predates the Ubuntu server · Reset it to get both machines
        </p>
      )}

      {resetting ? (
        <ResetTracker />
      ) : state === "starting" ? (
        <StartTracker status={status} />
      ) : state === "stopping" ? (
        <StopTracker />
      ) : null}

      <div className="hl__foot">
        {note && <p className="hl__note">{note}</p>}
        <div className="hl__actions">
          {state !== "starting" && state !== "stopping" && (
            <button type="button" className="hl__go" onClick={onPrimary} disabled={waiting}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {PRIMARY[state]}
              {state === "ready" && !busy && <ArrowUpRight className="h-4 w-4" />}
            </button>
          )}
          {state === "ready" && (
            <button type="button" className="hl__ghost" onClick={() => void act("stop")} disabled={waiting}>
              Stop
            </button>
          )}
        </div>
      </div>
      {error && (
        <p className="hl__error" role="alert">
          {error}
        </p>
      )}
      {typeof status.hoursLimit === "number" && status.hoursLimit > 0 && (
        <p className="hl__hours">
          <span>Hours</span>
          <span
            className="hl__meter"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={status.hoursLimit}
            aria-valuenow={Math.round((spentMinutes(status, state, now) / 60) * 10) / 10}
            aria-label={`${hm(spentMinutes(status, state, now))} of ${status.hoursLimit} lab hours used this week`}
          >
            <i style={{ width: `${Math.min(100, (spentMinutes(status, state, now) / 60 / status.hoursLimit) * 100)}%` }} />
          </span>
          <em>
            {hm(spentMinutes(status, state, now))}<i>/{status.hoursLimit}h</i>
          </em>
        </p>
      )}

      <div className="hl__links">
        {state !== "none" && (
          <button
            type="button"
            className="hl__link hl__link--warn"
            // Not disabled while starting: the button stays reachable for
            // someone who thinks a boot has hung. The server itself now
            // no-ops a reset asked for mid first-boot -- it is already
            // getting a clean rebuild from that very boot, and queuing an
            // in-place reset on top would run its wipe step concurrently
            // with the script still building the objects it deletes.
            disabled={busy || resetting}
            onClick={() => {
              const ask =
                state === "starting"
                  ? "Your lab is still building · If it seems stuck use Help instead · Try anyway?"
                  : "Reset your lab? Lab changes are wiped but your Range progress stays";
              if (window.confirm(ask)) void act("reset");
            }}
          >
            <RotateCcw className="h-3 w-3" aria-hidden /> Reset
          </button>
        )}
        <button type="button" className="hl__link" onClick={() => setBrief("read")}>
          <Info className="h-3 w-3" aria-hidden /> Functionality
        </button>
        {state === "ready" && (
          <button type="button" className="hl__link" onClick={() => setShowMap(true)}>
            <Waypoints className="h-3 w-3" aria-hidden /> Integration
          </button>
        )}
        {/* Microsoft Defender, where the lab's logs are hunted in Sentinel (Phase 2). */}
        <a className="hl__link" href="https://security.microsoft.com" target="_blank" rel="noreferrer" title="Open Microsoft Defender in a new tab">
          <Shield className="h-3 w-3" aria-hidden /> Defender <ArrowUpRight className="h-3 w-3" aria-hidden />
        </a>
        <button type="button" className="hl__link hl__link--end" onClick={() => openHelp("lab")}>
          <LifeBuoy className="h-3 w-3" aria-hidden /> Help
        </button>
      </div>
      {brief && (
        <LabBriefing
          sessionHours={status.sessionHours ?? 3}
          idleStopMinutes={status.idleStopMinutes ?? 20}
          idleReadyMinutes={status.idleReadyMinutes ?? 50}
          weeklyHours={typeof status.hoursLimit === "number" && status.hoursLimit > 0 ? status.hoursLimit : null}
          onStart={brief === "start" ? startFromBrief : undefined}
          starting={busy}
          onClose={() => {
            // Read once, even if they back out of starting: they have seen it,
            // and a dialog that keeps reappearing in front of Start is a wall.
            if (brief === "start") markLabBriefed();
            setBrief(null);
          }}
        />
      )}
      {showMap && <PodMap onClose={() => setShowMap(false)} />}
    </section>
  );
}
