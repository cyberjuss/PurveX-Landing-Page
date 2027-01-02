"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { useMounted } from "@/lib/use-mounted";
import { useAcademyTheme } from "@/lib/use-academy-theme";
import { supabase } from "@/lib/supabase";
import "./soc-mission.css";
import { LabLoading, LabShell } from "./lab-loading";
import { startHostedLabNow, suppressLabSetupScreen, useHostedLab } from "./hosted-lab-button";
import { SocMission } from "./soc-mission";
import { CASE_WEEK1, buildLiveVariant, type CaseVariant, type SocCaseDef } from "./soc-cases";
import { CASE_WEEK0, CASE_WEEK2, CASE_WEEK3, CASE_WEEK4, CASE_WEEK5, CASE_WEEK7 } from "./soc-cases-weeks";
import type { CaseRunRecord } from "@/lib/soc-case-record";

// A week's case on the student's real lab: get the lab up, open the console,
// and hand it the run. The student presses Run on DC01 in step 2 and that is
// what executes Case-Week<n>.ps1 on their own domain controller; the record it
// writes becomes this week's live variant and the answer key for the hunt.
// Running it here, at case open, meant the attack was already over before the
// student saw the button, so the button only re-enacted it. Only weeks with a
// live case script are here; the rest take the preview path.
// To add a week: import its def from "./soc-cases-weeks" and add it to both maps
// here, LIVE_WEEKS in the case route, and LIVE_CASE_WEEK_SLUGS in
// soc-case-record.ts. Weeks 0, 2, 3, 4, 5 and 7 join week 1 as live: their plant
// scripts are hashed into the trust manifest and pass the offline contract check.
// Week 6 has no plant script, so it stays on the preview path. Week 3 drives a
// real headless Edge download and Week 7 a benign LSASS handle + replication read,
// so those two first pod runs are the ones to watch.
const LIVE_WEEK: Record<string, number> = { "week-0": 0, "week-1": 1, "week-2": 2, "week-3": 3, "week-4": 4, "week-5": 5, "week-7": 7 };
const WEEK_DEF: Record<number, SocCaseDef> = { 0: CASE_WEEK0, 1: CASE_WEEK1, 2: CASE_WEEK2, 3: CASE_WEEK3, 4: CASE_WEEK4, 5: CASE_WEEK5, 7: CASE_WEEK7 };

// How long to wait for a lab we started to come online before giving up. A
// hibernated pod resumes in about a minute, but a cold first build can run to
// twenty, so this is generous, and the error still offers Try again.
const MAX_LAB_WAIT_MS = 20 * 60_000;
// The run needs the SSM agent online, which lags "running" by a few seconds
// after a resume. Retry a handful of times before calling it a failure.
const PLANT_RETRIES = 6;
const PLANT_RETRY_MS = 6_000;
// Two floors on the wait. The first is how long the loading screen stays up at
// all, so a fast open does not flash the radar in and straight back out. The
// second runs from the moment the lab first reports online: "running" is the
// pod answering, and the domain behind it needs a breath after that, so the
// console opens a little after the lab says it is up rather than the instant
// it does.
const MIN_WAIT_MS = 2_500;
const LAB_SETTLE_MS = 3_000;

type Phase = "checking" | "starting" | "ready" | "error";

async function post(body: Record<string, unknown>): Promise<Response> {
  const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  return fetch("/api/academy/case", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}

// The gate wears the SOC console's own shell (.sm-app) and theme, so the wait
// and any error look like the console they open into rather than a foreign
// panel. The wait screen itself is the portal-wide LabLoading; only the error
// state's own bits live here. Colours come from the console's --rd-* tokens.
// A soft glowing disc behind the icon, in the console's accent or warn colour.
// Small. At 76px with a 32px triangle this was the loudest thing on a screen
// whose job is to say one sentence and offer two buttons, and it read as a
// bigger failure than running low on lab hours is.
const glowWrap: CSSProperties = { position: "relative", display: "grid", placeItems: "center", width: 48, height: 48 };
const glowDisc = (token: string): CSSProperties => ({ position: "absolute", width: 48, height: 48, borderRadius: "50%", background: `radial-gradient(circle, color-mix(in srgb, ${token} 45%, transparent), transparent 70%)`, filter: "blur(4px)", animation: "pvx-pulse 2.6s ease-in-out infinite" });
// Square, hairline-outlined buttons and the portal's purple gradient primary,
// matching the console's button language.
const btn: CSSProperties = { display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 16px", borderRadius: 2, border: "1px solid var(--rd-line)", background: "transparent", color: "var(--rd-ink)", fontSize: 14, fontWeight: 600, cursor: "pointer" };
const btnPrim: CSSProperties = { ...btn, border: "1px solid transparent", background: "var(--grad)", color: "#fff", boxShadow: "var(--glow)" };

export function SocCaseLive({ week, weekHref }: { week: string; weekHref: string }) {
  const router = useRouter();
  const mounted = useMounted();
  const theme = useAcademyTheme();
  const lab = useHostedLab();
  const weekNum = LIVE_WEEK[week];
  const caseDef = WEEK_DEF[weekNum];

  const [phase, setPhase] = useState<Phase>("checking");
  // A run from an earlier sitting, if there is one. The console opens with step
  // 2 already complete in that case, because the activity really did run.
  const [record, setRecord] = useState<CaseRunRecord | null>(null);
  const [err, setErr] = useState("");
  const [sample, setSample] = useState(false);
  const started = useRef(false);
  // Set once the status check is back, which is when the lab orchestration
  // below starts. State, not a ref: the effect that acts on it only re-runs
  // when the lab's status moves, and a ref set after that status has already
  // arrived changes nothing, so the student sits on "Opening your case" for
  // ever. That is a race, and which side wins depends on the account: the lab
  // status answers at once when there is no lab to look up, which is exactly
  // the account that then hangs.
  const [checked, setChecked] = useState(false);
  const running = useRef(false);
  const triedStart = useRef(false);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedAt = useRef(Date.now());
  const labReadyAt = useRef(0);

  useEffect(() => () => { if (revealTimer.current) clearTimeout(revealTimer.current); }, []);

  // A run record is this student's own copy of the attack: the account, the
  // host, the reads in the order they happened. It is both what step 2 prints
  // and what the ten flags are graded against.
  const toVariant = useCallback(
    (rec: CaseRunRecord): CaseVariant => {
      const template = caseDef.variants.find((v) => v.code === rec.variant) ?? caseDef.variants[0];
      return buildLiveVariant(rec, template);
    },
    [caseDef],
  );

  // Remember when the lab first reported online, so the settle is measured
  // from that moment and not from whenever this effect happens to re-run.
  useEffect(() => {
    if (lab.state === "ready") { if (!labReadyAt.current) labReadyAt.current = Date.now(); }
    else labReadyAt.current = 0;
  }, [lab.state]);

  // What step 2's Run button does. The console calls this, waits on it, and
  // prints what comes back, so the thirty to forty seconds it takes are the
  // script genuinely running on the student's domain controller. Retries while
  // the SSM agent warms up. Returns the student's variant, or a sentence for
  // the console to show in place of the terminal.
  const replay = useCallback(async (): Promise<CaseVariant | string> => {
    if (running.current) return "That run is already going. Give it a moment.";
    running.current = true;
    try {
      let lastErr = "Could not run the session on your lab right now.";
      for (let i = 0; i < PLANT_RETRIES; i++) {
        const p = await post({ week: weekNum, action: "plant" });
        const data = (await p.json().catch(() => ({}))) as { record?: CaseRunRecord; error?: string; retryable?: boolean };
        if (p.ok && data.record) {
          setRecord(data.record);
          return toVariant(data.record);
        }
        if (p.status === 401) return "Your session has expired. Sign in again, then run it.";
        if (data.error) lastErr = data.error;
        // Only a transient reason (lab/SSM warming, a slow run) is worth another
        // identical attempt; the rest will not fix themselves, so stop and say why.
        if (p.status !== 409 || data.retryable === false) return lastErr;
        await new Promise((r) => setTimeout(r, PLANT_RETRY_MS));
      }
      return lastErr;
    } catch {
      return "Could not reach Range. Check your connection and try again.";
    } finally {
      running.current = false;
    }
  }, [weekNum, toVariant]);

  // Clean up a run: undo what the plant left on the pod and forget the stored
  // record, so the console goes back to "not run yet" and the student can run it
  // fresh. Returns null on success, or a sentence the console shows.
  const reset = useCallback(async (): Promise<string | null> => {
    try {
      const p = await post({ week: weekNum, action: "undo" });
      const data = (await p.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (p.ok) {
        setRecord(null);
        return null;
      }
      if (p.status === 401) return "Your session has expired. Sign in again, then try.";
      return data.error ?? "Could not clean up the run right now.";
    } catch {
      return "Could not reach Range. Check your connection and try again.";
    }
  }, [weekNum]);

  // Pick up a run from an earlier sitting if there is one, then hand over to the
  // lab effect, which opens the console once the machines are up. Nothing runs
  // on the lab here: that is the student's to press in step 2.
  const begin = useCallback(async () => {
    setErr("");
    setPhase("checking");
    setRecord(null);
    setChecked(false);
    openedAt.current = Date.now();
    running.current = false;
    triedStart.current = false;
    try {
      const s = await post({ week: weekNum, action: "status" });
      if (s.status === 401) {
        setErr("Sign in to open this case.");
        setPhase("error");
        return;
      }
      if (s.ok) {
        const data = (await s.json().catch(() => ({}))) as { run?: { record?: CaseRunRecord } };
        if (data.run?.record) setRecord(data.run.record);
      }
      // Stay on the neutral "checking" screen until the lab effect knows the
      // real state: it shows "starting" only if the lab is actually off, so we
      // never claim to boot a lab that is already running.
      setChecked(true);
      setPhase("checking");
    } catch {
      setErr("Could not reach Range. Check your connection and try again.");
      setPhase("error");
    }
  }, [weekNum]);


  // Claim the one run inside the callback, not in the effect body. Claiming it
  // up front and then having the cleanup cancel the timer means a mount that is
  // immediately torn down and re-run (which is every mount in development) has
  // already spent the only attempt, and begin() never fires at all.
  useEffect(() => {
    if (!weekNum) return;
    const t = setTimeout(() => {
      if (started.current) return;
      started.current = true;
      void begin();
    }, 0);
    return () => clearTimeout(t);
  }, [weekNum, begin]);

  // This screen has its own console-styled wait for the lab coming up, so the
  // generic full-screen takeover (lab-setup-screen.tsx) stays off the whole
  // time a case is open here rather than layering on top of it.
  useEffect(() => {
    suppressLabSetupScreen(true);
    return () => suppressLabSetupScreen(false);
  }, []);

  // The only path to the console, and the only thing the wait screen waits for.
  // The case cannot open onto a stopped lab: step 2 runs the attack on the
  // student's domain controller, and every step after it reads that machine's
  // telemetry, so a console over a machine that is not there is six steps of
  // failure. Re-runs whenever the lab's state moves (the shared store polls
  // while it is starting). Deferred so the setState calls land outside the
  // effect's synchronous body.
  useEffect(() => {
    if (!checked || phase === "ready" || phase === "error") return;
    const t = setTimeout(() => {
      // Wait for the lab status to load before deciding anything, so we never
      // flash "Starting your lab" (or fire a start) for a lab already running.
      if (!lab.status) return;
      // Loaded, and this account has no hosted lab. Nothing has gone wrong:
      // Phase 2 is open to every student, and the lab is what makes this one
      // week run on their own machines rather than what lets them in. Open the
      // case on sample data, the way every other week opens.
      if (!lab.available) {
        setSample(true);
        return;
      }
      if (lab.state !== "ready") {
        // Not ready: we are genuinely waiting on the lab now, so show the start
        // screen (and arm the ETA/cap). Kick off a start only if it is off; if
        // it is already coming up, just wait for the store to poll it to ready.
        setPhase("starting");
        if ((lab.state === "none" || lab.state === "stopped") && !triedStart.current) {
          triedStart.current = true;
          void startHostedLabNow();
        }
        return;
      }
      const openAt = Math.max(openedAt.current + MIN_WAIT_MS, labReadyAt.current + LAB_SETTLE_MS);
      if (revealTimer.current) clearTimeout(revealTimer.current);
      revealTimer.current = setTimeout(() => setPhase("ready"), Math.max(0, openAt - Date.now()));
    }, 0);
    return () => clearTimeout(t);
  }, [checked, phase, lab.state, lab.status, lab.available]);

  // Cap the wait for a lab that never comes online, so the student is not left
  // on the spinner forever. Re-armed each time we enter "starting"; cleared when
  // the lab becomes ready and we move to "planting".
  useEffect(() => {
    if (phase !== "starting") return;
    const t = setTimeout(() => {
      setChecked(false);
      setErr("Your lab is taking longer than usual to come online.");
      setPhase("error");
    }, MAX_LAB_WAIT_MS);
    return () => clearTimeout(t);
  }, [phase]);

  // If starting the lab fails, the shared store puts the real reason in
  // lab.error. Surface it straight away rather than spinning until the cap:
  // a start that errored is not going to become ready on its own.
  useEffect(() => {
    if (phase !== "starting" || !lab.error) return;
    const t = setTimeout(() => {
      setChecked(false);
      setErr(lab.error || "Could not start your lab. Try again in a moment.");
      setPhase("error");
    }, 0);
    return () => clearTimeout(t);
  }, [phase, lab.error]);

  const grade = useCallback(
    (answers: Record<string, string>) => {
      void post({ week: weekNum, action: "grade", answers });
    },
    [weekNum],
  );

  // The write-up assistant: drafts the incident report from the student's own
  // findings. Its own endpoint (not the case route), grounded server-side in
  // this student's stored run for the week, so the facts are their lab's.
  const draftReport = useCallback(
    async (findings: Record<string, string>): Promise<{ draft?: string; error?: string }> => {
      try {
        const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
        const res = await fetch("/academy/api/report", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ week: weekNum, findings }),
        });
        const data = (await res.json().catch(() => ({}))) as { draft?: string; error?: string };
        if (res.ok && data.draft) return { draft: data.draft };
        if (res.status === 401) return { error: "Your session has expired. Sign in again, then try." };
        return { error: data.error || "Could not draft the report right now." };
      } catch {
        return { error: "Could not reach Range. Check your connection and try again." };
      }
    },
    [weekNum],
  );

  // Build-a-detection: run the student's KQL read-only against their own
  // workspace, then deploy it as a real Sentinel scheduled rule. Both on the
  // detection endpoint, which derives the workspace from the session user.
  const runDetection = useCallback(
    async (kql: string): Promise<{ ok: boolean; count?: number; detail?: string }> => {
      try {
        const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
        const res = await fetch("/academy/api/detection", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ action: "run", kql }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; count?: number; detail?: string; error?: string };
        if (res.ok && data.ok) return { ok: true, count: data.count ?? 0 };
        if (res.status === 401) return { ok: false, detail: "Your session has expired. Sign in again, then try." };
        return { ok: false, detail: data.detail || data.error || "Could not run the query right now." };
      } catch {
        return { ok: false, detail: "Could not reach your workspace. Try again in a moment." };
      }
    },
    [],
  );
  const deployDetection = useCallback(
    async (input: { name: string; kql: string; severity: string }): Promise<{ ok: boolean; detail?: string }> => {
      try {
        const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
        const res = await fetch("/academy/api/detection", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ action: "deploy", ...input }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; detail?: string; error?: string };
        if (res.ok && data.ok) return { ok: true };
        if (res.status === 401) return { ok: false, detail: "Your session has expired. Sign in again, then try." };
        return { ok: false, detail: data.detail || data.error || "Could not deploy the rule right now." };
      } catch {
        return { ok: false, detail: "Could not reach your workspace. Try again in a moment." };
      }
    },
    [],
  );

  if (!mounted) return null;
  const host = document.querySelector<HTMLElement>(".academy-bg");
  if (!host || !weekNum || !caseDef) return null;

  const back = () => router.push(weekHref);
  const retry = () => void begin();

  let body: ReactNode;
  if (sample) {
    body = <SocMission preview caseDef={caseDef} onExit={back} />;
  } else if (phase === "ready") {
    // initialVariant is the run from an earlier sitting, so a student who comes
    // back finds step 2 already done rather than being asked to attack their
    // own machine twice. With none, step 2 opens empty and waits for them.
    body = (
      <SocMission
        live
        caseDef={caseDef}
        onExit={back}
        onHuntComplete={grade}
        onReplay={replay}
        onReset={reset}
        onDraftReport={draftReport}
        onRunDetection={runDetection}
        onDeployDetection={deployDetection}
        initialVariant={record ? toVariant(record) : null}
      />
    );
  } else if (phase === "checking" || phase === "starting") {
    // "Ready" here means the lab has linked (posted a fresh snapshot), which
    // needs Active Directory and the sync task up, not just the network stack
    // answering. How long that takes is not something this screen can know, so
    // it no longer guesses: the bar loads and the line says what is happening.
    const firstBoot = Boolean(lab.status?.firstBoot);
    const title = phase === "starting" ? (firstBoot ? "Building your lab" : "Starting your lab") : "Opening your case";
    const line =
      phase === "starting" ? (firstBoot ? "Booting your machines." : "Waking your lab.") : "Checking for a case in progress.";
    body = (
      <LabLoading
        theme={theme}
        title={title}
        line={line}
        onBack={back}
      />
    );
  } else {
    // One split, at the first sentence end that a space follows, so the dot
    // in an address like support@purvex.io is never taken for a boundary.
    // [^] rather than . with the s flag, which this build target rejects.
    const cut = /^([^]*?[.!?])\s+([^]+)$/.exec(err);
    const errHead = cut ? cut[1] : err;
    const errRest = cut ? cut[2] : "";
    body = (
      <LabShell theme={theme}>
        <span style={glowWrap} aria-hidden>
          <span style={glowDisc("var(--rd-warn)")} />
          <AlertTriangle size={22} style={{ position: "relative", color: "var(--rd-warn)" }} />
        </span>
        {/* These messages are written for the student, so they run to two
            sentences: what happened, then what to do about it. Set whole as
            one semibold heading, the quota message filled four lines and
            shouted the support address. The first sentence is the heading;
            the second, where there is one, is the quiet line below. Nothing
            here narrates the buttons: a line saying the student can try
            again, above a button that says Try again, was a third line of
            text earning nothing. */}
        <p style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em", color: "var(--rd-ink)" }}>{errHead}</p>
        {errRest && <p style={{ fontSize: 14, lineHeight: 1.5, color: "var(--rd-ink-2)" }}>{errRest}</p>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" style={btnPrim} onClick={retry}>
            <RefreshCw size={15} aria-hidden /> Try again
          </button>
          <button type="button" style={btn} onClick={back}>
            <ArrowLeft size={15} aria-hidden /> Back to the week
          </button>
        </div>
      </LabShell>
    );
  }
  return createPortal(body, host);
}
