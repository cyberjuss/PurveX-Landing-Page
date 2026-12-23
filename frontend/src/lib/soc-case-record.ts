// The ground-truth run record a Case-Week<n>.ps1 plant writes on the pod, shared
// between the server (which captures, stores and grades it) and the client
// console (which builds the week's live case from it). Plain types only, so it
// is safe to import from client components.

export type CaseRunRecord = {
  week: number;
  variant: string;
  actor: string;
  host: string;
  commands: string[];
  commandCount: number;
  firstCommand: string;
  domainSwitch: string;
  sysmonEventId: number;
  tactic: string;
  tacticId: string;
  privilegedGroup: string;
  underMinutes: number;
  trustTool: string;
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
  return (
    typeof r.actor === "string" &&
    typeof r.host === "string" &&
    typeof r.firstCommand === "string" &&
    typeof r.commandCount === "number" &&
    Array.isArray(r.commands)
  );
}
