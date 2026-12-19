// Readiness score for every "Challenge:" mission chain across the course.
// Results are cached in the browser (localStorage) and saved to the account,
// keyed by the mission's data-id.

import { CHALLENGE_PATHS, MISSION_CATALOG } from "@/lib/academy-missions";
import { isPhaseLocked } from "@/lib/academy-locks";

export type Skill =
  | "accounts"
  | "directory"
  | "troubleshooting"
  | "security"
  | "logs"
  | "access"
  | "risk"
  | "investigation"
  | "triage"
  | "killchain"
  | "attack";

export const SKILLS: Record<Skill, { label: string; advice: string }> = {
  accounts: {
    label: "Accounts and Groups",
    advice: "Read the Member Of tab and count the members before changing a group.",
  },
  directory: {
    label: "Directory Navigation",
    advice: "Know where each object lives: staff and computers under Departments, access groups under AccessLevels, service accounts in their own folder.",
  },
  troubleshooting: {
    label: "Troubleshooting and Verification",
    advice: "Open the account first, and trust what the directory shows over what the caller says.",
  },
  security: {
    label: "Security Response",
    advice: "Read the log before changing anything, contain the problem first, and keep the evidence.",
  },
  logs: {
    label: "Log Analysis",
    advice: "Count the events and line up their times before you name a pattern.",
  },
  access: {
    label: "Access Control",
    advice: "Work out access from every group and both share and NTFS permissions, and remove what grants too much.",
  },
  risk: {
    label: "Risk Triage",
    advice: "Name which CIA property failed, then score likelihood and impact before you rank the fix.",
  },
  investigation: {
    label: "Incident Documentation (5 Ws)",
    advice: "Pull who, what, when, where, and why straight from the evidence before you write the case up.",
  },
  triage: {
    label: "Alert Triage (True/False Positive)",
    advice: "Call true positive or false positive from the evidence you already have, before you escalate.",
  },
  killchain: {
    label: "Kill Chain Staging",
    advice: "Place a finding at the kill chain stage its evidence actually matches, not by how alarming it looks.",
  },
  attack: {
    label: "MITRE ATT&CK Mapping",
    advice: "Name the exact ATT&CK technique ID the evidence matches, not just a description of what happened.",
  },
};

// mission id -> skill. d1 = Operation Day One, tq = Ticket Queue.
export const MISSION_SKILLS: Record<string, Skill> = {
  // Weeks 1 to 4: one challenge each, set in the student's own PurveX lab.
  "w3-01": "troubleshooting",
  "w3-02": "security",
  "w3-03": "security",
  "w3-04": "security",
  "w3-05": "security",
  "w3-06": "troubleshooting",
  "w3-07": "security",
  "w3-08": "security",
  "w3-09": "troubleshooting",
  "w3-10": "risk",
  "w4-06": "logs",
  "w4-01": "access",
  "w4-02": "access",
  "w4-03": "access",
  "w4-04": "access",
  "w4-05": "access",
  "w4-07": "access",
  "w4-08": "access",
  "w4-09": "access",
  "w4-10": "logs",
  "w2-01": "security",
  "w2-02": "security",
  "w2-03": "security",
  "w2-04": "accounts",
  "w2-05": "security",
  "w2-06": "security",
  "w2-07": "accounts",
  "w2-08": "security",
  "w2-09": "risk",
  "w2-10": "logs",
  "w1-01": "security",
  "w1-02": "security",
  "w1-03": "troubleshooting",
  "w1-04": "risk",
  "w1-05": "risk",
  "w1-06": "accounts",
  "w1-07": "accounts",
  "w1-08": "risk",
  "w1-09": "security",
  "w1-10": "risk",
  // Home Lab: A New Hire's First Week, a reading sitting turned into a graded challenge.
  "dk-01": "directory",
  "dk-02": "troubleshooting",
  "dk-03": "troubleshooting",
  "dk-04": "accounts",
  "dk-05": "accounts",
  "dk-06": "directory",
  "dk-07": "troubleshooting",
  "dk-08": "directory",
  "dk-09": "troubleshooting",
  "dk-10": "accounts",
  // Home Lab Week Two: Theo Marsh's transfer, chaining OU, group and a raw
  // security flag together, plus judgment calls and a return audit on Maya.
  "dk-11": "accounts",
  "dk-12": "accounts",
  "dk-13": "troubleshooting",
  "dk-14": "accounts",
  "dk-15": "troubleshooting",
  "dk-16": "troubleshooting",
  "dk-17": "directory",
  "dk-18": "troubleshooting",
  "dk-19": "accounts",
  "dk-20": "accounts",
  // CIA Triad in Practice: the same client-only "Check Yourself" pattern
  // Week 3's Wireshark labs used before they were converted to real
  // ad-mission tickets so they counted toward readiness. Converted here too.
  // CVSS Vulnerability Scoring: same conversion.
  // Hashing and Encryption with CyberChef: same conversion.
  // Password Hashing and Salting: same conversion.
  // Broken Access Control (PortSwigger): had no graded check at all before,
  // relying entirely on the external platform's own completion state.
  // Authentication Log Analysis: same conversion.
  // Linux Privilege Management with sudo: same conversion.
  "d1-01": "accounts",
  "d1-02": "accounts",
  "d1-03": "directory",
  "d1-04": "directory",
  "d1-05": "accounts",
  "d1-06": "accounts",
  "d1-07": "accounts",
  "d1-08": "directory",
  "d1-09": "accounts",
  "d1-10": "directory",
  "tq-01": "accounts",
  "tq-02": "troubleshooting",
  "tq-03": "accounts",
  "tq-04": "troubleshooting",
  "tq-05": "troubleshooting",
  "tq-11": "accounts",
  "tq-12": "security",
  "tq-13": "security",
  "tq-14": "directory",
  "tq-15": "accounts",
  "tq-16": "troubleshooting",
  "tq-17": "security",
  "tq-18": "directory",
  "tq-19": "security",
  // sm-01/02, bt-01/02/03 and th-01 lived in three challenge files (Approved
  // Overnight, Baseline a Team, the lockout threshold) that were pulled from
  // the Phase 2 Challenges page's sections list. Unlisted means unreachable,
  // not just unlinked, so they are dropped here too -- counting a mission no
  // page can show kept readiness from ever reaching 100.
  "zt-01": "security",
  "zt-02": "security",
  "cp-03": "security",
  "cp-04": "security",
  // Week 3's two Wireshark labs: the Check Yourself questions used to be a
  // client-only self-quiz (academy's self-check.ts), never counted toward
  // readiness. Converted to real ad-mission/ad-guess tickets so they do.
  // No "networking" skill exists; "logs" fits closest -- reading a capture
  // to understand what happened is the same move as reading an event log.
  // Write a Detection: a real Suricata rule, written and run against the
  // same scan the last lab only read by hand.
  // Confirm the Map From the Command Line: Map Your Pod's companion lab,
  // reading the domain controller's own listening ports with PowerShell
  // instead of trusting the drag-and-drop diagram alone.
  "nm-01": "security",
  "nm-02": "security",
  "nm-03": "security",
  // soc-mindset's two labs: a real failed sign-in documented with the 5 W's,
  // and the domain controller's own real default firewall posture, read
  // straight from PowerShell instead of a slide.
  "sm2-01": "investigation",
  "sm2-05": "investigation",
  "sm2-02": "investigation",
  "sm2-03": "security",
  "sm2-06": "security",
  "sm2-04": "security",
  // Log Analysis Fundamentals' three labs: one real sign-in correlated across
  // both machines' own logs, PowerShell's own script-block logging turned on
  // and read, and a real Sysmon process tree for behavior-based detection
  // (moved here 2026-12-18 from the removed Malware week, old ids
  // mw2-01/06/07/02, since later weeks already cite it as "Week 2's" hunt.
  // Malware's other labs, mw2-03/05/04, were the EICAR/signature challenge,
  // which was removed with the week and has no replacement).
  "la2-01": "logs",
  "la2-05": "logs",
  "la2-02": "logs",
  "la2-03": "logs",
  "la2-06": "logs",
  "la2-04": "logs",
  "la2-07": "logs",
  "la2-08": "security",
  "la2-09": "logs",
  "la2-10": "security",
  "tq-20": "troubleshooting",
  "tq-21": "security",
  "tq-22": "security",
  "tq-23": "security",
  "tq-24": "security",
  "tq-25": "directory",
  "tq-06": "security",
  "tq-07": "logs",
  "tq-08": "security",
  "tq-09": "security",
  "tq-10": "security",
  // Week 4's effective-access challenge, replacing the old browser-only
  // "Who Can Open This?" widget with a real audit against the lab's own
  // Compliance Users group.
  // The Nightly Settlement Push (hosted-lab Wireshark capture) and The
  // Mirror That Does Not Match (hash, crack, spot reuse). Real graded
  // challenges that were never added here, so finishing them never moved
  // readiness.
  // The Client Data Review: same gap as above, fixed the same way.
  "cd-01": "security",
  "cd-02": "security",
  "cd-03": "security",
  "cd-04": "security",
  "cd-05": "security",
  "cd-06": "security",
  "cd-07": "accounts",
  // Campaign 1, The Credential Campaign: real events read from the lab's
  // own Security log, plus a KQL detection-writing step and a final
  // Kill Chain mapping.
  "sl-01": "logs",
  "sl-02": "logs",
  "sl-03": "logs",
  "cc-11": "logs",
  "cc-12": "security",
  // Campaign 2, The Phishing Chain: a second real intrusion, this one with
  // a real Delivery artifact to hash against VirusTotal and a real beacon
  // to capture live in Wireshark.
  "rc-01": "logs",
  "dl-01": "security",
  "pc-03": "security",
  "pi-01": "security",
  "pc-05": "logs",
  "pi-02": "security",
  "ao-01": "security",
  "ao-02": "security",
  "pc-10": "security",
  // Campaign 3, The Open Door: the legacy SMB rule, proven in use before it
  // is closed, then the same Installation/C2/Actions-on-Objectives shape
  // behind a different entry point.
  "od-02": "logs",
  "od-04": "security",
  "od-05": "security",
  "od-06": "security",
  "od-07": "security",
  "od-08": "security",
  "od-09": "security",
  // Campaign 4, The Keys to the Domain: Kerberoasting and DCSync, the two
  // techniques CISA's own September 2024 AD-compromise guide names most,
  // plus a real Sysmon-based process-lineage step.
  "rk-01": "logs",
  "rk-02": "security",
  "rk-04": "security",
  "rk-03": "security",
  "rk-05": "security",
  "rk-06": "security",
  "rk-07": "security",
  "rk-08": "logs",
  "rk-09": "security",
  // Questions added to the course without a line here. An id missing from this
  // map is dropped every time progress is read back (sanitizeResults), so the
  // solve vanished on reload and its challenge could never complete.
  // check:range:challenges now fails if a challenge question is left out.
  "sm-01": "security",
  "sm-02": "security",
  "bt-01": "security",
  "bt-02": "security",
  "bt-03": "security",
  "th-01": "security",
  "tr-01": "logs",
  "tr-02": "logs",
  "tr-03": "logs",
  "tr-04": "logs",
  "tr-05": "logs",
  "tr-06": "logs",
  "tr-07": "logs",
  "tr-08": "logs",
  // The Cyber Kill Chain arc, added 2026-12-18: Week 5's intro challenge
  // (kc6-), then one week and one ten-mission challenge per kill chain
  // stage -- Reconnaissance (kcr-), Weaponization (kcw-, six missions since
  // that stage leaves no real evidence), Delivery (kcd-), Exploitation
  // (kce-), Installation (kci-), Command and Control (kcc-), and Actions on
  // Objectives (kca-). Escalation-decision missions (TRACE's priority and
  // severity call) are tagged "logs" to match tr-01..08's own precedent.
  "kc6-01": "security",
  "kc6-02": "security",
  "kc6-03": "security",
  "kc6-04": "logs",
  "kc6-05": "security",
  "kcr-01": "logs",
  "kcr-02": "logs",
  "kcr-03": "logs",
  "kcr-04": "security",
  "kcr-05": "attack",
  "kcr-06": "security",
  "kcr-07": "security",
  "kcr-08": "triage",
  "kcr-09": "killchain",
  "kcr-10": "logs",
  "kcw-01": "logs",
  "kcw-02": "logs",
  "kcw-03": "security",
  "kcw-04": "attack",
  "kcw-05": "security",
  "kcw-06": "logs",
  "kcd-01": "logs",
  "kcd-02": "security",
  "kcd-03": "logs",
  "kcd-04": "security",
  "kcd-05": "attack",
  "kcd-06": "triage",
  "kcd-07": "killchain",
  "kcd-08": "security",
  "kcd-09": "logs",
  "kcd-10": "security",
  "kce-01": "logs",
  "kce-02": "logs",
  "kce-03": "security",
  "kce-04": "security",
  "kce-05": "killchain",
  "kce-06": "security",
  "kce-07": "triage",
  "kce-08": "logs",
  "kce-09": "security",
  "kce-10": "security",
  "kce-11": "attack",
  "kci-01": "logs",
  "kci-02": "logs",
  "kci-03": "attack",
  "kci-04": "logs",
  "kci-05": "security",
  "kci-06": "security",
  "kci-07": "triage",
  "kci-08": "logs",
  "kci-09": "security",
  "kci-10": "killchain",
  "kcc-01": "logs",
  "kcc-02": "logs",
  "kcc-03": "logs",
  "kcc-04": "attack",
  "kcc-05": "security",
  "kcc-06": "security",
  "kcc-07": "security",
  "kcc-08": "triage",
  "kcc-09": "logs",
  "kcc-10": "killchain",
  "kca-01": "logs",
  "kca-02": "attack",
  "kca-03": "security",
  "kca-04": "security",
  "kca-05": "security",
  "kca-06": "triage",
  "kca-07": "logs",
  "kca-08": "killchain",
  "kca-09": "security",
  "kca-10": "security",
};

/**
 * A marker, not a real lab: once a student ever reaches the "Ready" level,
 * this is written `solved: true` and never unwritten. The course keeps
 * growing (new challenges land in MISSION_SKILLS all the time), which moves
 * `total` in `summarize` below and would otherwise quietly pull a student
 * back out of "Ready" for no reason of their own -- new content shipping is
 * not something they did wrong. This id rides the exact same storage path
 * as a scored lab (sanitizeResults keeps it, the progress API's merge only
 * ever ORs `solved` forward, never back), so it is just as safe against the
 * same client-overwrite and sync-failure risks as everything else here,
 * with no new storage or schema of its own.
 */
export const READY_BADGE_ID = "readiness-badge-ready";

/**
 * The highest Readiness score this student has ever had, in pts. Readiness is
 * points earned out of every challenge in the course, so each new challenge
 * that ships lowers everyone's percentage though nobody did anything wrong.
 * summarize floors the live score at it, so the score never drops either,
 * the same as the level (LEVEL_BEST_ID) and the rank (RANK_BEST_ID).
 * Written by the server alone (pinReadiness, on every progress save).
 */
export const READINESS_BEST_ID = "readiness-best";

/** The highest rank this student has held, as its place on the ladder. Written by the server alone (pinRank). */
export const RANK_BEST_ID = "rank-best";

/** Levels, worst to best. Lets a floor say "at least this good" as a number. */
const LEVEL_ORDER: Summary["level"][] = ["none", "progress", "practice", "almost", "ready"];
const levelRank = (level: Summary["level"]) => LEVEL_ORDER.indexOf(level);

/**
 * The best level ("Almost Ready", "Keep Practicing", ...) this student has
 * ever reached, as that level's rank in pts. READY_BADGE_ID already floors
 * "Ready" this way; this does the same for every tier under it, because the
 * same problem hits all of them -- new content growing `total` can otherwise
 * drop "Almost Ready" straight back to "In progress" the moment it ships.
 * Written by the server alone, same as READINESS_BEST_ID.
 */
export const LEVEL_BEST_ID = "readiness-level-best";

/** Rows only the server writes. A browser's copy of these is ignored. */
export const SERVER_MARKER_IDS: readonly string[] = [READY_BADGE_ID, READINESS_BEST_ID, LEVEL_BEST_ID, RANK_BEST_ID];

/** Browser labs passed with 70% or more, kept with mission results so the portfolio can read them. */
export const LAB_PASS_IDS = [READY_BADGE_ID] as const;
export type LabPassId = (typeof LAB_PASS_IDS)[number];
const isLabPass = (id: string) => (LAB_PASS_IDS as readonly string[]).includes(id);

/** Browser labs that count toward readiness, scored by the points they earned the first time they were finished. */
export const LAB_SKILLS: Partial<Record<LabPassId, Skill>> = {};

/** The scored labs, for the readiness report. href opens the lab's tab. */
export const LAB_CATALOG: { id: LabPassId; title: string; skill: Skill; href: string }[] = [];

/** The phase a mission belongs to, read from where its challenge lives. */
export function missionPhase(id: string): string | undefined {
  const challenge = MISSION_CATALOG[id]?.challenge;
  return challenge ? CHALLENGE_PATHS[challenge]?.href.split("/")[2] : undefined;
}

/**
 * Everything readiness counts: missions and scored labs, minus anything in a
 * phase that is still coming soon. A student cannot do work that is locked,
 * so counting it would keep everyone short of 100 and of Ready.
 */
export const SCORED_SKILLS: Record<string, Skill> = Object.fromEntries(
  Object.entries({ ...MISSION_SKILLS, ...(LAB_SKILLS as Record<string, Skill>) }).filter(([id]) => {
    const phase = missionPhase(id);
    return !phase || !isPhaseLocked(phase);
  })
);

/** Mission results only, without passed labs. */
export function missionResults(results: Results): Results {
  return Object.fromEntries(Object.entries(results).filter(([id]) => id in MISSION_SKILLS));
}

export type MissionResult = {
  solved: boolean;
  wrong: number;
  hint: boolean;
  flagged?: boolean;
  /** The change this ticket needs was seen in the student's lab. */
  labOk?: boolean;
  /** And Range confirmed it by asking the lab directly, not from the lab's own report. */
  labVerified?: boolean;
  /** Browser labs only: percent of the lab's points the first time it was finished. */
  pts?: number;
  /** Every wrong answer, up to REVEAL_AFTER. `wrong` stops at 3 because scoring does; this keeps counting to the reveal. */
  misses?: number;
  at?: string;
};
export type Results = Record<string, MissionResult>;

/** Wrong answers after which a challenge shows its answer. Solving after that scores nothing, as wrong is already 3. */
export const REVEAL_AFTER = 5;
/** Misses on record, for results saved before `misses` existed. */
export const missesOf = (r: MissionResult) => r.misses ?? r.wrong;

export const RESULTS_STORAGE_KEY = "academy-results-v1";
const KEY = RESULTS_STORAGE_KEY;

export function loadResults(): Results {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Results) : {};
  } catch {
    return {};
  }
}

export function saveResults(r: Results) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(r));
  } catch {}
}

export function clearResults() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}

/** A lab pass saved before labs kept a score. 70% is the least a pass could be. */
export const LEGACY_LAB_PASS_POINTS = 70;

/** Points for a scored lab. null until it is finished. */
export function labPoints(r: MissionResult | undefined): number | null {
  if (!r) return null;
  if (typeof r.pts === "number") return r.pts;
  return r.solved ? LEGACY_LAB_PASS_POINTS : null;
}

/** Points for anything readiness counts, mission or lab. */
export function itemPoints(id: string, r: MissionResult | undefined): number | null {
  return id in LAB_SKILLS ? labPoints(r) : missionPoints(r);
}

// Points for one mission. null means it is still in progress.
export function missionPoints(r: MissionResult | undefined): number | null {
  if (!r) return null;
  if (r.solved) {
    const base = [100, 70, 40, 0][Math.min(r.wrong, 3)];
    return Math.max(0, base - (r.hint ? 10 : 0));
  }
  return r.wrong >= 3 ? 0 : null;
}

export type SkillRow = {
  key: Skill;
  label: string;
  /** Average points on this skill's finished missions. null until one is finished. */
  score: number | null;
  done: number;
  total: number;
  /** At least half its missions are finished, so the score is enough to call it solid or weak. */
  rated: boolean;
};

export type Summary = {
  /** Readiness: points earned out of points possible on every mission. Unfinished missions count as 0. */
  overall: number;
  /** Average points on the missions finished so far. null until one is finished. */
  accuracy: number | null;
  finished: number;
  total: number;
  level: "none" | "progress" | "ready" | "almost" | "practice";
  skills: SkillRow[];
  focus: { key: Skill; label: string; advice: string; score: number | null; rated: boolean }[];
};

/** Competent / Almost Ready. Coach focus and the report use the same cut. */
export const SCORE_SOLID = 65;
/** Ready: overall must hit this, and no skill may sit under SCORE_SOLID. */
export const SCORE_READY = 85;

export function skillSolid(score: number | null): boolean {
  return score !== null && score >= SCORE_SOLID;
}

export function skillNeedsWork(score: number | null): boolean {
  return !skillSolid(score);
}

/** Competent: enough missions finished to judge, and at the bar. */
export function skillCompetent(k: Pick<SkillRow, "score" | "rated">): boolean {
  return k.rated && skillSolid(k.score);
}

/** Weak: enough missions finished to judge, and under the bar. */
export function skillWeak(k: Pick<SkillRow, "score" | "rated">): boolean {
  return k.rated && !skillSolid(k.score);
}

export function scoreTone(score: number | null): "good" | "warn" | "bad" | "none" {
  if (score === null) return "none";
  return score >= SCORE_READY ? "good" : score >= SCORE_SOLID ? "warn" : "bad";
}

export function summarize(results: Results): Summary {
  const ids = Object.keys(SCORED_SKILLS);
  const total = ids.length;
  let sum = 0;
  let finished = 0;
  const per = Object.fromEntries((Object.keys(SKILLS) as Skill[]).map((k) => [k, { sum: 0, done: 0, total: 0 }])) as Record<
    Skill,
    { sum: number; done: number; total: number }
  >;
  for (const id of ids) {
    const skill = SCORED_SKILLS[id];
    per[skill].total += 1;
    const p = itemPoints(id, results[id]);
    if (p !== null) {
      finished += 1;
      sum += p;
      per[skill].sum += p;
      per[skill].done += 1;
    }
  }
  // Readiness counts every mission, so it only reaches 100 when all are done cleanly.
  // Accuracy and skill scores average only what is finished.
  // The score only ever gains. New challenges shipping grows `total` and would
  // otherwise drop the live percentage though the student did nothing wrong, so
  // the score is floored at the best it has ever reached (READINESS_BEST_ID),
  // the same as the level and the rank. pinReadiness keeps that best as the
  // running max of the live number, so flooring here can only hold or raise it.
  const overall = Math.max(Math.round(sum / total), readinessBest(results));
  const accuracy = finished ? Math.round(sum / finished) : null;
  // A skill with nothing open to practice yet is left out, so it can neither
  // block Ready nor be suggested as something to work on.
  const skills: SkillRow[] = (Object.keys(per) as Skill[]).filter((key) => per[key].total > 0).map((key) => ({
    key,
    label: SKILLS[key].label,
    score: per[key].done === 0 ? null : Math.round(per[key].sum / per[key].done),
    done: per[key].done,
    total: per[key].total,
    rated: per[key].done >= Math.ceil(per[key].total / 2),
  }));
  // Focus areas, at most two: weak skills first (weakest first), then skills with
  // too few missions to judge, then skills not started.
  const rank = (k: SkillRow) => (skillWeak(k) ? 0 : k.score !== null ? 1 : 2);
  const focus = skills
    .filter((k) => !skillCompetent(k))
    .sort((a, b) => rank(a) - rank(b) || (a.score ?? 0) - (b.score ?? 0))
    .slice(0, 2)
    .map((k) => ({ key: k.key, label: k.label, advice: SKILLS[k.key].advice, score: k.score, rated: k.rated }));
  let level: Summary["level"] = "none";
  if (finished > 0) level = "progress";
  if (finished === total) {
    // Ready needs a strong total and every skill at the same bar the verdict calls competent.
    const weakest = Math.min(...skills.map((k) => k.score ?? 0));
    level = overall >= SCORE_READY && weakest >= SCORE_SOLID ? "ready" : overall >= SCORE_SOLID ? "almost" : "practice";
  }
  // New challenges land in MISSION_SKILLS often, which grows `total` for
  // everyone the moment they ship. A student who already reached Ready
  // under a smaller course did not get worse; the course got bigger. Once
  // earned, Ready floors the level here for good -- see READY_BADGE_ID.
  if (level !== "ready" && hasReadyBadge(results)) level = "ready";
  // Same floor, every tier under Ready: `finished === total` stops holding
  // the moment new content ships, which would otherwise drop "Almost Ready"
  // straight back to "In progress" for a student who did nothing wrong.
  if (levelRank(level) < levelBest(results)) level = LEVEL_ORDER[levelBest(results)];
  return { overall, accuracy, finished, total, level, skills, focus };
}

/** The highest Readiness score on record for this student. See READINESS_BEST_ID. */
export function readinessBest(results: Results): number {
  const pts = results[READINESS_BEST_ID]?.pts;
  return typeof pts === "number" ? pts : 0;
}

/** The best level this student has ever reached, as a rank. See LEVEL_BEST_ID. */
export function levelBest(results: Results): number {
  const pts = results[LEVEL_BEST_ID]?.pts;
  return typeof pts === "number" ? Math.min(LEVEL_ORDER.length - 1, Math.max(0, Math.round(pts))) : 0;
}

/**
 * Before a save on the server: record the Readiness score and the level this
 * student has now, so neither can drop later. Only ever raises them.
 */
export function pinReadiness(results: Results): Results {
  const s = summarize(results);
  const out = { ...results };
  if (s.finished > 0 && s.overall > readinessBest(results)) out[READINESS_BEST_ID] = { solved: true, wrong: 0, hint: false, pts: s.overall, at: new Date().toISOString() };
  if (s.level === "ready" && !hasReadyBadge(results)) out[READY_BADGE_ID] = { solved: true, wrong: 0, hint: false, pts: 100, at: new Date().toISOString() };
  if (s.finished > 0 && levelRank(s.level) > levelBest(results)) out[LEVEL_BEST_ID] = { solved: true, wrong: 0, hint: false, pts: levelRank(s.level), at: new Date().toISOString() };
  return out;
}

/** Whether this student has ever reached Ready, regardless of what the live total says now. */
export function hasReadyBadge(results: Results): boolean {
  return Boolean(results[READY_BADGE_ID]?.solved);
}

/**
 * `labOk` says the server saw a ticket's change in the student's lab. Only the server may set it,
 * so it is dropped from anything a browser sends and kept only when reading what the server saved.
 */
export function sanitizeResults(raw: unknown, trustLabOk = false): Results {
  if (!raw || typeof raw !== "object") return {};
  const out: Results = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!(id in MISSION_SKILLS || isLabPass(id) || id === READINESS_BEST_ID || id === LEVEL_BEST_ID || id === RANK_BEST_ID) || !value || typeof value !== "object") continue;
    const v = value as Record<string, unknown>;
    const at = typeof v.at === "string" && !Number.isNaN(new Date(v.at).getTime()) ? new Date(v.at).toISOString() : undefined;
    const flagged = v.flagged === true && v.solved !== true;
    out[id] = {
      solved: v.solved === true,
      wrong: Math.min(3, Math.max(0, Math.floor(Number(v.wrong) || 0))),
      hint: v.hint === true,
      ...(flagged ? { flagged: true } : {}),
      ...(trustLabOk && v.labOk === true ? { labOk: true } : {}),
      ...(trustLabOk && v.labOk === true && v.labVerified === true ? { labVerified: true } : {}),
      // Server-saved only, like labOk: a browser cannot count itself to the answer.
      ...(trustLabOk && Number(v.misses) > 0 ? { misses: Math.min(REVEAL_AFTER, Math.floor(Number(v.misses))) } : {}),
      ...((isLabPass(id) || id === READINESS_BEST_ID || id === LEVEL_BEST_ID || id === RANK_BEST_ID) && typeof v.pts === "number" && Number.isFinite(v.pts) ? { pts: Math.min(100, Math.max(0, Math.round(v.pts))) } : {}),
      ...(at ? { at } : {}),
    };
  }
  return out;
}

export const LEVELS: Record<Summary["level"], { label: string; note: string }> = {
  none: { label: "Not started", note: "Answer missions in Operation Day One, the Ticket Queue and the weekly challenges to build your score." },
  progress: { label: "In progress", note: "Readiness counts every mission, so it grows as you finish more. Accuracy shows how you did on the ones you finished." },
  ready: { label: "Ready", note: "You scored 85 or more with every skill at 65 or better, so keep going as new phases open." },
  almost: { label: "Almost Ready", note: "You have a solid base, so tighten the focus areas below and retake the missions you missed." },
  practice: { label: "Keep Practicing", note: "You have made a start, so work through the focus areas below and retake the challenges." },
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Compact card at the top of each challenge. The full breakdown and the
// coach live on the Readiness page.
export function scorecardHtml(s: Summary): string {
  const lv = LEVELS[s.level];
  const gap = s.finished > 0 ? s.focus[0] : undefined;
  const line = !gap
    ? `${s.finished} of ${s.total} missions finished`
    : gap.rated
      ? `Biggest gap: ${esc(gap.label)}`
      : `Next up: ${esc(gap.label)}`;
  return `<div class="ad-score__top"><div class="ad-score__ring ad-score__ring--${s.level}"><span>${
    s.finished === 0 ? "––" : s.overall
  }</span></div><div class="ad-score__head"><span class="ad-score__eyebrow">Readiness</span><strong>${
    lv.label
  }</strong><small>${line}</small></div><a class="ad-score__link" href="/range/readiness">Open report →</a></div>`;
}
