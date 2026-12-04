// Per-tab banner identity. Every section in a week shares the week's graded
// hero photo, but each tab gets its own topic glyph, accent tint and photo
// crop, so no two tabs in a week wear the same banner. The glyph is chosen by
// the tab's topic where the label names one, and otherwise cycles by a stable
// hash of the label; the accent and crop come from that same hash, so a tab's
// identity is deterministic and never shifts between visits.
import { type ReactNode } from "react";

export type GlyphId =
  | "compass" | "lock" | "key" | "hash" | "server" | "shield" | "radar"
  | "network" | "handshake" | "ports" | "terminal" | "target" | "idbadge" | "alert" | "waveform";

export interface BannerIdentity {
  glyph: GlyphId;
  /** object-position / background-position for the hero photo crop. */
  position: string;
  /** A brand-adjacent accent, used for the glyph and kicker on this tab. */
  accent: string;
}

// All close cousins of the house violet, so the week still reads as one brand.
const ACCENTS = ["#9a8cff", "#8ea2ff", "#b58cff", "#8cd4ff", "#a9b4ff"];
const POSITIONS = ["center", "22% center", "78% center", "center 28%", "center 72%"];
const CYCLE: GlyphId[] = ["network", "radar", "waveform", "hash", "server", "terminal"];

// Topic keywords, most specific first, mapped to a glyph.
const TOPIC: [RegExp, GlyphId][] = [
  [/overview|where you|roadmap/i, "compass"],
  [/handshake|three.?way/i, "handshake"],
  [/port/i, "ports"],
  [/broken access|access control|authoriz/i, "shield"],
  [/authentic/i, "idbadge"],
  [/tcp|ip address|subnet|addressing|protocol|network|tls|ssl/i, "network"],
  [/confidential|password|encrypt|encod/i, "lock"],
  [/key/i, "key"],
  [/hash|integrit/i, "hash"],
  [/availab|server|baseline|threshold/i, "server"],
  [/vulnerab/i, "shield"],
  [/threat|detection|kill.?chain|radar|monitor/i, "radar"],
  [/risk|outlier|alert/i, "alert"],
  [/tool|terminal|command|powershell|cli/i, "terminal"],
  [/connect|how it all/i, "network"],
  [/challenge|mission|ctf|incident|ticket|review|queue/i, "target"],
  [/lab|desk|director/i, "server"],
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function bannerIdentity(entrySlug: string, label: string): BannerIdentity {
  const glyph = TOPIC.find(([re]) => re.test(label))?.[1] ?? CYCLE[hash(label) % CYCLE.length];
  const h = hash(`${entrySlug}/${label}`);
  return {
    glyph,
    position: POSITIONS[h % POSITIONS.length],
    accent: ACCENTS[Math.floor(h / 7) % ACCENTS.length],
  };
}

// The marks. Drawn in a 0..100 box, stroke in currentColor, round joins, no
// fill, so they read as a clean line watermark at any size.
const PATHS: Record<GlyphId, ReactNode> = {
  compass: (
    <>
      <circle cx="50" cy="50" r="34" />
      <polygon points="50,22 57,50 50,78 43,50" />
    </>
  ),
  lock: (
    <>
      <rect x="30" y="46" width="40" height="34" rx="4" />
      <path d="M38 46 V38 a12 12 0 0 1 24 0 V46" />
      <circle cx="50" cy="61" r="4" />
    </>
  ),
  key: (
    <>
      <circle cx="37" cy="40" r="13" />
      <path d="M46 49 L78 81" />
      <path d="M66 69 L74 61" />
      <path d="M58 61 L65 54" />
    </>
  ),
  hash: (
    <>
      <path d="M42 26 V74 M58 26 V74 M28 42 H72 M28 58 H72" />
    </>
  ),
  server: (
    <>
      <rect x="24" y="26" width="52" height="16" rx="3" />
      <rect x="24" y="46" width="52" height="16" rx="3" />
      <rect x="24" y="66" width="52" height="12" rx="3" />
      <circle cx="33" cy="34" r="2" />
      <circle cx="33" cy="54" r="2" />
    </>
  ),
  shield: (
    <>
      <path d="M50 20 L78 32 V52 C78 70 50 82 50 82 C50 82 22 70 22 52 V32 Z" />
      <path d="M40 50 L48 58 L62 42" />
    </>
  ),
  radar: (
    <>
      <circle cx="50" cy="50" r="14" />
      <circle cx="50" cy="50" r="26" />
      <circle cx="50" cy="50" r="36" />
      <path d="M50 50 L84 34" />
    </>
  ),
  network: (
    <>
      <path d="M31 35 L71 29 M71 29 L60 67 M60 67 L34 69 M34 69 L31 35 M31 35 L60 67" />
      <circle cx="31" cy="35" r="5" />
      <circle cx="71" cy="29" r="5" />
      <circle cx="60" cy="67" r="5" />
      <circle cx="34" cy="69" r="5" />
    </>
  ),
  handshake: (
    <>
      <path d="M26 36 H70 M62 30 L70 36 L62 42" />
      <path d="M74 50 H30 M38 44 L30 50 L38 56" />
      <path d="M26 64 H70 M62 58 L70 64 L62 70" />
    </>
  ),
  ports: (
    <>
      <path d="M26 44 H74" />
      <rect x="26" y="50" width="10" height="20" rx="2" />
      <rect x="40" y="50" width="10" height="20" rx="2" />
      <rect x="54" y="50" width="10" height="20" rx="2" />
      <rect x="68" y="50" width="6" height="20" rx="2" />
    </>
  ),
  terminal: (
    <>
      <rect x="20" y="28" width="60" height="44" rx="4" />
      <path d="M30 44 L38 52 L30 60" />
      <path d="M46 60 H62" />
    </>
  ),
  target: (
    <>
      <circle cx="50" cy="50" r="12" />
      <circle cx="50" cy="50" r="26" />
      <path d="M50 10 V26 M50 74 V90 M10 50 H26 M74 50 H90" />
    </>
  ),
  idbadge: (
    <>
      <rect x="26" y="24" width="48" height="52" rx="5" />
      <circle cx="50" cy="44" r="8" />
      <path d="M37 66 a13 13 0 0 1 26 0" />
    </>
  ),
  alert: (
    <>
      <path d="M50 24 L80 76 H20 Z" />
      <path d="M50 44 V60" />
      <circle cx="50" cy="68" r="1.6" />
    </>
  ),
  // Reached only through the CYCLE fallback, for tabs whose label names no topic.
  waveform: <path d="M22 50 L34 36 L44 64 L54 32 L64 60 L76 46" />,
};

/** The topic mark for a tab, as a line SVG meant to sit as a faint watermark. */
export function BannerGlyph({ id, className }: { id: GlyphId; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[id]}
    </svg>
  );
}
