"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { Database, Globe, Loader2, Lock, Monitor, Network, RotateCcw, X, type LucideIcon } from "lucide-react";
import { academyFetch } from "@/lib/academy-client";
import "./pod-map.css";

// The analyst's own environment, drawn as an interactive AWS architecture map:
// their two assets (the AD domain controller and the Ubuntu box) sitting inside
// the real network the range builds around them -- the VPC, the public subnet,
// the security group that isolates their pod, and the internet gateway. The two
// machines and their live detail (IP, DNS, host firewall) come from the pod's
// own snapshot; the AWS network pieces are constant across every pod and come
// from the range's Terraform (lab-environment/hosted/terraform/main.tf).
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

// ---- canvas + geometry -----------------------------------------------------
// Width is fixed; height is measured from the rendered node, so a wire runs
// centre to centre and is trimmed to the real border whatever the text wraps to.
const CW = 800;
const CH = 500;
const NODE_W = 172;
const NODE_H = 88; // fallback until measured

type Tone = "accent" | "good" | "muted";
type FlowId = "internal" | "egress" | "isolation";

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

type EdgeDef = { a: string; b: string; flow: FlowId; bi?: boolean; dashed?: boolean };

const FLOWS: { id: FlowId; label: string; color: string }[] = [
  { id: "internal", label: "Inside the pod", color: "var(--pm-good)" },
  { id: "egress", label: "Out to the internet", color: "var(--pm-egress)" },
  { id: "isolation", label: "Isolation", color: "var(--pm-accent)" },
];
const FLOW_COLOR: Record<FlowId, string> = {
  internal: "var(--pm-good)",
  egress: "var(--pm-egress)",
  isolation: "var(--pm-accent)",
};

// Nested AWS network layers, drawn as labelled backdrops the nodes sit inside.
const ZONES: { label: string; x: number; y: number; w: number; h: number; tone: "vpc" | "subnet" | "pod" }[] = [
  { label: "VPC casefile-labs · 10.60.0.0/16", x: 30, y: 96, w: 740, h: 390, tone: "vpc" },
  { label: "Public subnet · 10.60.1.0/24", x: 60, y: 210, w: 680, h: 266, tone: "subnet" },
  { label: "Your pod · one security group", x: 84, y: 280, w: 420, h: 178, tone: "pod" },
];

const DEFAULT_POS: Record<string, { x: number; y: number }> = {
  internet: { x: (CW - NODE_W) / 2, y: 8 },
  igw: { x: (CW - NODE_W) / 2, y: 120 },
  dc: { x: 100, y: 330 },
  web01: { x: 316, y: 330 },
  sg: { x: 524, y: 350 },
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function borderPoint(cx: number, cy: number, hh: number, tx: number, ty: number) {
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const hw = NODE_W / 2;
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

  const list: NodeDef[] = [
    {
      id: "internet",
      name: "The internet",
      kind: "Outside AWS",
      Icon: Globe,
      tone: "muted",
      facts: ["Where updates and the sync back to Range come from", "Nothing out here can start a connection in"],
      why: "Your machines call out for updates and to save your work. The internet never calls in because no rule allows it.",
      ports: ["80", "443"],
      flows: ["egress"],
    },
    {
      id: "igw",
      name: "Internet gateway",
      kind: "VPC edge",
      Icon: Network,
      tone: "good",
      facts: ["The VPC's one door to the internet", "A default route (0.0.0.0/0) points here", "Lets the subnet reach out with no NAT needed"],
      why: "Public addresses let your pod pull updates directly. Nothing on the internet can open a connection back: no rule names the internet as an inbound source.",
      ports: [],
      flows: ["egress"],
    },
    {
      id: "sg",
      name: "Pod security group",
      kind: "Network firewall · AWS",
      Icon: Lock,
      tone: "good",
      facts: [
        "One group per student claimed when the pod is built",
        "Self rule covers your two machines on every port",
        "From the gateway: 3389 and 22 only",
        "Egress allows 80 and 443 to the web plus self",
      ],
      why: "A security group is default-deny and your pod names only itself and the gateway. Another student's lab has no route to yours even in the same subnet.",
      ports: [],
      flows: ["isolation"],
    },
  ];

  if (dc) {
    list.push({
      id: "dc",
      name: dc.label,
      kind: "Asset · domain controller",
      Icon: Database,
      tone: "accent",
      ip: dc.ip,
      facts: [dc.os, "Runs the purvexfinancial.local domain (AD DS + DNS)", desktop ? "Reaches web01 on every port" : "Your main machine on this network"],
      why: "The heart of the lab: the domain every mission runs against. You are Administrator on it so it is the asset you inventory first.",
      ports: ["RDP 3389"],
      flows: desktop ? ["internal", "egress", "isolation"] : ["egress", "isolation"],
    });
  }
  if (desktop) {
    list.push({
      id: "web01",
      name: desktop.label,
      kind: "Asset · workstation",
      Icon: Monitor,
      tone: "accent",
      ip: desktop.ip,
      facts: [desktop.os, "Not domain-joined yet — joining it is a lab", "Reaches the DC on every port"],
      why: "It boots on its own so the domain join is something you do by hand. A second asset to inventory and watch.",
      ports: ["SSH 22"],
      flows: ["internal", "egress", "isolation"],
    });
  }
  return list;
}

const EDGES: EdgeDef[] = [
  { a: "dc", b: "web01", flow: "internal", bi: true },
  { a: "dc", b: "igw", flow: "egress" },
  { a: "web01", b: "igw", flow: "egress" },
  { a: "igw", b: "internet", flow: "egress" },
  { a: "sg", b: "dc", flow: "isolation", dashed: true },
  { a: "sg", b: "web01", flow: "isolation", dashed: true },
];

function NodeIcon({ Icon, tone }: { Icon: LucideIcon; tone: Tone }) {
  return (
    <span className={`pm__node-ic pm__node-ic--${tone}`} aria-hidden>
      <Icon className="h-4 w-4" />
    </span>
  );
}

export function PodMap({ onClose }: { onClose: () => void }) {
  const { net, error } = useNetwork();
  const panel = useRef<HTMLDivElement>(null);

  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>(() => ({ ...DEFAULT_POS }));
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [flow, setFlow] = useState<FlowId | null>(null);
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});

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

  // Measure the rendered node heights so the wires meet the real borders, and
  // re-measure once the web fonts land (they change the wrap).
  const measure = useCallback(() => {
    setHeights((prev) => {
      const next: Record<string, number> = {};
      let changed = false;
      for (const n of nodes) {
        const el = nodeRefs.current[n.id];
        const h = el ? el.offsetHeight : prev[n.id] ?? NODE_H;
        next[n.id] = h;
        if (prev[n.id] !== h) changed = true;
      }
      return changed || Object.keys(prev).length !== Object.keys(next).length ? next : prev;
    });
  }, [nodes]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);
  useEffect(() => {
    let done = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!done) measure();
      });
    }
    window.addEventListener("resize", measure);
    return () => {
      done = true;
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const hOf = useCallback((id: string) => heights[id] ?? NODE_H, [heights]);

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
  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, id: string) => {
      const d = drag.current;
      if (!d || d.id !== id) return;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
      setPos((p) => ({
        ...p,
        [id]: { x: clamp(d.ox + dx, 0, CW - NODE_W), y: clamp(d.oy + dy, 0, CH - hOf(id)) },
      }));
    },
    [hOf]
  );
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
            <p className="pm__kicker">Hosted lab</p>
            <h2 className="pm__title" id="pm-title">
              The AWS environment
            </h2>
          </div>
          <button type="button" className="pm__x" onClick={onClose} aria-label="Close">
            <X className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </header>

        <p className="pm__intro">
          The two assets you defend and the AWS network built around them. Drag any node to arrange the map. Select one to
          inspect what it is and why it is built that way. Use the path filters to trace how traffic moves.
        </p>

        {error ? (
          <p className="pm__error" role="alert">
            {error}
          </p>
        ) : !net ? (
          <p className="pm__loading">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading the pod network…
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
                <div className="pm__canvas" style={{ width: CW, height: CH }}>
                  {ZONES.map((z) => (
                    <div
                      key={z.label}
                      className={`pm__zone pm__zone--${z.tone}`}
                      style={{ left: z.x, top: z.y, width: z.w, height: z.h }}
                      aria-hidden="true"
                    >
                      <span>{z.label}</span>
                    </div>
                  ))}

                  <svg className="pm__wires" viewBox={`0 0 ${CW} ${CH}`} preserveAspectRatio="none" aria-hidden="true">
                    {edges.map((e, i) => {
                      const a = pos[e.a];
                      const b = pos[e.b];
                      const ha = hOf(e.a);
                      const hb = hOf(e.b);
                      const acx = a.x + NODE_W / 2;
                      const acy = a.y + ha / 2;
                      const bcx = b.x + NODE_W / 2;
                      const bcy = b.y + hb / 2;
                      const pa = borderPoint(acx, acy, ha / 2, bcx, bcy);
                      const pb = borderPoint(bcx, bcy, hb / 2, acx, acy);
                      const color = FLOW_COLOR[e.flow];
                      const on = !flow || flow === e.flow;
                      return (
                        <g key={i} style={{ opacity: on ? 1 : 0.1 }}>
                          {/* faint track */}
                          <line
                            x1={pa.x}
                            y1={pa.y}
                            x2={pb.x}
                            y2={pb.y}
                            style={{ stroke: color }}
                            strokeWidth={1.5}
                            strokeOpacity={e.dashed ? (on ? 0.6 : 0.3) : 0.28}
                            strokeDasharray={e.dashed ? "5 4" : undefined}
                          />
                          {/* traffic flowing toward the arrow; guard (dashed) lines do not flow */}
                          {!e.dashed && (
                            <line
                              className="pm__wire-flow"
                              x1={pa.x}
                              y1={pa.y}
                              x2={pb.x}
                              y2={pb.y}
                              style={{ stroke: color }}
                              strokeWidth={2}
                              strokeOpacity={flow ? (on ? 0.95 : 0) : 0.6}
                            />
                          )}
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
                        ref={(el) => {
                          nodeRefs.current[n.id] = el;
                        }}
                        className={`pm__node pm__node--${n.tone}${sel === n.id ? " is-sel" : ""}${dim ? " is-dim" : ""}`}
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
                        <span className="pm__node-top">
                          <NodeIcon Icon={n.Icon} tone={n.tone} />
                          {n.ip ? <code className="pm__node-ip">{n.ip}</code> : null}
                        </span>
                        <span className="pm__node-nm">{n.name}</span>
                        <span className="pm__node-kd">{n.kind}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <aside className="pm__reader" aria-live="polite">
                <p className="pm__reader-head">Detail</p>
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
                    {selNode.id === "dc" && net.firewall.length > 0 && (
                      <div className="pm__reader-live">
                        <em>Host firewall (on the machine)</em>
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
                  </>
                ) : (
                  <p className="pm__reader-empty">
                    <strong>Select a node</strong> to inspect what it is and why it is built that way. Drag any node to
                    arrange the map. Use the path filters above to trace one route at a time.
                  </p>
                )}
              </aside>
            </div>

            <div className="pm__spec">
              <span>
                <b>Region</b> single AZ
              </span>
              <span>
                <b>VPC</b> 10.60.0.0/16
              </span>
              <span>
                <b>Subnet</b> 10.60.1.0/24
              </span>
              <span>
                <b>Pod</b> 2 machines · 1 security group
              </span>
            </div>

            <dl className="pm__gloss">
              <div>
                <dt>VPC</dt>
                <dd>
                  A private network that exists only for this lab. Nothing outside it can reach the machines unless a
                  rule allows it. Everything on the map above lives inside one.
                </dd>
              </div>
              <div>
                <dt>Public subnet</dt>
                <dd>
                  The slice of the VPC both machines sit in. Public means it has a route out through the internet
                  gateway. It does not mean the internet has a route in.
                </dd>
              </div>
              <div>
                <dt>Security group</dt>
                <dd>
                  The firewall AWS applies at the machine rather than at the edge. It denies everything by default. One
                  group is claimed per pod and it allows your two machines to talk to each other plus 80 and 443 out.
                </dd>
              </div>
              <div>
                <dt>The design</dt>
                <dd>
                  One subnet and one security group per student. Pods share a region and a subnet but no rule lets one
                  pod reach another so your traffic stays yours.
                </dd>
              </div>
            </dl>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
