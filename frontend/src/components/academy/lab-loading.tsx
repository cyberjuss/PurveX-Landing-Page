"use client";

import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ShieldCheck, X } from "lucide-react";
import "./soc-mission.css";

// The one loading screen the portal uses whenever a lab is coming up: a radar
// sweep over a shield, a one-line status, and a bounded progress bar, all on the
// SOC console's own shell (.sm-app) and --rd-* tokens so it reads as part of the
// console rather than a foreign card. The copy is tuned per context by the
// caller (case gate, generic lab start); the design stays the same everywhere.

export const RADAR_CSS = `@keyframes pvx-spin{to{transform:rotate(360deg)}}@keyframes pvx-pulse{0%,100%{opacity:.45;transform:scale(.92)}50%{opacity:.9;transform:scale(1.08)}}@keyframes pvx-fade{from{opacity:0}to{opacity:1}}@keyframes pvx-drift-a{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(42px,32px) scale(1.12)}}@keyframes pvx-drift-b{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-38px,-28px) scale(1.1)}}@keyframes pvx-core{0%,100%{transform:scale(.9);opacity:.85}50%{transform:scale(1.06);opacity:1}}@keyframes pvx-ripple{0%{transform:scale(.34);opacity:.85}100%{transform:scale(1);opacity:0}}@keyframes pvx-indet{0%{transform:translateX(-120%)}100%{transform:translateX(430%)}}@keyframes pvx-shimmer{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
.pvx-radar{position:relative;width:118px;height:118px;display:grid;place-items:center}
.pvx-radar-glow{position:absolute;inset:-16px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--rd-accent) 36%,transparent),transparent 70%);filter:blur(10px)}
.pvx-ring{position:absolute;inset:0;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--rd-accent) 60%,transparent);animation:pvx-ripple 2.8s ease-out infinite}
.pvx-ring:nth-of-type(3){animation-delay:.93s}.pvx-ring:nth-of-type(4){animation-delay:1.86s}
.pvx-sweep{position:absolute;inset:6px;border-radius:50%;background:conic-gradient(from 0deg,transparent 0deg,color-mix(in srgb,var(--rd-accent) 55%,transparent) 70deg,transparent 125deg);-webkit-mask:radial-gradient(circle,transparent 33%,#000 35%);mask:radial-gradient(circle,transparent 33%,#000 35%);animation:pvx-spin 2.4s linear infinite}
.pvx-core{position:relative;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--grad);box-shadow:var(--glow);animation:pvx-core 2s ease-in-out infinite}
.pvx-track{position:relative;height:6px;background:var(--rd-line);border-radius:2px;overflow:hidden}
.pvx-shim{position:absolute;inset:0;width:40%;background:linear-gradient(90deg,transparent,color-mix(in srgb,#fff 55%,transparent),transparent);animation:pvx-shimmer 1.8s ease-in-out infinite}
.pvx-indet{position:absolute;top:0;left:0;height:100%;width:32%;border-radius:2px;background:var(--grad);animation:pvx-indet 1.3s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.pvx-anim,.pvx-ring,.pvx-sweep,.pvx-core,.pvx-indet,.pvx-shim{animation:none!important}}`;

// Base wrapper fills the .sm-app surface (itself position: fixed, z-index 60).
// Its own opaque --bg is set here too so the full-screen takeover variant covers
// the live page beneath it rather than letting content show through.
const wrapBase: CSSProperties = { display: "grid", gridTemplateRows: "1fr", placeItems: "center", padding: "24px", background: "var(--bg)" };
// The generic portal-wide takeover is portaled to <body>, so it declares its own
// full-screen fixed position rather than relying on .sm-app's (which a transformed
// ancestor or the portal root can defeat). It sits above the lab menu popover
// (90), the briefing/pod map/tour (95) and review-card (96), and below Help (120).
const wrapTop: CSSProperties = { ...wrapBase, position: "fixed", inset: 0, zIndex: 97, animation: "pvx-fade .3s ease-out both" };

// A soft accent glow at the top, the same touch .academy-bg uses.
const gateGlow: CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(ellipse 120% 80% at 50% -12%, color-mix(in srgb, var(--rd-accent) 14%, transparent) 0%, transparent 70%)" };
// A faint dot grid, the console's own texture, fading out toward the edges.
const gateGrid: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  backgroundImage: "radial-gradient(color-mix(in srgb, var(--rd-ink) 14%, transparent) 1px, transparent 1px)",
  backgroundSize: "28px 28px",
  WebkitMaskImage: "radial-gradient(ellipse 85% 75% at 50% 45%, #000 20%, transparent 82%)",
  maskImage: "radial-gradient(ellipse 85% 75% at 50% 45%, #000 20%, transparent 82%)",
};
// Two large, heavily blurred accent auroras drifting slowly behind the content.
const blobBase: CSSProperties = { position: "absolute", borderRadius: "50%", pointerEvents: "none", filter: "blur(80px)" };
const blobA: CSSProperties = { ...blobBase, width: 520, height: 520, top: "2%", left: "6%", opacity: 0.55, background: "radial-gradient(circle, color-mix(in srgb, var(--rd-accent) 42%, transparent), transparent 68%)", animation: "pvx-drift-a 17s ease-in-out infinite" };
const blobB: CSSProperties = { ...blobBase, width: 460, height: 460, bottom: "0%", right: "4%", opacity: 0.48, background: "radial-gradient(circle, color-mix(in srgb, #38bdf8 40%, transparent), transparent 68%)", animation: "pvx-drift-b 21s ease-in-out infinite" };
const gateInner: CSSProperties = { position: "relative", zIndex: 1, maxWidth: 460, textAlign: "center", display: "grid", gap: 14, justifyItems: "center" };
// A quiet way out, pinned top-left, so the student is never trapped on the wait.
const backTop: CSSProperties = { position: "absolute", top: 20, left: 22, zIndex: 2, display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 2, border: "1px solid var(--rd-line)", background: "color-mix(in srgb, var(--bg) 70%, transparent)", color: "var(--rd-ink-2)", fontSize: 13, fontWeight: 600, cursor: "pointer", backdropFilter: "blur(4px)" };

const titleStyle: CSSProperties = { margin: 0, fontSize: 19, fontWeight: 700, letterSpacing: "-0.01em", color: "var(--rd-ink)" };
const lineStyle: CSSProperties = { margin: 0, fontSize: 14, color: "var(--rd-ink-2)" };
const progWrap: CSSProperties = { width: 300, maxWidth: "80vw", display: "grid", gap: 7, marginTop: 4 };
const progLabels: CSSProperties = { display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--rd-ink-3)", fontVariantNumeric: "tabular-nums" };
const hideBtn: CSSProperties = { display: "inline-flex", alignItems: "center", gap: 6, marginTop: 14, border: 0, background: "none", font: "inherit", fontSize: 13, fontWeight: 600, color: "var(--rd-ink-3)", cursor: "pointer" };

/** The console-styled shell every lab wait and lab error is drawn on: the
 *  .sm-app surface, the drifting backdrop, and an optional top-left Back. */
export function LabShell({
  theme,
  onBack,
  top,
  children,
}: {
  theme: "light" | "dark";
  onBack?: () => void;
  /** Lift above the portal's own overlays (the generic full-screen takeover). */
  top?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="sm-app" data-academy-theme={theme} style={top ? wrapTop : wrapBase}>
      <style>{RADAR_CSS}</style>
      <div style={gateGrid} aria-hidden />
      <div className="pvx-anim" style={blobA} aria-hidden />
      <div className="pvx-anim" style={blobB} aria-hidden />
      <div style={gateGlow} aria-hidden />
      {onBack && (
        <button type="button" style={backTop} onClick={onBack}>
          <ArrowLeft size={15} aria-hidden /> Back
        </button>
      )}
      <div style={gateInner}>{children}</div>
    </div>
  );
}

export type LabProgress =
  | { kind: "determinate"; pct: number; leftLabel: string; eta: string }
  | { kind: "indeterminate" };

/** The portal's one lab-coming-up screen. */
export function LabLoading({
  theme,
  title,
  line,
  progress,
  onBack,
  onHide,
  top,
}: {
  theme: "light" | "dark";
  title: string;
  line: string;
  progress: LabProgress;
  onBack?: () => void;
  onHide?: () => void;
  top?: boolean;
}) {
  return (
    <LabShell theme={theme} onBack={onBack} top={top}>
      <span className="pvx-radar" aria-hidden>
        <span className="pvx-radar-glow" />
        <span className="pvx-ring" />
        <span className="pvx-ring" />
        <span className="pvx-ring" />
        <span className="pvx-sweep" />
        <span className="pvx-core">
          <ShieldCheck size={19} color="#fff" strokeWidth={2.2} />
        </span>
      </span>
      <p style={titleStyle}>{title}</p>
      <p style={lineStyle}>{line}</p>
      <div style={progWrap}>
        {progress.kind === "determinate" ? (
          <>
            <div style={progLabels}>
              <span>{progress.leftLabel}</span>
              <span>{progress.eta}</span>
            </div>
            <div className="pvx-track">
              <div style={{ height: "100%", width: `max(6px, ${progress.pct}%)`, background: "var(--grad)", borderRadius: 2, transition: "width 1s linear" }} />
              <span className="pvx-shim" />
            </div>
          </>
        ) : (
          <div className="pvx-track">
            <span className="pvx-indet" />
          </div>
        )}
      </div>
      {onHide && (
        <button type="button" style={hideBtn} onClick={onHide}>
          <X size={13} aria-hidden /> Hide
        </button>
      )}
    </LabShell>
  );
}
