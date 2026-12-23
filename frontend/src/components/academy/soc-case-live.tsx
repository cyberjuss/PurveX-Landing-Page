"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Eye, Loader2, RefreshCw } from "lucide-react";
import { useMounted } from "@/lib/use-mounted";
import { supabase } from "@/lib/supabase";
import { startHostedLabNow, useHostedLab } from "./hosted-lab-button";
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

type Phase = "checking" | "starting" | "planting" | "ready" | "error";

async function post(body: Record<string, unknown>): Promise<Response> {
  const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  return fetch("/api/academy/case", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}

const gateWrap: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 60,
  display: "grid",
  placeItems: "center",
  padding: "24px",
  overflow: "hidden",
  color: "#e6ebff",
  // A deep navy with two soft brand glows and a faint vignette, so the wait
  // reads as part of the product rather than a blank screen.
  background:
    "radial-gradient(820px 460px at 50% 30%, rgba(96,120,255,0.16), transparent 60%)," +
    "radial-gradient(720px 520px at 50% 112%, rgba(124,92,255,0.12), transparent 58%)," +
    "radial-gradient(1200px 900px at 50% 50%, transparent 55%, rgba(0,0,0,0.45))," +
    "linear-gradient(180deg, #0a1022 0%, #070b16 100%)",
  fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
};
const gateInner: CSSProperties = { position: "relative", maxWidth: 440, textAlign: "center", display: "grid", gap: 16, justifyItems: "center" };
// A soft glowing disc behind the icon, so the spinner has some depth.
const glowWrap: CSSProperties = { position: "relative", display: "grid", placeItems: "center", width: 76, height: 76 };
const glowDisc = (color: string): CSSProperties => ({ position: "absolute", width: 76, height: 76, borderRadius: "50%", background: `radial-gradient(circle, ${color}, transparent 70%)`, filter: "blur(6px)", animation: "pvx-pulse 2.6s ease-in-out infinite" });
const btn: CSSProperties = { display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 16px", borderRadius: 2, border: "1px solid #2a3566", background: "#162043", color: "#e6ebff", fontSize: 14, cursor: "pointer" };
const btnPrim: CSSProperties = { ...btn, background: "#3b82f6", borderColor: "#3b82f6", color: "#fff" };

export function SocCaseLive({ week, weekHref }: { week: string; weekHref: string }) {
  const router = useRouter();
  const mounted = useMounted();
  const lab = useHostedLab();
  const weekNum = LIVE_WEEK[week];
  const caseDef = WEEK_DEF[weekNum];

  const [phase, setPhase] = useState<Phase>("checking");
  const [record, setRecord] = useState<CaseRunRecord | null>(null);
  const [err, setErr] = useState("");
  const [sample, setSample] = useState(false);
  const started = useRef(false);
  // The orchestration below runs only while a plant is wanted (no stored run to
  // resume). Refs so the status/lab effects don't fight over re-renders.
  const wantPlant = useRef(false);
  const planting = useRef(false);
  const triedStart = useRef(false);

  // Plant the case on the (now running) lab, retrying while the SSM agent warms
  // up. Called from the lab effect once the lab reports ready.
  const doPlant = useCallback(async () => {
    if (planting.current) return;
    planting.current = true;
    wantPlant.current = false;
    setPhase("planting");
    try {
      let lastErr = "Could not set up the case right now.";
      for (let i = 0; i < PLANT_RETRIES; i++) {
        const p = await post({ week: weekNum, action: "plant" });
        const data = (await p.json().catch(() => ({}))) as { record?: CaseRunRecord; error?: string; retryable?: boolean };
        if (p.ok && data.record) {
          setRecord(data.record);
          setPhase("ready");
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
  }, [weekNum]);

  // Resume a stored run if there is one; otherwise ask for a plant, which the
  // lab effect fulfils once the lab is up.
  const begin = useCallback(async () => {
    setErr("");
    setPhase("checking");
    wantPlant.current = false;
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
          setRecord(data.run.record);
          setPhase("ready");
          return;
        }
      }
      // No stored run: get the lab up, then plant. Shown as "starting" until the
      // lab effect flips it to "planting"; if the lab is already ready it plants
      // at once.
      wantPlant.current = true;
      setPhase("starting");
    } catch {
      setErr("Could not reach Range. Check your connection and try again.");
      setPhase("error");
    }
  }, [weekNum]);

  useEffect(() => {
    if (!weekNum || started.current) return;
    started.current = true;
    const t = setTimeout(() => void begin(), 0);
    return () => clearTimeout(t);
  }, [weekNum, begin]);

  // Drive the lab to ready, then plant. Re-runs whenever the lab's state moves
  // (the shared store polls while it is starting). Deferred so the setState
  // calls land outside the effect's synchronous body.
  useEffect(() => {
    if (!wantPlant.current) return;
    const t = setTimeout(() => {
      if (!wantPlant.current) return;
      // The lab status has loaded and this account has no hosted lab.
      if (lab.status && !lab.available) {
        wantPlant.current = false;
        setErr("This case runs on your hosted lab, which is not available on your plan yet.");
        setPhase("error");
        return;
      }
      if (lab.state === "ready") {
        void doPlant();
        return;
      }
      // Off: start it. The store takes it to "starting" and polls to ready.
      if ((lab.state === "none" || lab.state === "stopped") && !triedStart.current) {
        triedStart.current = true;
        void startHostedLabNow();
      }
    }, 0);
    return () => clearTimeout(t);
  }, [lab.state, lab.status, lab.available, doPlant]);

  // Cap the wait for a lab that never comes online, so the student is not left
  // on the spinner forever. Re-armed each time we enter "starting"; cleared when
  // the lab becomes ready and we move to "planting".
  useEffect(() => {
    if (phase !== "starting") return;
    const t = setTimeout(() => {
      if (!wantPlant.current) return;
      wantPlant.current = false;
      setErr("Your lab is taking longer than usual to come online. You can try again, or work on sample data.");
      setPhase("error");
    }, MAX_LAB_WAIT_MS);
    return () => clearTimeout(t);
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
  } else {
    const working = phase === "checking" || phase === "starting" || phase === "planting";
    const title = phase === "starting" ? "Starting your lab\u2026" : phase === "planting" ? "Setting up your case\u2026" : "Opening your case\u2026";
    const note =
      phase === "starting"
        ? "Your lab was off, so Range is starting it. This takes a minute or two for a lab that was running recently, longer for a first build. Your case sets up on its own once it is ready."
        : phase === "planting"
          ? "Range is planting this week's activity in your lab and reading it back. This takes under a minute."
          : "Checking for a case already in progress.";
    body = (
      <div style={gateWrap}>
        <style>{`@keyframes pvx-spin{to{transform:rotate(360deg)}}@keyframes pvx-pulse{0%,100%{opacity:.45;transform:scale(.92)}50%{opacity:.9;transform:scale(1.08)}}`}</style>
        <div style={gateInner}>
          {working ? (
            <>
              <span style={glowWrap} aria-hidden>
                <span style={glowDisc("rgba(110,132,255,0.45)")} />
                <Loader2 size={34} style={{ position: "relative", color: "#9db0ff", animation: "pvx-spin 1s linear infinite" }} />
              </span>
              <p style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em" }}>{title}</p>
              <p style={{ opacity: 0.65, fontSize: 14, lineHeight: 1.6, maxWidth: 380 }}>{note}</p>
            </>
          ) : (
            <>
              <span style={glowWrap} aria-hidden>
                <span style={glowDisc("rgba(248,180,90,0.38)")} />
                <AlertTriangle size={32} style={{ position: "relative", color: "#f6c177" }} />
              </span>
              <p style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em" }}>{err}</p>
              <p style={{ opacity: 0.7, fontSize: 14, lineHeight: 1.5 }}>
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
            </>
          )}
        </div>
      </div>
    );
  }
  return createPortal(body, host);
}
