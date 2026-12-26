// The ground-truth run record a Case-Week<n>.ps1 plant writes on the pod, shared
// between the server (which captures, stores and grades it) and the client
// console (which builds the week's live case from it). Plain types only, so it
// is safe to import from client components.

export type CaseRunRecord = {
  week: number;
  variant: string;
  actor: string;
  host: string;
  /** The directory operations the enumeration ran, one line per read, shown in
   *  the sealed command list. */
  commands: string[];
  /** Distinct directory objects the account read during the burst (the volume flag). */
  objectCount: number;
  /** Object class read first (user / person). */
  firstObjectClass: string;
  /** Privileged group whose full membership was enumerated. */
  targetGroup: string;
  /** Windows Security event each directory-object read is audited under (4662). */
  auditEventId: number;
  /** Successful-logon event the reads tie back to for the source host (4624). */
  signInEventId: number;
  tactic: string;
  tacticId: string;
  /** When the sweep began, local "hh:mm". */
  burstStart: string;
  actorCreated?: boolean;
  spawnedOk?: number;
  plantedAt: string;
  finishedAt: string;
};

/** Week slugs whose case plants in the student's real lab and grades the hunt
 *  against it, rather than running as a preview on sample data. The one source
 *  of truth the server page, the live console wrapper and the week's briefing
 *  card all read, so "which weeks are live" is written down once. */
export const LIVE_CASE_WEEK_SLUGS: ReadonlySet<string> = new Set(["week-1"]);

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
  return (
    str("actor") &&
    str("host") &&
    str("targetGroup") &&
    str("firstObjectClass") &&
    str("tactic") &&
    str("tacticId") &&
    str("burstStart") &&
    num("objectCount") &&
    num("auditEventId") &&
    num("signInEventId") &&
    Array.isArray(r.commands) &&
    r.commands.length > 0 &&
    r.commands.every((c) => typeof c === "string")
  );
}
