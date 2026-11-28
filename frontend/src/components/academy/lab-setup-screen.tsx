"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Check, Database, Lightbulb, Monitor, Network, Server, ShieldCheck, Workflow, X, type LucideIcon } from "lucide-react";
import { useHostedLab } from "./hosted-lab-button";
import "./lab-setup-screen.css";

// The screen a student sees while their own PurveX Financial environment is
// being built. A real server has to boot, so this says plainly what is
// happening and how far along it is rather than leaving them on a dead button.
// It can be dismissed: the lab keeps building in the background and the lab
// light in the header carries on showing progress.

// An icon per step, so a step that has not started still says what it is
// rather than sitting behind an identical grey dot.
type Step = { label: string; until: number; icon: LucideIcon };
const FIRST_BOOT: Step[] = [
  { label: "Starting your server", until: 45, icon: Server },
  { label: "Booting Windows", until: 110, icon: Workflow },
  { label: "Starting Active Directory", until: 160, icon: Network },
  { label: "Building PurveX Financial", until: 200, icon: Database },
];
// Measured: a hibernated pod is running at thirteen seconds and answering at
// twenty-six. Eighty made a half-minute resume look like a stall.
const RESUME: Step[] = [
  { label: "Waking your server", until: 12, icon: Server },
  { label: "Resuming Windows", until: 22, icon: Workflow },
  { label: "Reconnecting to Range", until: 32, icon: ShieldCheck },
];

// Something worth reading while the server boots: one desk habit at a time.
const TIPS = [
  "4625 is a failed sign-in · 4740 is a lockout",
  "Check the account before you change it",
  "Disable a leaver · never delete them on day one",
  "Grant access with a group · never one person at a time",
  "Critical first then High then Routine",
  "4728 means someone joined a security group",
  "Read the log before you contain anything",
  "A locked account and a disabled one need different fixes",
];
const TIP_SECONDS = 8;

/** Black in the dark portal, white in the light one. The screen is portaled to
 *  <body>, so the academy's own tokens are out of scope and the theme has to be
 *  read off .academy-bg and carried here. */
function usePortalTheme(): "light" | "dark" {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => {
    const root = document.querySelector(".academy-bg");
    if (!root) return;
    const read = () => setTheme(root.getAttribute("data-academy-theme") === "dark" ? "dark" : "light");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-academy-theme"] });
    return () => obs.disconnect();
  }, []);
  return theme;
}

export function LabSetupScreen() {
  const { status, state } = useHostedLab();
  const theme = usePortalTheme();
  const [hidden, setHidden] = useState(false);
  const starting = state === "starting";

  // Show again the next time a lab starts: reset when a start ends, during
  // render rather than in an effect, so it costs no extra render.
  const [wasStarting, setWasStarting] = useState(starting);
  if (wasStarting !== starting) {
    setWasStarting(starting);
    if (!starting) setHidden(false);
  }

  const [now, setNow] = useState(() => Date.now());
  const [seenAt] = useState(() => Date.now());
  useEffect(() => {
    if (!starting) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [starting]);

  if (!starting || hidden || !status?.available) return null;

  const firstBoot = status.firstBoot;
  const steps = firstBoot ? FIRST_BOOT : RESUME;
  const total = steps[steps.length - 1].until;
  const from = status.startedAt ? Math.min(Date.parse(status.startedAt), seenAt) : seenAt;
  const elapsed = Math.max(0, (now - from) / 1000);
  const next = steps.findIndex((s) => s.until > elapsed);
  const current = next === -1 ? steps.length - 1 : next;
  // Never shows finished before the lab itself says it is ready.
  const pct = Math.min(94, (elapsed / total) * 100);
  const left = Math.max(1, Math.ceil((total - elapsed) / 60));

  // Portaled to <body>. The lesson wrapper animates with a transform, and a
  // transformed ancestor makes position: fixed resolve against it rather than
  // the viewport, which is why this covered part of the page instead of all
  // of it.
  if (typeof document === "undefined") return null;

  // The machines are never shown Online here: this screen closes the moment
  // the lab is ready, so the last step is Connecting, not done.
  const machineState = current === 0 ? "Starting" : current < steps.length - 1 ? "Booting" : "Connecting";
  const machineTone = current === 0 ? "start" : current < steps.length - 1 ? "boot" : "link";
  const tip = TIPS[Math.floor(elapsed / TIP_SECONDS) % TIPS.length];
  // Each step's segment fills on its own, so the bar shows where in the boot it is.
  const segFill = (i: number) => {
    const start = i ? steps[i - 1].until : 0;
    return Math.max(0, Math.min(1, (elapsed - start) / (steps[i].until - start)));
  };

  return createPortal(
    <div className="ls lsx" data-academy-theme={theme} role="status" aria-live="polite">
      <div className="lsx__card">
        <p className="lsx__brand">
          <Image src="/logo.png" alt="" width={22} height={22} priority />
          <span>PurveX</span>
          <b>Range</b>
        </p>

        <h1 className="lsx__title">{firstBoot ? "Building your lab" : "Starting your lab"}</h1>
        <p className="lsx__sub">PurveX Financial · purvexfinancial.local</p>

        <div className="lsx__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Setup progress">
          <div className="lsx__segs" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
            {steps.map((st, i) => (
              <span key={st.label} className={`lsx__seg${i < current ? " is-done" : i === current ? " is-now" : ""}`}>
                <i style={{ transform: `scaleX(${i < current ? 1 : i === current ? Math.min(0.96, segFill(i)) : 0})` }} />
              </span>
            ))}
          </div>
          <ol className="lsx__steps" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
            {steps.map((st, i) => {
              const state = i < current ? "done" : i === current ? "now" : "next";
              const took = Math.round(st.until - (i ? steps[i - 1].until : 0));
              return (
                <li key={st.label} className={`is-${state}`}>
                  {state === "done" ? <Check aria-hidden="true" /> : <i aria-hidden="true" />}
                  <span>{st.label}</span>
                  {state === "done" && <small>{took}s</small>}
                </li>
              );
            })}
          </ol>
        </div>

        <div className="lsx__machines">
          {[
            { name: "dc01", os: "Windows Server 2022", icon: Server },
            { name: "web01", os: "Ubuntu 24.04", icon: Monitor },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.name} className={`lsx__machine is-${machineTone}`}>
                <Icon aria-hidden="true" />
                <span className="lsx__machine-id">
                  <b>{m.name}</b>
                  <small>{m.os}</small>
                </span>
                <span className="lsx__machine-state">
                  <i aria-hidden="true" />
                  {machineState}
                </span>
              </div>
            );
          })}
        </div>

        <p className="lsx__tip" key={tip}>
          <Lightbulb aria-hidden="true" />
          {tip}
        </p>

        <div className="lsx__foot">
          <span className="lsx__eta">
            {/* A first build is usually about five minutes but can run to twenty. */}
            {elapsed <= total ? `About ${left} min left` : firstBoot ? "Taking longer than usual · The first time can take 20 minutes" : "Almost there · Running the last checks"}
            <em>{Math.round(pct)}%</em>
          </span>
          <button type="button" className="lsx__hide" onClick={() => setHidden(true)}>
            <X aria-hidden="true" /> Keep reading while it builds
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
