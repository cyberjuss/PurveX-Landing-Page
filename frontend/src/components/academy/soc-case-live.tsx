"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Eye, Loader2, RefreshCw } from "lucide-react";
import { useMounted } from "@/lib/use-mounted";
import { supabase } from "@/lib/supabase";
import { SocMission } from "./soc-mission";
import { CASE_WEEK1, buildLiveVariant, type SocCaseDef } from "./soc-cases";
import type { CaseRunRecord } from "@/lib/soc-case-record";

// A week's case on the student's real lab: plant Case-Week<n>.ps1, build this
// week's live variant from the run record it writes, and grade the hunt against
// it. Only weeks with a live plant are here; the rest take the preview path.
const LIVE_WEEK: Record<string, number> = { "week-1": 1 };
const WEEK_DEF: Record<number, SocCaseDef> = { 1: CASE_WEEK1 };

/** Whether a week has a live case (the page uses this to pick the mount). */
export function isLiveWeek(week: string): boolean {
  return week in LIVE_WEEK;
}

async function post(body: Record<string, unknown>): Promise<Response> {
  const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  return fetch("/api/academy/case", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}

const gateWrap: CSSProperties = { position: "fixed", inset: 0, zIndex: 60, display: "grid", placeItems: "center", background: "#0b1020", color: "#e6ebff", padding: "24px" };
const gateInner: CSSProperties = { maxWidth: 440, textAlign: "center", display: "grid", gap: 14, justifyItems: "center" };
const btn: CSSProperties = { display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 16px", borderRadius: 2, border: "1px solid #2a3566", background: "#162043", color: "#e6ebff", fontSize: 14, cursor: "pointer" };
const btnPrim: CSSProperties = { ...btn, background: "#3b82f6", borderColor: "#3b82f6", color: "#fff" };

export function SocCaseLive({ week, weekHref }: { week: string; weekHref: string }) {
  const router = useRouter();
  const mounted = useMounted();
  const weekNum = LIVE_WEEK[week];
  const caseDef = WEEK_DEF[weekNum];

  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [record, setRecord] = useState<CaseRunRecord | null>(null);
  const [err, setErr] = useState("");
  const [sample, setSample] = useState(false);
  const started = useRef(false);

  const open = useCallback(async () => {
    setPhase("loading");
    setErr("");
    try {
      // Resume an existing run if there is one; otherwise plant a fresh case.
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
      const p = await post({ week: weekNum, action: "plant" });
      const data = (await p.json().catch(() => ({}))) as { record?: CaseRunRecord; error?: string };
      if (p.ok && data.record) {
        setRecord(data.record);
        setPhase("ready");
        return;
      }
      setErr(data.error || "Could not set up the case right now.");
      setPhase("error");
    } catch {
      setErr("Could not reach Range. Check your connection and try again.");
      setPhase("error");
    }
  }, [weekNum]);

  useEffect(() => {
    if (!weekNum || started.current) return;
    started.current = true;
    // Deferred so the first setState lands outside the synchronous effect body.
    const t = setTimeout(() => void open(), 0);
    return () => clearTimeout(t);
  }, [weekNum, open]);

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

  let body: ReactNode;
  if (sample) {
    body = <SocMission preview caseDef={caseDef} onExit={back} />;
  } else if (phase === "ready" && record) {
    const template = caseDef.variants.find((v) => v.code === record.variant) ?? caseDef.variants[0];
    const liveDef: SocCaseDef = { ...caseDef, variants: [buildLiveVariant(record, template)] };
    body = <SocMission live caseDef={liveDef} onExit={back} onHuntComplete={grade} />;
  } else {
    body = (
      <div style={gateWrap}>
        <style>{`@keyframes pvx-spin{to{transform:rotate(360deg)}}`}</style>
        <div style={gateInner}>
          {phase === "loading" ? (
            <>
              <Loader2 size={30} style={{ animation: "pvx-spin 1s linear infinite" }} aria-hidden />
              <p style={{ fontSize: 16, fontWeight: 600 }}>Setting up your case&hellip;</p>
              <p style={{ opacity: 0.7, fontSize: 14, lineHeight: 1.5 }}>
                Range is planting this week&apos;s activity in your lab and reading it back. This takes under a minute.
              </p>
            </>
          ) : (
            <>
              <AlertTriangle size={30} aria-hidden />
              <p style={{ fontSize: 16, fontWeight: 600 }}>{err}</p>
              <p style={{ opacity: 0.7, fontSize: 14, lineHeight: 1.5 }}>
                Your lab must be running and ready before a case can be set up. You can try again, or work through the case on sample data.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                <button type="button" style={btnPrim} onClick={() => void open()}>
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
