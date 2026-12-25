"use client";

// An interactive diagram of the seven kill-chain stages, for the Phase 2
// lessons (each week is one stage). Click a stage to read what the attacker
// does there and, the teaching point, how little of it reaches your logs.
// `at` is the stage this week sits on. Content is comma-free to match the
// interactive-section copy style.

import { useState } from "react";
import { Anchor, Eye, EyeOff, Hammer, Radio, Search, Send, Target, Zap, type LucideIcon } from "lucide-react";
import "./kill-chain-map.css";

type Stage = { name: string; short: string; Icon: LucideIcon; does: string; hidden: string; seen: string };

const STAGES: Stage[] = [
  {
    name: "Reconnaissance", short: "Recon", Icon: Search,
    does: "Research staff addresses and the firm's software from public sources.",
    hidden: "Passive reading of LinkedIn public DNS records and old breach dumps never touches a PurveX system.",
    seen: "Active probing shows up as failed sign-ins against names that do not exist (event 4625).",
  },
  {
    name: "Weaponization", short: "Weaponize", Icon: Hammer,
    does: "Build the lure: a malicious document or installer tied to the research.",
    hidden: "The file is built on the attacker's own machine with nothing sent yet.",
    seen: "Almost nothing here. Threat intel on the file type and the infrastructure is the early warning.",
  },
  {
    name: "Delivery", short: "Deliver", Icon: Send,
    does: "Send the lure to a real inbox by email or link.",
    hidden: "The sending infrastructure and the draft itself.",
    seen: "The inbound mail its attachment and the first click land in mail and proxy logs.",
  },
  {
    name: "Exploitation", short: "Exploit", Icon: Zap,
    does: "The lure runs and the first attacker code executes.",
    hidden: "The exploit logic inside the file.",
    seen: "A process starting from a document and its child commands (Sysmon 1 event 4688).",
  },
  {
    name: "Installation", short: "Persist", Icon: Anchor,
    does: "Plant a foothold that survives a reboot.",
    hidden: "Very little. Persistence has to be written down somewhere on the host.",
    seen: "New run keys services or scheduled tasks (events 4697 and 4698 Sysmon 13).",
  },
  {
    name: "Command and Control", short: "C2", Icon: Radio,
    does: "The foothold calls home for orders on a quiet channel.",
    hidden: "The operator's server and the orders it sends.",
    seen: "Repeated beacons to one domain on a fixed interval across DNS and proxy logs.",
  },
  {
    name: "Actions on Objectives", short: "Actions", Icon: Target,
    does: "Collect and steal what they came for.",
    hidden: "What they do with the data once it has left the network.",
    seen: "Directory reads (event 4662) large archives and an outbound transfer.",
  },
];

export function KillChainMap({ at = 0 }: { at?: number }) {
  const here = Math.max(0, Math.min(at, STAGES.length - 1));
  const [sel, setSel] = useState(here);
  const s = STAGES[sel] ?? STAGES[0];
  return (
    <div className="kcm">
      <ol className="kcm__track" aria-label="The seven kill-chain stages">
        {STAGES.map((st, i) => {
          const state = i === here ? "here" : i < here ? "past" : "next";
          return (
            <li key={st.name}>
              <button
                type="button"
                className={`kcm__stage kcm__stage--${state}${i === sel ? " is-sel" : ""}`}
                aria-pressed={i === sel}
                onClick={() => setSel(i)}
              >
                <span className="kcm__ic"><st.Icon size={16} aria-hidden /></span>
                <span className="kcm__nm">{st.short}</span>
                <span className="kcm__no">{String(i + 1).padStart(2, "0")}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="kcm__detail" aria-live="polite">
        <p className="kcm__kicker">Stage {sel + 1} of 7{sel === here ? " · this week" : ""}</p>
        <h3 className="kcm__name">{s.name}</h3>
        <p className="kcm__does">{s.does}</p>
        <div className="kcm__split">
          <div className="kcm__lane kcm__lane--hidden">
            <span className="kcm__lane-h"><EyeOff size={14} aria-hidden /> Where you will never see it</span>
            <p>{s.hidden}</p>
          </div>
          <div className="kcm__lane kcm__lane--seen">
            <span className="kcm__lane-h"><Eye size={14} aria-hidden /> What reaches your logs</span>
            <p>{s.seen}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
