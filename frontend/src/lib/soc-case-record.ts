// The ground-truth run record a Case-Week<n>.ps1 plant writes on the pod, shared
// between the server (which captures, stores and grades it) and the client
// console (which builds the week's live case from it). Plain types only, so it
// is safe to import from client components.

/** The ten flag ids every case asks, in the order the console shows them. */
export const FLAG_IDS = ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "f10"] as const;
export type FlagId = (typeof FLAG_IDS)[number];

export type CaseRunRecord = {
  week: number;
  variant: string;
  actor: string;
  host: string;
  /** What the plant did, one line per step, shown in the sealed command list. */
  commands: string[];
  tactic: string;
  tacticId: string;
  /** When the activity began, "hh:mm" UTC. */
  burstStart: string;

  /** Accepted answers per flag, as the plant actually observed them on the pod.
   *  The general mechanism, and what every week but the first emits: no two
   *  weeks ask about the same ten things, so a record cannot carry one fixed
   *  set of named fields and still serve a case about ISO containers, Run keys
   *  or a DCSync request. Matching is case- and punctuation-insensitive, so a
   *  plant emits the plain value and needs no spelling variants.
   *
   *  The values are ground truth from the pod, not the sample case's. Where a
   *  sample variant describes a fleet ("delivered to 3 workstations") and the
   *  student has one domain controller, the honest answer is what their own
   *  logs will show, which is 1. */
  flags?: Partial<Record<FlagId, string[] | string>>;
  /** One value per flag in f1..f10 order, for the console's answer hint. */
  hint?: string[];

  // ---- Week 1's own fields -------------------------------------------------
  // Written before flags existed, and still in the table, so they still grade.
  // A Week 1 record carries these instead of flags; everything newer carries
  // flags instead of these.
  /** Distinct directory objects the account read during the burst. */
  objectCount?: number;
  /** Object class read first (user / person). */
  firstObjectClass?: string;
  /** Privileged group whose full membership was enumerated. */
  targetGroup?: string;
  /** Windows Security event each directory-object read is audited under (4662). */
  auditEventId?: number;
  /** Successful-logon event the reads tie back to for the source host (4624). */
  signInEventId?: number;

  actorCreated?: boolean;
  spawnedOk?: number;
  plantedAt: string;
  finishedAt: string;
};

/** The accepted answers for one flag, as a list. A plant writes each flag as an
 *  array, but Windows PowerShell's ConvertTo-Json collapses a single-element
 *  array to a bare string on some hosts, so a value may arrive either way. This
 *  is the one place that difference is smoothed out; everything else reads a
 *  string[]. A non-string, or an empty/blank entry, contributes nothing. */
export function flagList(v: unknown): string[] {
  const raw = Array.isArray(v) ? v : v === undefined || v === null ? [] : [v];
  return raw.filter((a): a is string => typeof a === "string" && a.trim().length > 0);
}

/** A flag map the console and the grader can both use: every one of the ten ids
 *  present, each with at least one non-empty answer (as a string or a string
 *  array -- see flagList). A partial map would silently mark the missing flags
 *  wrong however the student answered. */
export function isFlagMap(v: unknown): v is Record<FlagId, string[] | string> {
  if (!v || typeof v !== "object") return false;
  const m = v as Record<string, unknown>;
  return FLAG_IDS.every((id) => flagList(m[id]).length > 0);
}

/** Week slugs whose case plants in the student's real lab and grades the hunt
 *  against it, rather than running as a preview on sample data. The one source
 *  of truth the server page, the live console wrapper and the week's briefing
 *  card all read, so "which weeks are live" is written down once. */
export const LIVE_CASE_WEEK_SLUGS: ReadonlySet<string> = new Set(["week-0", "week-1", "week-2", "week-3", "week-4", "week-5", "week-7"]);

/** Whether a week's case runs live on the student's lab (vs preview sample data). */
export function isLiveCaseWeek(slug: string): boolean {
  return LIVE_CASE_WEEK_SLUGS.has(slug);
}

/** Enough of the record present to grade and to drive the console. */
export function isCaseRunRecord(v: unknown): v is CaseRunRecord {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  const str = (k: string) => typeof r[k] === "string" && (r[k] as string).length > 0;
  const num = (k: string) => typeof r[k] === "number" && Number.isFinite(r[k]);
  // Every field an answer key is built from, not just the first few. A record
  // that is missing one still passed the old check, and the key then carried
  // the string "undefined" as the accepted answer for that flag: the console
  // offered it as the right answer and the grader marked real answers wrong
  // against it. A field this build cannot read makes the record unusable, so
  // it is rejected here rather than halfway through a hunt.
  const base =
    str("actor") &&
    str("host") &&
    str("tactic") &&
    str("tacticId") &&
    str("burstStart") &&
    Array.isArray(r.commands) &&
    r.commands.length > 0 &&
    r.commands.every((c) => typeof c === "string");
  if (!base) return false;
  // Either a complete flag map, which is how every week after the first says
  // what it planted, or Week 1's named fields, which records written before
  // flags existed still carry.
  if (isFlagMap(r.flags)) return true;
  return (
    str("targetGroup") &&
    str("firstObjectClass") &&
    num("objectCount") &&
    num("auditEventId") &&
    num("signInEventId")
  );
}
