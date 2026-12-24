"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, X } from "lucide-react";
import { useHostedLab } from "./hosted-lab-button";
import "./lab-setup-screen.css";

// The screen a student sees while their own PurveX Financial environment is
// being built. A real server has to boot, so this says plainly what is
// happening and how far along it is rather than leaving them on a dead button.
// It can be dismissed: the lab keeps building in the background and the lab
// light in the header carries on showing progress.

type Step = { label: string; until: number };
const FIRST_BOOT: Step[] = [
  { label: "Starting your server", until: 45 },
  { label: "Booting your machines", until: 110 },
  { label: "Starting Active Directory", until: 160 },
  { label: "Building PurveX Financial", until: 200 },
];
// A hibernated pod answers SSM in about thirteen to twenty-six seconds, but
// "ready" here means linked -- the lab has posted a fresh snapshot, which
// needs Active Directory and the sync task up too, not just the network
// stack. 32 seconds only ever measured the first part: a live pod was seen
// taking several minutes past that to post its first snapshot after waking,
// which against a 32-second promise reads as hung and invites exactly the
// "stop it and try again" loop this was supposed to prevent.
const RESUME: Step[] = [
  { label: "Waking your server", until: 20 },
  { label: "Resuming Windows", until: 50 },
  { label: "Reconnecting to Range", until: 90 },
  { label: "Syncing your lab", until: 180 },
];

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
  const eta =
    elapsed <= total
      ? `About ${left} min left`
      : firstBoot
        ? "Taking longer than usual · The first time can take 20 minutes"
        : "Taking longer than usual · A resume can run a few minutes";

  // Portaled to <body>. The lesson wrapper animates with a transform, and a
  // transformed ancestor makes position: fixed resolve against it rather than
  // the viewport, which is why this covered part of the page instead of all
  // of it.
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="ls" data-academy-theme={theme} role="status" aria-live="polite">
      <div className="ls__inner">
        <div className="ls__badge" aria-hidden="true">
          <span className="ls__ring" />
          <span className="ls__ring ls__ring--2" />
          <ShieldCheck />
        </div>

        <h1 className="ls__title">{firstBoot ? "Building your lab" : "Starting your lab"}</h1>
        <p className="ls__sub">{steps[current].label}.</p>

        <div className="ls__progress">
          <div
            className="ls__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
            aria-label="Setup progress"
          >
            <i style={{ width: `${pct}%` }} />
          </div>
          <div className="ls__labels">
            <span>{firstBoot ? "Building your lab" : "Waking your lab"}</span>
            <span>{eta}</span>
          </div>
        </div>

        <button type="button" className="ls__hide" aria-label="Hide and keep reading while the lab builds" onClick={() => setHidden(true)}>
          <X aria-hidden="true" /> Hide
        </button>
      </div>
    </div>,
    document.body
  );
}
