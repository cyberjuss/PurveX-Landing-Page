import "server-only";
import { CERT_IDS, CERTS, roleLabel, type RoleId, type StudentProfile } from "@/lib/academy-certs";
import { buildSkills, buildWorkItems, TRACK_FOR_ROLE, type Track, type WorkItem } from "@/lib/academy-proof";
import { listClips } from "@/lib/academy-clips";
import { competencyBadges, OPEN_COMPETENCIES, type CompetencyBadge } from "@/lib/academy-competencies";
import { jobProgress } from "@/lib/academy-drills";
import { currentRank } from "@/lib/academy-badges";
import { summarize, SKILLS, type Results } from "@/lib/academy-score";
import { CHALLENGE_LABELS, MISSION_CATALOG } from "@/lib/academy-missions";
import { listShots, loadProofSettings, type ProofSettings, type ProofShot } from "@/lib/academy-proof-store";
import { loadDrills, loadLabState, loadProfile, loadProgress } from "@/lib/academy-store";

export type ProofData = {
  items: WorkItem[];
  skills: { group: string; items: string[] }[];
  role: RoleId | null;
  roleName: string | null;
  /** Every target role the student picked in Goals, first one first. */
  roles: RoleId[];
  /** Every target role the student picked in Goals. */
  roleNames: string[];
  /** Certifications worth showing an employer: earned, or being studied for. */
  certs: { name: string; status: string }[];
  track: Track;
  lastLabCheck: string | null;
  settings: ProofSettings | null;
  shots: ProofShot[];
  /** Verified challenge recordings, live on the profile. No storage paths: the page links through /p/<slug>/clip/<id>. */
  clips: ProofClip[];
  /** The core job skills, rated from the same task status the work items come from. */
  competencies: CompetencyBadge[];
  /** The rank badge an employer sees, from Help Desk Analyst up. Trainee is not worth showing. */
  rank: { id: string; title: string } | null;
  /** At or above the Ready bar, which adds the gold rim. */
  ready: boolean;
};

export type ProofClip = { id: string; title: string; skill: string | null; task: string | null; durationSec: number; solvedAt: string | null; recordedAt: string | null; hasPoster: boolean };

// A clip is titled by the exact ticket it recorded, not the broad challenge.
// The clip's solve time is one of the student's own solves, so it maps back to
// the mission that earned it; the challenge label is the fallback.
// A clip carries the exact ticket it recorded and the skill that ticket proves.
// solved_at is a timestamptz and comes back in a different string shape than the
// ISO 'at' stored in results, so match on the instant, not the text.
function clipMeta(results: Results, challenge: string, solvedAt: string | null): { title: string; skill: string | null; task: string | null } {
  const target = solvedAt ? Date.parse(solvedAt) : NaN;
  if (!Number.isNaN(target)) {
    const id = Object.keys(results).find((k) => {
      const r = results[k];
      return MISSION_CATALOG[k]?.challenge === challenge && r?.solved && r?.at && Date.parse(r.at) === target;
    });
    const m = id ? MISSION_CATALOG[id] : null;
    if (m?.title) return { title: m.title, skill: SKILLS[m.skill]?.label ?? null, task: m.prompt ?? null };
  }
  return { title: CHALLENGE_LABELS[challenge as keyof typeof CHALLENGE_LABELS], skill: null, task: null };
}

/** Everything the profile shows, read fresh from the student's own records. */
export async function loadProofData(userId: string): Promise<ProofData> {
  const [results, drills, lab, profile, settings, shots, clips] = await Promise.all([
    loadProgress(userId),
    loadDrills(userId),
    loadLabState(userId),
    loadProfile(userId),
    loadProofSettings(userId),
    listShots(userId),
    listClips(userId, true),
  ]);
  const items = buildWorkItems(results, drills);
  const jobRows = jobProgress(drills, results, lab?.snapshot).map((j) => ({ id: j.id, status: j.status }));
  // A confirmed portfolio item proves its task even when the task is not one the daily drill tracks.
  for (const it of items) if (!jobRows.some((j) => j.id === it.job)) jobRows.push({ id: it.job, status: "proven" as const });
  // A competency can also be built from Phase 2 typed missions, not just home-lab
  // jobs -- solved counts as proven, an attempted-but-unsolved ticket as practiced.
  for (const id of new Set(OPEN_COMPETENCIES.flatMap((c) => c.jobs))) {
    if (!(id in MISSION_CATALOG) || jobRows.some((j) => j.id === id)) continue;
    const r = results[id];
    if (r?.solved) jobRows.push({ id, status: "proven" });
    else if (r) jobRows.push({ id, status: "practiced" });
  }
  const competencies = competencyBadges(jobRows);
  const role = profile?.roles[0] ?? null;
  return {
    items,
    skills: buildSkills(items, Boolean(lab), drills.some((d) => d.mode === "ctf"), results),
    role,
    roleName: role ? roleLabel(role) : null,
    roles: profile?.roles ?? [],
    roleNames: (profile?.roles ?? []).map(roleLabel),
    certs: certLines(profile),
    track: role ? TRACK_FOR_ROLE[role] : "soc",
    lastLabCheck: lab?.uploadedAt ?? null,
    settings,
    shots,
    competencies,
    rank: rankShown(results),
    ready: summarize(results).level === "ready",
    clips: clips.map((c) => {
      const meta = clipMeta(results, c.challenge, c.solvedAt);
      return { id: c.id, title: meta.title, skill: meta.skill, task: meta.task, durationSec: c.durationSec, solvedAt: c.solvedAt, recordedAt: c.recordedAt, hasPoster: Boolean(c.posterPath) };
    }),
  };
}

function rankShown(results: Parameters<typeof currentRank>[0]): ProofData["rank"] {
  const r = currentRank(results);
  return r && r.id !== "trainee" ? { id: r.id, title: r.title } : null;
}

/** Why the profile cannot be shared yet. Empty means it can. */
export function shareBlockers(items: WorkItem[]): string[] {
  const out: string[] = [];
  if (!items.length) out.push("Finish a lab task or Ticket Queue ticket first. The portfolio shows confirmed lab work.");
  return out;
}

/** "Certified", "Exam booked Nov 18" or "Studying now", from the student's Goals. */
function certLines(profile: StudentProfile | null): { name: string; status: string }[] {
  if (!profile) return [];
  const out: { name: string; status: string }[] = [];
  for (const id of CERT_IDS) {
    const g = profile.certs[id];
    if (g.status === "earned") {
      const on = g.earnedDate ? new Date(`${g.earnedDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : null;
      out.push({ name: CERTS[id].full, status: on ? `Certified · ${on}` : "Certified" });
    }
    else if (g.status === "studying") {
      const booked = g.examDate ? new Date(`${g.examDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : null;
      out.push({ name: CERTS[id].full, status: booked ? `Exam booked ${booked}` : "Studying now" });
    }
  }
  return out;
}
