"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Eye, Loader2, RefreshCw } from "lucide-react";
import { useMounted } from "@/lib/use-mounted";
import { useAcademyTheme } from "@/lib/use-academy-theme";
import { supabase } from "@/lib/supabase";
import "./soc-mission.css";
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

// The gate wears the SOC console's own shell (.sm-app) and theme, so the wait
// and any error look like the console they open into rather than a foreign
// panel. Colours come from the console's --rd-* tokens, light or dark.
const gateWrap: CSSProperties = { display: "grid", gridTemplateRows: "1fr", placeItems: "center", padding: "24px" };
// A soft accent glow at the top, the same touch .academy-bg uses.
const gateGlow: CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(ellipse 120% 80% at 50% -12%, color-mix(in srgb, var(--rd-accent) 14%, transparent) 0%, transparent 70%)" };
// A faint dot grid, the console's own texture, fading out toward the edges so it
// reads as depth rather than a hard pattern.
const gateGrid: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  backgroundImage: "radial-gradient(color-mix(in srgb, var(--rd-ink) 10%, transparent) 1px, transparent 1px)",
  backgroundSize: "26px 26px",
  WebkitMaskImage: "radial-gradient(ellipse 85% 75% at 50% 45%, #000 25%, transparent 85%)",
  maskImage: "radial-gradient(ellipse 85% 75% at 50% 45%, #000 25%, transparent 85%)",
};
// Two large, heavily blurred accent auroras that drift slowly behind the
// content, giving the wait some depth and gentle motion without any hard shapes.
// Low opacity so they stay premium rather than busy; stilled under reduced motion.
const blobBase: CSSProperties = { position: "absolute", borderRadius: "50%", pointerEvents: "none", filter: "blur(72px)", opacity: 0.5 };
const blobA: CSSProperties = { ...blobBase, width: 360, height: 360, top: "6%", left: "10%", background: "radial-gradient(circle, color-mix(in srgb, var(--rd-accent) 40%, transparent), transparent 68%)", animation: "pvx-drift-a 17s ease-in-out infinite" };
const blobB: CSSProperties = { ...blobBase, width: 320, height: 320, bottom: "4%", right: "8%", opacity: 0.4, background: "radial-gradient(circle, color-mix(in srgb, #38bdf8 36%, transparent), transparent 68%)", animation: "pvx-drift-b 21s ease-in-out infinite" };
const gateInner: CSSProperties = { position: "relative", zIndex: 1, maxWidth: 460, textAlign: "center", display: "grid", gap: 16, justifyItems: "center" };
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

  // If starting the lab fails, the shared store puts the real reason in
  // lab.error. Surface it straight away rather than spinning until the cap:
  // a start that errored is not going to become ready on its own.
  useEffect(() => {
    if (phase !== "starting" || !lab.error) return;
    const t = setTimeout(() => {
      if (!wantPlant.current) return;
      wantPlant.current = false;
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
  } else {
    const working = phase === "checking" || phase === "starting" || phase === "planting";
    const title = phase === "starting" ? "Starting your lab\u2026" : phase === "planting" ? "Setting up your case\u2026" : "Opening your case\u2026";
    const note =
      phase === "starting"
        ? "Your lab was off, so Range is starting it. This takes a minute or two for a lab that was running recently, longer for a first build. Your case sets up on its own once it is ready."
        : phase === "planting"
          ? "Range is planting this week's activity in your lab and reading it back. This takes under a minute."
          : "Checking for a case already in progress.";
    // A rough ETA for the start, so the wait is bounded: a resumed lab is back
    // in about a minute, a first build takes several. Caps the bar at 94% so it
    // never claims done before the lab says so.
    const firstBoot = Boolean(lab.status?.firstBoot);
    const totalS = firstBoot ? 300 : 70;
    const elapsedS = startAtRef.current ? (Date.now() - startAtRef.current) / 1000 : 0;
    const pct = Math.min(94, (elapsedS / totalS) * 100);
    const leftMin = Math.max(1, Math.ceil((totalS - elapsedS) / 60));
    const eta = elapsedS <= totalS ? `About ${leftMin} min left` : firstBoot ? "A first build can take a while" : "Almost there";
    body = (
      <div className="sm-app" data-academy-theme={theme} style={gateWrap}>
        <style>{`@keyframes pvx-spin{to{transform:rotate(360deg)}}@keyframes pvx-pulse{0%,100%{opacity:.45;transform:scale(.92)}50%{opacity:.9;transform:scale(1.08)}}@keyframes pvx-drift-a{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(42px,32px) scale(1.12)}}@keyframes pvx-drift-b{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-38px,-28px) scale(1.1)}}@media (prefers-reduced-motion:reduce){.pvx-anim{animation:none!important}}`}</style>
        <div style={gateGrid} aria-hidden />
        <div className="pvx-anim" style={blobA} aria-hidden />
        <div className="pvx-anim" style={blobB} aria-hidden />
        <div style={gateGlow} aria-hidden />
        <div style={gateInner}>
          {working ? (
            <>
              <span style={glowWrap} aria-hidden>
                <span style={glowDisc("var(--rd-accent)")} />
                <Loader2 size={34} style={{ position: "relative", color: "var(--rd-accent)", animation: "pvx-spin 1s linear infinite" }} />
              </span>
              <p style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em", color: "var(--rd-ink)" }}>{title}</p>
              <p style={{ fontSize: 14, lineHeight: 1.6, maxWidth: 380, color: "var(--rd-ink-2)" }}>{note}</p>
              {phase === "starting" && (
                <div style={{ width: 300, maxWidth: "80vw", display: "grid", gap: 7, marginTop: 2 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--rd-ink-3)", fontVariantNumeric: "tabular-nums" }}>
                    <span>Waking your lab</span>
                    <span>{eta}</span>
                  </div>
                  <div style={{ height: 6, background: "var(--rd-line)", borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `max(6px, ${pct}%)`, background: "var(--grad)", transition: "width 1s linear" }} />
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    );
  }
  return createPortal(body, host);
}
