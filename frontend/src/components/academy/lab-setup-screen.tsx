"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Check, Database, Lightbulb, Network, Server, ShieldCheck, Workflow, X, type LucideIcon } from "lucide-react";
import { useHostedLab, useLabSetupSuppressed } from "./hosted-lab-button";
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
// A resumed pod answers SSM in well under a minute once the agent user can
// actually see it -- the "several minutes" estimate this used to carry came
// from a missing ssm:DescribeInstanceInformation permission that made every
// readiness check fail and look stuck, not from the pod itself being slow.
const RESUME: Step[] = [
  { label: "Waking your server", until: 15, icon: Server },
  { label: "Resuming Windows", until: 35, icon: Workflow },
  { label: "Reconnecting to Range", until: 60, icon: ShieldCheck },
  { label: "Syncing your lab", until: 90, icon: Database },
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
  const suppressed = useLabSetupSuppressed();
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

  if (!starting || hidden || suppressed || !status?.available) return null;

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

  const tip = TIPS[Math.floor(elapsed / TIP_SECONDS) % TIPS.length];
  const step = steps[current].label;

  return createPortal(
    <div className="ls lsx" data-academy-theme={theme} role="status" aria-live="polite">
      {/* One framed card, the side panels' finish: a tinted header band, the
          work in the middle, the way out in a footer band. */}
      <div className="lsx__card">
        <div className="lsx__top">
          <p className="lsx__brand">
            <Image src="/logo.png" alt="" width={22} height={22} priority />
            <span>PurveX</span>
            <b>Range</b>
          </p>
          <span className="lsx__live">
            <i aria-hidden="true" /> {firstBoot ? "First build" : "Waking up"}
          </span>
        </div>

        <div className="lsx__body">
        <div className="lsx__head">
          <h1 className="lsx__title">{firstBoot ? "Building your lab" : "Starting your lab"}</h1>
          <p className="lsx__sub">PurveX Financial · purvexfinancial.local</p>
        </div>

        <div className="lsx__progress">
          <div
            className="lsx__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
            aria-label="Setup progress"
          >
            <i style={{ width: `${pct}%` }} />
          </div>
          <p className="lsx__now">
            <i aria-hidden="true" />
            <span>{step}</span>
            <em>{Math.round(pct)}%</em>
          </p>
        </div>

        {/* Every step at a glance: done, running, still to come. */}
        <ol className="lsx__steps" style={{ ["--n" as string]: steps.length }}>
          {steps.map((s, i) => {
            const Icon = i < current ? Check : s.icon;
            return (
              <li key={s.label} className={i < current ? "is-done" : i === current ? "is-now" : undefined}>
                <Icon aria-hidden="true" />
                <span>{s.label}</span>
              </li>
            );
          })}
        </ol>

        <p className="lsx__tip" key={tip}>
          <Lightbulb aria-hidden="true" />
          <span>
            <small>Desk habit</small>
            {tip}
          </span>
        </p>
        </div>

        <div className="lsx__foot">
          <span className="lsx__eta">
            {/* A first build is usually about five minutes but can run to twenty. */}
            {elapsed <= total ? `About ${left} min left` : firstBoot ? "Taking longer than usual · The first time can take 20 minutes" : "Taking longer than usual · Still waking up"}
          </span>
          <button type="button" className="lsx__hide" aria-label="Hide and keep reading while the lab builds" onClick={() => setHidden(true)}>
            <X aria-hidden="true" /> Hide
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
