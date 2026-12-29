import type { RoleId } from "@/lib/academy-certs";
import type { ProofGroup, Track, WorkItem } from "@/lib/academy-proof";

// Track helpers shared by the server (resume builder) and the client (portfolio
// page toggle). Kept out of academy-proof so the client does not pull its large
// work-item catalog into the bundle. The role and label maps mirror the ones in
// academy-proof; keep them in step.
export const TRACK_OF_ROLE: Record<RoleId, Track> = {
  "help-desk": "help",
  sysadmin: "sys",
  "soc-analyst": "soc",
  "cyber-analyst": "soc",
  "ir-analyst": "soc",
};

export const TRACK_NAME: Record<Track, string> = { soc: "SOC Analyst", help: "Help Desk", sys: "Sysadmin" };

// Which skill areas belong to which track, so a portfolio shows the work that
// fits the role, not every item re-voiced. A foundational task can fit more than
// one track, which is how shared work lands in both portfolios.
export const GROUP_TRACKS: Record<ProofGroup, Track[]> = {
  "Identity and Access Management (IAM)": ["help", "sys"],
  "Systems Administration": ["help", "sys"],
  "Security Monitoring": ["soc"],
  "Incident Response": ["soc"],
  "Networking and Infrastructure": ["soc", "sys"],
  "Data Integrity and Cryptography": ["soc", "help", "sys"],
};

// An item belongs to a track if it was earned there (SOC Center work is SOC,
// home-lab work is the help-desk/sysadmin foundation) or if its skill area fits
// that track. So SOC Center cases stay in the SOC portfolio, lab hardening shows
// in Help Desk, and a security-monitoring lab task appears in both.
export function itemInTrack(item: Pick<WorkItem, "from" | "group">, track: Track): boolean {
  const earned: Track = item.from === "Live shift" ? "soc" : "help";
  return earned === track || (GROUP_TRACKS[item.group]?.includes(track) ?? true);
}

/** The distinct tracks a student targets, each with a role to render as and a label. */
export function trackChoicesFor(roles: RoleId[]): { track: Track; roleId: RoleId; label: string }[] {
  const seen = new Map<Track, RoleId>();
  for (const r of roles) {
    const t = TRACK_OF_ROLE[r];
    if (t && !seen.has(t)) seen.set(t, r);
  }
  return [...seen.entries()].map(([track, roleId]) => ({ track, roleId, label: TRACK_NAME[track] }));
}
