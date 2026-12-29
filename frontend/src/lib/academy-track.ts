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

// An item belongs to a track when its skill area fits that track. SOC Center
// work lives in Security Monitoring and Incident Response, lab work in IAM and
// Systems Administration, and shared areas (networking, cryptography) fit both.
// The toggle is Help Desk or SOC Analyst only, so sysadmin-fit work sits under
// Help Desk alongside its own.
export function itemInTrack(item: Pick<WorkItem, "group">, track: Track): boolean {
  const fit = GROUP_TRACKS[item.group] ?? ["soc", "help", "sys"];
  if (track === "help") return fit.includes("help") || fit.includes("sys");
  return fit.includes(track);
}

/**
 * The portfolio tracks a student can show, by the work they have done. A strictly
 * SOC skill area (Security Monitoring, Incident Response) unlocks SOC Analyst; a
 * foundation area with no SOC (IAM, Systems Administration) unlocks Help Desk. The
 * toggle shows only when they have both, the real "render it either way" case.
 */
export function trackChoicesForItems(items: Pick<WorkItem, "group">[]): { track: Track; label: string }[] {
  const hasSoc = items.some((it) => {
    const fit = GROUP_TRACKS[it.group];
    return fit?.length === 1 && fit[0] === "soc";
  });
  const hasHelp = items.some((it) => {
    const fit = GROUP_TRACKS[it.group];
    return fit !== undefined && !fit.includes("soc");
  });
  const out: { track: Track; label: string }[] = [];
  if (hasHelp) out.push({ track: "help", label: TRACK_NAME.help });
  if (hasSoc) out.push({ track: "soc", label: TRACK_NAME.soc });
  return out;
}

/**
 * The portfolio tracks a student targets. The toggle is Help Desk or SOC Analyst
 * only, so a sysadmin goal folds into Help Desk. Each choice carries a role to
 * render as, preferring a role whose own track matches the bucket.
 */
export function trackChoicesFor(roles: RoleId[]): { track: Track; roleId: RoleId; label: string }[] {
  const seen = new Map<Track, RoleId>();
  for (const r of roles) {
    const raw = TRACK_OF_ROLE[r];
    if (!raw) continue;
    const track: Track = raw === "sys" ? "help" : raw;
    const existing = seen.get(track);
    // Prefer a help-desk role over a sysadmin one so the "Help Desk" voice matches the label.
    if (!existing || (raw === track && TRACK_OF_ROLE[existing] !== track)) seen.set(track, r);
  }
  return [...seen.entries()].map(([track, roleId]) => ({ track, roleId, label: TRACK_NAME[track] }));
}
