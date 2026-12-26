"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Eye, RefreshCw } from "lucide-react";
import { useMounted } from "@/lib/use-mounted";
import { useAcademyTheme } from "@/lib/use-academy-theme";
import { supabase } from "@/lib/supabase";
import "./soc-mission.css";
import { LabLoading, LabShell } from "./lab-loading";
import { startHostedLabNow, suppressLabSetupScreen, useHostedLab } from "./hosted-lab-button";
import { SocMission } from "./soc-mission";
import { CASE_WEEK1, buildLiveVariant, type SocCaseDef } from "./soc-cases";
import type { CaseRunRecord } from "@/lib/soc-case-record";

// A week's case on the student's real lab: start the lab if it is off, plant
// Case-Week<n>.ps1, build this week's live variant from the run record it
// writes, and grade the hunt against it. Only weeks with a live plant are here;
// the rest take the preview path.
const LIVE_WEEK: Record<string, number> = { "week-1": 1 };
const WEEK_DEF: Record<number, SocCaseDef> = { 1: CASE_WEEK1 };

// How long to wait for a lab we started to come online before giving up. A
// hibernated pod resumes in about a minute, but a cold first build can run to
// twenty, so this is generous; the error still offers Try again and sample.
const MAX_LAB_WAIT_MS = 20 * 60_000;
// The plant needs the SSM agent online, which lags "running" by a few seconds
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

type Phase = "checking" | "starting" | "planting" | "ready" | "error";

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
const glowWrap: CSSProperties = { position: "relative", display: "grid", placeItems: "center", width: 76, height: 76 };
const glowDisc = (token: string): CSSProperties => ({ position: "absolute", width: 76, height: 76, borderRadius: "50%", background: `radial-gradient(circle, color-mix(in srgb, ${token} 45%, transparent), transparent 70%)`, filter: "blur(6px)", animation: "pvx-pulse 2.6s ease-in-out infinite" });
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
  const [record, setRecord] = useState<CaseRunRecord | null>(null);
  const [err, setErr] = useState("");
  const [sample, setSample] = useState(false);
  const started = useRef(false);
  // The orchestration below runs only while a plant is wanted (no stored run to
  // resume). State, not a ref: the effect that acts on it only re-runs when the
  // lab's status moves, and a ref set after that status has already arrived
  // changes nothing, so the student sits on "Opening your case" for ever. That
  // is a race, and which side wins depends on the account: the lab status
  // answers at once when there is no lab to look up, which is exactly the
  // account that then hangs.
  const [wantPlant, setWantPlant] = useState(false);
  const planting = useRef(false);
  const triedStart = useRef(false);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedAt = useRef(Date.now());
  const labReadyAt = useRef(0);

  // Hand the run over. It does not open the console: the gate effect below
  // does that, once the lab is online and the floors are up.
  const revealReady = useCallback((rec: CaseRunRecord) => setRecord(rec), []);
  useEffect(() => () => { if (revealTimer.current) clearTimeout(revealTimer.current); }, []);

  // Remember when the lab first reported online, so the settle is measured
  // from that moment and not from whenever this effect happens to re-run.
  useEffect(() => {
    if (lab.state === "ready") { if (!labReadyAt.current) labReadyAt.current = Date.now(); }
    else labReadyAt.current = 0;
  }, [lab.state]);

  // Plant the case on the (now running) lab, retrying while the SSM agent warms
  // up. Called from the lab effect once the lab reports ready.
  const doPlant = useCallback(async () => {
    if (planting.current) return;
    planting.current = true;
    setWantPlant(false);
    setPhase("planting");
    try {
      let lastErr = "Could not set up the case right now.";
      for (let i = 0; i < PLANT_RETRIES; i++) {
        const p = await post({ week: weekNum, action: "plant" });
        const data = (await p.json().catch(() => ({}))) as { record?: CaseRunRecord; error?: string; retryable?: boolean };
        if (p.ok && data.record) {
          revealReady(data.record);
          return;
        }
        if (p.status === 401) {
          setErr("Sign in to open this case.");
          setPhase("error");
          return;
        }
        if (data.error) lastErr = data.error;
        // Only a transient reason (lab/SSM warming, a slow run) is worth another
        // identical attempt; the rest will not fix themselves, so stop and say why.
        if (p.status !== 409 || data.retryable === false) {
          setErr(lastErr);
          setPhase("error");
          return;
        }
        await new Promise((r) => setTimeout(r, PLANT_RETRY_MS));
      }
      setErr(lastErr);
      setPhase("error");
    } catch {
      setErr("Could not reach Range. Check your connection and try again.");
      setPhase("error");
    } finally {
      planting.current = false;
    }
  }, [weekNum, revealReady]);

  // Resume a stored run if there is one; otherwise ask for a plant, which the
  // lab effect fulfils once the lab is up.
  const begin = useCallback(async () => {
    setErr("");
    setPhase("checking");
    setRecord(null);
    openedAt.current = Date.now();
    setWantPlant(false);
    planting.current = false;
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
        if (data.run?.record) {
          revealReady(data.run.record);
          return;
        }
      }
      // No stored run: get the lab up, then plant. Stay on the neutral "checking"
      // screen until the lab effect knows the real state -- it shows "starting"
      // only if the lab is actually off, and goes straight to "planting" when the
      // lab is already running, so we never claim to boot a lab that is already up.
      setWantPlant(true);
      setPhase("checking");
    } catch {
      setErr("Could not reach Range. Check your connection and try again.");
      setPhase("error");
    }
  }, [weekNum, revealReady]);

  // The only path to the console. A run alone does not open it: the lab has to
  // be online too, and both floors have to be up. Resuming a stored run used to
  // go straight in, which could drop a student into the case with their lab
  // stopped and every step failing against a machine that was not there.
  useEffect(() => {
    if (!record || phase === "ready" || phase === "error") return;
    const t = setTimeout(() => {
      if (!lab.status) return;                 // nothing known yet, keep waiting
      if (!lab.available) { setSample(true); return; }
      if (lab.state !== "ready") {
        // The run exists but the lab is not up. Say so, and get it coming.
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
  }, [record, phase, lab.state, lab.status, lab.available]);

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

  // Drive the lab to ready, then plant. Re-runs whenever the lab's state moves
  // (the shared store polls while it is starting). Deferred so the setState
  // calls land outside the effect's synchronous body.
  useEffect(() => {
    if (!wantPlant) return;
    const t = setTimeout(() => {
      if (!wantPlant) return;
      // Wait for the lab status to load before deciding anything, so we never
      // flash "Starting your lab" (or fire a start) for a lab already running.
      if (!lab.status) return;
      // Loaded, and this account has no hosted lab. Nothing has gone wrong:
      // Phase 2 is open to every student, and the lab is what makes this one
      // week run on their own machines rather than what lets them in. Open the
      // case on sample data, the way every other week opens.
      if (!lab.available) {
        setWantPlant(false);
        setSample(true);
        return;
      }
      // Already running: skip the booting screen and set the case up at once.
      if (lab.state === "ready") {
        void doPlant();
        return;
      }
      // Not ready: we are genuinely waiting on the lab now, so show the start
      // screen (and arm the ETA/cap). Kick off a start only if it is off; if it
      // is already coming up, just wait for the store to poll it to ready.
      setPhase("starting");
      if ((lab.state === "none" || lab.state === "stopped") && !triedStart.current) {
        triedStart.current = true;
        void startHostedLabNow();
      }
    }, 0);
    return () => clearTimeout(t);
  }, [wantPlant, lab.state, lab.status, lab.available, doPlant]);

  // Cap the wait for a lab that never comes online, so the student is not left
  // on the spinner forever. Re-armed each time we enter "starting"; cleared when
  // the lab becomes ready and we move to "planting".
  useEffect(() => {
    if (phase !== "starting") return;
    const t = setTimeout(() => {
      setWantPlant(false);
      setErr("Your lab is taking longer than usual to come online. You can try again, or work on sample data.");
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
      setWantPlant(false);
      setErr(lab.error || "Could not start your lab. Try again in a moment.");
      setPhase("error");
    }, 0);
    return () => clearTimeout(t);
  }, [phase, lab.error]);

  // A ticking clock while the lab starts, so the wait shows bounded progress
  // instead of an open-ended spinner. startAtRef is a ref assignment (not
  // setState), and the tick lands in an interval callback, so neither trips the
  // set-state-in-effect rule.
  const [, setTick] = useState(0);
  const startAtRef = useRef(0);
  useEffect(() => {
    if (phase !== "starting") return;
    startAtRef.current = Date.now();
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const grade = useCallback(
    (answers: Record<string, string>) => {
      void post({ week: weekNum, action: "grade", answers });
    },
    [weekNum],
  );

  if (!mounted) return null;
  const host = document.querySelector<HTMLElement>(".academy-bg");
  if (!host || !weekNum || !caseDef) return null;

  const back = () => router.push(weekHref);
  const retry = () => void begin();

  let body: ReactNode;
  if (sample) {
    body = <SocMission preview caseDef={caseDef} onExit={back} />;
  } else if (phase === "ready" && record) {
    const template = caseDef.variants.find((v) => v.code === record.variant) ?? caseDef.variants[0];
    const liveDef: SocCaseDef = { ...caseDef, variants: [buildLiveVariant(record, template)] };
    body = <SocMission live caseDef={liveDef} onExit={back} onHuntComplete={grade} />;
  } else if (phase === "checking" || phase === "starting" || phase === "planting") {
    // A rough ETA for the start, so the wait is bounded. "Ready" here means
    // the lab has linked (posted a fresh snapshot), which needs Active
    // Directory and the sync task up, not just the network stack answering.
    // The "several minutes" this used to budget came from a missing
    // ssm:DescribeInstanceInformation permission that made every readiness
    // check fail and look stuck, not from the pod itself being slow.
    // Caps the bar at 94% so it never claims done before the lab says so.
    const firstBoot = Boolean(lab.status?.firstBoot);
    const title =
      phase === "starting" ? (firstBoot ? "Building your lab" : "Starting your lab") : phase === "planting" ? "Setting up your case" : "Opening your case";
    const line =
      phase === "starting"
        ? firstBoot
          ? "Booting your machines."
          : "Waking your lab."
        : phase === "planting"
          ? "Planting this week\u2019s activity."
          : "Checking for a case in progress.";
    const totalS = firstBoot ? 300 : 90;
    const elapsedS = startAtRef.current ? (Date.now() - startAtRef.current) / 1000 : 0;
    const pct = Math.min(94, (elapsedS / totalS) * 100);
    const leftMin = Math.max(1, Math.ceil((totalS - elapsedS) / 60));
    const eta = elapsedS <= totalS ? `About ${leftMin} min left` : firstBoot ? "A first build can take a while" : "Taking longer than usual \u00b7 Still waking up";
    body = (
      <LabLoading
        theme={theme}
        title={title}
        line={line}
        onBack={back}
        progress={
          phase === "starting"
            ? { kind: "determinate", pct, leftLabel: firstBoot ? "Building your lab" : "Waking your lab", eta }
            : { kind: "indeterminate" }
        }
      />
    );
  } else {
    body = (
      <LabShell theme={theme}>
        <span style={glowWrap} aria-hidden>
          <span style={glowDisc("var(--rd-warn)")} />
          <AlertTriangle size={32} style={{ position: "relative", color: "var(--rd-warn)" }} />
        </span>
        <p style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em", color: "var(--rd-ink)" }}>{err}</p>
        <p style={{ fontSize: 14, lineHeight: 1.5, color: "var(--rd-ink-2)" }}>
          You can try again, or work through the case on sample data.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" style={btnPrim} onClick={retry}>
            <RefreshCw size={15} aria-hidden /> Try again
          </button>
          <button type="button" style={btn} onClick={() => setSample(true)}>
            <Eye size={15} aria-hidden /> Use sample data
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
