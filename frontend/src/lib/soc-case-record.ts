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
