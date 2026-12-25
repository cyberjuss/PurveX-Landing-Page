"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Database, Globe, Loader2, Monitor, RotateCcw, ShieldCheck, X, type LucideIcon } from "lucide-react";
import { academyFetch } from "@/lib/academy-client";
import "./pod-map.css";

// The pod's own network, read from the lab's live snapshot rather than drawn
// from memory -- same data the "confirm the map" challenge has the student pull
// by hand, surfaced here as a diagram they can move around and poke at. It is an
// orientation aid for a lab they have not opened yet, a surface-level version of
// the full AWS architecture map: only the four things a student actually touches
// (the internet, the firewall it has to cross, and their two machines), not the
// gateway, IAM and SSM plumbing underneath.
type Node = { role: "dc" | "desktop"; label: string; os: string; ip: string | null };
type Dns = { name: string; ip: string };
type Rule = { name: string; enabled: boolean; direction: string; action: string; localPort: string; remoteAddress: string };
type Network = { nodes: Node[]; dns: Dns[]; firewall: Rule[] };

function useNetwork() {
  const [net, setNet] = useState<Network | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    academyFetch("/academy/api/hosted-lab/network")
      .then((r) => r.json())
      .then((d: Network & { error?: string }) => {
        if (!alive) return;
        if (d.error) setError(d.error);
        else setNet(d);
      })
      .catch(() => {
        if (alive) setError("Could not reach the labs · Try again in a minute");
      });
    return () => {
      alive = false;
    };
  }, []);
  return { net, error };
}

// ---- canvas + node geometry ------------------------------------------------
// Node size is fixed so the wire maths needs no DOM measurement: a line runs
// centre to centre and is trimmed to each node's border, the same way the full
// architecture map draws it.
const CW = 600;
const CH = 360;
const NODE_W = 156;
const NODE_H = 82;

type Tone = "accent" | "good" | "muted";
type FlowId = "internal" | "egress";

type NodeDef = {
  id: string;
  name: string;
  kind: string;
  Icon: LucideIcon;
  tone: Tone;
  ip?: string | null;
  facts: string[];
  why: string;
  ports: string[];
  flows: FlowId[];
};

type EdgeDef = { a: string; b: string; label: string; flow: FlowId; bi?: boolean };

const FLOWS: { id: FlowId; label: string; color: string }[] = [
  { id: "internal", label: "Inside your lab", color: "var(--pm-good)" },
  { id: "egress", label: "Out to the internet", color: "var(--pm-egress)" },
];
const FLOW_COLOR: Record<FlowId, string> = { internal: "var(--pm-good)", egress: "var(--pm-egress)" };

const DEFAULT_POS: Record<string, { x: number; y: number }> = {
  internet: { x: (CW - NODE_W) / 2, y: 6 },
  firewall: { x: (CW - NODE_W) / 2, y: 138 },
  dc: { x: 34, y: 270 },
  web01: { x: CW - NODE_W - 34, y: 270 },
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function borderPoint(cx: number, cy: number, tx: number, ty: number) {
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const hw = NODE_W / 2;
  const hh = NODE_H / 2;
  const t = Math.min(
    Math.abs(dx) > 1e-3 ? hw / Math.abs(dx) : Infinity,
    Math.abs(dy) > 1e-3 ? hh / Math.abs(dy) : Infinity
  );
  return { x: cx + dx * t, y: cy + dy * t };
}

function arrowPoints(px: number, py: number, fromx: number, fromy: number) {
  const ang = Math.atan2(py - fromy, px - fromx);
  const s = 7;
  return [
    `${px},${py}`,
    `${px - s * Math.cos(ang - 0.42)},${py - s * Math.sin(ang - 0.42)}`,
    `${px - s * Math.cos(ang + 0.42)},${py - s * Math.sin(ang + 0.42)}`,
  ].join(" ");
}

function buildNodes(net: Network): NodeDef[] {
  const dc = net.nodes.find((n) => n.role === "dc");
  const desktop = net.nodes.find((n) => n.role === "desktop");
  const ruleCount = net.firewall.length;

  const list: NodeDef[] = [
    {
      id: "internet",
      name: "The internet",
      kind: "Outside your lab",
      Icon: Globe,
      tone: "muted",
      facts: [
        "Where updates and the sync back to Range come from",
        "Nothing out here can start a connection to you",
      ],
      why: "Your machines call out for updates and to save your work. The internet never calls in, because no rule lets it.",
      ports: ["80", "443"],
      flows: ["egress"],
    },
    {
      id: "firewall",
      name: "Firewall",
      kind: ruleCount > 0 ? `Boundary · ${ruleCount} rule${ruleCount === 1 ? "" : "s"}` : "The boundary",
      Icon: ShieldCheck,
      tone: "good",
      facts: [
        "Everything in or out of your lab crosses here",
        "By default nothing gets in uninvited",
      ],
      why: "Your machine decides what is allowed across. Outbound to the web on 80 and 443 is open; inbound from the internet is not.",
      ports: [],
      flows: ["egress"],
    },
  ];

  if (dc) {
    list.push({
      id: "dc",
      name: dc.label,
      kind: "Domain controller",
      Icon: Database,
      tone: "accent",
      ip: dc.ip,
      facts: [dc.os, "Runs the purvexfinancial.local domain", desktop ? "Reaches web01 on every port" : "Your main machine on this network"],
      why: "The heart of the lab: the domain every mission runs against. You are Administrator on it.",
      ports: ["RDP 3389"],
      flows: desktop ? ["internal", "egress"] : ["egress"],
    });
  }
  if (desktop) {
    list.push({
      id: "web01",
      name: desktop.label,
      kind: "Workstation",
      Icon: Monitor,
      tone: "accent",
      ip: desktop.ip,
      facts: [desktop.os, "Not domain-joined yet — joining it is a lab", "Reaches the DC on every port"],
      why: "It boots on its own, so the domain join is something you do by hand, with the tools already installed.",
      ports: ["SSH 22"],
      flows: ["internal", "egress"],
    });
  }
  return list;
}

const EDGES: EdgeDef[] = [
  { a: "dc", b: "web01", label: "every port", flow: "internal", bi: true },
  { a: "dc", b: "firewall", label: "80 / 443", flow: "egress" },
  { a: "web01", b: "firewall", label: "80 / 443", flow: "egress" },
  { a: "firewall", b: "internet", label: "updates · sync", flow: "egress" },
];

function NodeIcon({ Icon, tone }: { Icon: LucideIcon; tone: Tone }) {
  return (
    <span className={`pm__node-ic pm__node-ic--${tone}`} aria-hidden>
      <Icon className="h-[15px] w-[15px]" />
    </span>
  );
}

export function PodMap({ onClose }: { onClose: () => void }) {
  const { net, error } = useNetwork();
  const panel = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>(() => ({ ...DEFAULT_POS }));
  const [sel, setSel] = useState<string | null>(null);
  const [flow, setFlow] = useState<FlowId | null>(null);
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const nodes = useMemo(() => (net ? buildNodes(net) : []), [net]);
  const present = useMemo(() => new Set(nodes.map((n) => n.id)), [nodes]);
  const edges = useMemo(() => EDGES.filter((e) => present.has(e.a) && present.has(e.b)), [present]);

  // Which nodes belong to the active flow (for dimming the rest).
  const lit = useMemo(() => {
    if (!flow) return null;
    const s = new Set<string>();
    edges.forEach((e) => {
      if (e.flow === flow) {
        s.add(e.a);
        s.add(e.b);
      }
    });
    nodes.forEach((n) => {
      if (n.flows.includes(flow)) s.add(n.id);
    });
    return s;
  }, [flow, edges, nodes]);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, id: string) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      drag.current = { id, sx: e.clientX, sy: e.clientY, ox: pos[id].x, oy: pos[id].y, moved: false };
      e.preventDefault();
    },
    [pos]
  );
  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>, id: string) => {
    const d = drag.current;
    if (!d || d.id !== id) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    setPos((p) => ({
      ...p,
      [id]: { x: clamp(d.ox + dx, 0, CW - NODE_W), y: clamp(d.oy + dy, 0, CH - NODE_H) },
    }));
  }, []);
  const onPointerUp = useCallback((id: string) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) setSel((cur) => (cur === id ? null : id));
  }, []);

  const reset = useCallback(() => {
    setPos({ ...DEFAULT_POS });
    setFlow(null);
    setSel(null);
  }, []);

  if (typeof document === "undefined") return null;

  const selNode = nodes.find((n) => n.id === sel) ?? null;

  return createPortal(
    <div className="pm" role="dialog" aria-modal="true" aria-labelledby="pm-title">
      <div className="pm__scrim" onClick={onClose} />
      <div className="pm__panel" ref={panel} tabIndex={-1}>
        <header className="pm__head">
          <div>
            <p className="pm__kicker">Your hosted lab</p>
            <h2 className="pm__title" id="pm-title">
              Your lab environment
            </h2>
          </div>
          <button type="button" className="pm__x" onClick={onClose} aria-label="Close">
            <X className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </header>

        <p className="pm__intro">
          Two machines on a private network only you can reach. Drag the boxes to untangle them, tap one to read what it
          is, and use the chips to light up a path.
        </p>

        {error ? (
          <p className="pm__error" role="alert">
            {error}
          </p>
        ) : !net ? (
          <p className="pm__loading">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading your pod&apos;s network…
          </p>
        ) : (
          <>
            <div className="pm__chips">
              {FLOWS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="pm__chip"
                  style={{ ["--c" as string]: f.color }}
                  aria-pressed={flow === f.id}
                  onClick={() => setFlow((cur) => (cur === f.id ? null : f.id))}
                >
                  <span className="pm__chip-dot" />
                  {f.label}
                </button>
              ))}
              <button type="button" className="pm__chip pm__chip--reset" onClick={reset}>
                <RotateCcw className="h-3 w-3" aria-hidden /> Reset
              </button>
            </div>

            <div className="pm__board">
              <div className={`pm__stage${flow ? " is-filtered" : ""}`}>
                <div className="pm__canvas" ref={canvasRef} style={{ width: CW, height: CH }}>
                  <svg className="pm__wires" viewBox={`0 0 ${CW} ${CH}`} preserveAspectRatio="none" aria-hidden="true">
                    {edges.map((e, i) => {
                      const a = pos[e.a];
                      const b = pos[e.b];
                      const acx = a.x + NODE_W / 2;
                      const acy = a.y + NODE_H / 2;
                      const bcx = b.x + NODE_W / 2;
                      const bcy = b.y + NODE_H / 2;
                      const pa = borderPoint(acx, acy, bcx, bcy);
                      const pb = borderPoint(bcx, bcy, acx, acy);
                      const color = FLOW_COLOR[e.flow];
                      const on = !flow || flow === e.flow;
                      return (
                        <g key={i} style={{ opacity: on ? 1 : 0.1 }}>
                          <line
                            x1={pa.x}
                            y1={pa.y}
                            x2={pb.x}
                            y2={pb.y}
                            style={{ stroke: color }}
                            strokeWidth={on ? 2 : 1.4}
                            strokeOpacity={flow ? (on ? 0.95 : 0.3) : 0.6}
                          />
                          <polygon points={arrowPoints(pb.x, pb.y, pa.x, pa.y)} style={{ fill: color }} />
                          {e.bi && <polygon points={arrowPoints(pa.x, pa.y, pb.x, pb.y)} style={{ fill: color }} />}
                        </g>
                      );
                    })}
                  </svg>

                  {nodes.map((n) => {
                    const p = pos[n.id];
                    const dim = lit ? !lit.has(n.id) : false;
                    return (
                      <div
                        key={n.id}
                        className={`pm__node${sel === n.id ? " is-sel" : ""}${dim ? " is-dim" : ""}`}
                        style={{ left: p.x, top: p.y, width: NODE_W }}
                        role="button"
                        tabIndex={0}
                        aria-pressed={sel === n.id}
                        onPointerDown={(e) => onPointerDown(e, n.id)}
                        onPointerMove={(e) => onPointerMove(e, n.id)}
                        onPointerUp={() => onPointerUp(n.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSel((cur) => (cur === n.id ? null : n.id));
                          }
                        }}
                      >
                        <NodeIcon Icon={n.Icon} tone={n.tone} />
                        <span className="pm__node-nm">{n.name}</span>
                        <span className="pm__node-kd">{n.kind}</span>
                        {n.ip ? <span className="pm__node-ip">{n.ip}</span> : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              <aside className="pm__reader" aria-live="polite">
                {selNode ? (
                  <>
                    <p className="pm__reader-kd">{selNode.kind}</p>
                    <h3 className="pm__reader-nm">{selNode.name}</h3>
                    <ul className="pm__reader-facts">
                      {selNode.facts.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    {selNode.ports.length > 0 && (
                      <div className="pm__reader-ports">
                        {selNode.ports.map((pt) => (
                          <span key={pt} className="pm__port">
                            {pt}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="pm__reader-why">
                      <em>Why it is this way</em>
                      <p>{selNode.why}</p>
                    </div>

                    {selNode.id === "firewall" && net.firewall.length > 0 && (
                      <div className="pm__reader-live">
                        <em>Rules on your machine</em>
                        <ul>
                          {net.firewall.map((f) => (
                            <li key={f.name}>
                              <code>{f.name}</code>
                              <span>
                                {f.direction} · {f.action} · {f.localPort || f.remoteAddress}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {selNode.id === "dc" && net.dns.length > 0 && (
                      <div className="pm__reader-live">
                        <em>Names it answers for</em>
                        <ul>
                          {net.dns.map((d) => (
                            <li key={d.name}>
                              <code>{d.name}</code>
                              <span>{d.ip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="pm__reader-empty">
                    <strong>Tap a box</strong> to see what it is and why it is shaped that way. Drag the boxes to
                    rearrange them, and use the chips above to light up one path at a time.
                  </p>
                )}
              </aside>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
