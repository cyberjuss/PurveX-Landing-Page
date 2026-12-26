import "server-only";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type { CaseRunRecord } from "@/lib/soc-case-record";

// Phase 2 SOC Center run records and hunt grading. When a student opens a week's
// case, the Case-Week<n>.ps1 plant runs on their pod and writes a run record
// (ground truth: who ran what, in what order, on which host). We capture that
// record, store one row per student per week, and grade the ten hunt flags
// against it. All access is through the service-role client, so the table has
// RLS on and no policies (see supabase/migrations/0002_academy_case_runs.sql).

export type { CaseRunRecord } from "@/lib/soc-case-record";

export type CaseRun = {
  week: number;
  variant: string | null;
  record: CaseRunRecord;
  score: number | null;
  flagsCorrect: number | null;
  flagsTotal: number | null;
  completedAt: string | null;
  plantedAt: string;
};

export type GradeResult = {
  /** Per-flag pass/fail, keyed f1..f10. */
  flags: Record<string, boolean>;
  correct: number;
  total: number;
  passed: boolean;
};

type Row = {
  week: number;
  variant: string | null;
  record: CaseRunRecord;
  score: number | null;
  flags_correct: number | null;
  flags_total: number | null;
  completed_at: string | null;
  planted_at: string;
};

function rowToRun(r: Row): CaseRun {
  return {
    week: r.week,
    variant: r.variant,
    record: r.record,
    score: r.score,
    flagsCorrect: r.flags_correct,
    flagsTotal: r.flags_total,
    completedAt: r.completed_at,
    plantedAt: r.planted_at,
  };
}

export async function saveCaseRun(userId: string, week: number, record: CaseRunRecord): Promise<boolean> {
  if (!supabaseAdmin) return false;
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin.from("academy_case_runs").upsert(
    {
      user_id: userId,
      week,
      variant: record.variant ?? null,
      record,
      // A fresh plant clears any earlier score: the student hunts the new run.
      score: null,
      flags_correct: null,
      flags_total: null,
      completed_at: null,
      planted_at: now,
      updated_at: now,
    },
    { onConflict: "user_id,week" },
  );
  if (error) console.error("[case-runs] save failed", error.message);
  return !error;
}

export async function loadCaseRun(userId: string, week: number): Promise<CaseRun | null> {
  if (!supabaseAdmin) return null;
  const { data, error } = await supabaseAdmin
    .from("academy_case_runs")
    .select("week,variant,record,score,flags_correct,flags_total,completed_at,planted_at")
    .eq("user_id", userId)
    .eq("week", week)
    .maybeSingle();
  if (error || !data) return null;
  return rowToRun(data as Row);
}

export async function saveCaseScore(userId: string, week: number, result: GradeResult): Promise<boolean> {
  if (!supabaseAdmin) return false;
  const { error } = await supabaseAdmin
    .from("academy_case_runs")
    .update({
      score: result.correct,
      flags_correct: result.correct,
      flags_total: result.total,
      completed_at: result.passed ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("week", week);
  if (error) console.error("[case-runs] score save failed", error.message);
  return !error;
}

// ---- grading --------------------------------------------------------------

const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const WORDS: Record<number, string> = {
  0: "zero",
  1: "one",
  2: "two",
  3: "three",
  4: "four",
  5: "five",
  6: "six",
  7: "seven",
  8: "eight",
  9: "nine",
  10: "ten",
  11: "eleven",
  12: "twelve",
};

const numAnswers = (n: number) => [String(n), WORDS[n]].filter(Boolean) as string[];

/** The accepted answers for each flag, derived from the real run record. This is
 *  the server-side source of truth; the console shows the same from the live
 *  variant it is handed. Matching is case- and punctuation-insensitive. */
export function acceptedFlagAnswers(r: CaseRunRecord): Record<string, string[]> {
  // The real pod host (its Computer field in the student's telemetry), and
  // "DC01" too, the name the brief uses for it until the two are unified. On a
  // single-DC pod the reads happen on the DC itself, so the source workstation
  // (f3) and the session-target host (f6) are that same host.
  const host = [r.host, "dc01"];
  return {
    f1: [r.actor, `purvex${r.actor}`],
    f2: numAnswers(r.objectCount),
    f3: host,
    f4: [r.targetGroup],
    f5: [r.firstObjectClass],
    f6: host,
    f7: [String(r.auditEventId)],
    f8: [String(r.signInEventId)],
    f9: [r.burstStart],
    f10: [r.tactic, r.tacticId],
  };
}

/** Grade a student's ten flag answers against the planted run record. */
export function gradeCase(record: CaseRunRecord, answers: Record<string, unknown> | null | undefined): GradeResult {
  const accepted = acceptedFlagAnswers(record);
  const flags: Record<string, boolean> = {};
  let correct = 0;
  for (const id of Object.keys(accepted)) {
    const a = norm(answers?.[id]);
    const ok = a.length > 0 && accepted[id].some((x) => norm(x) === a);
    flags[id] = ok;
    if (ok) correct += 1;
  }
  const total = Object.keys(accepted).length;
  return { flags, correct, total, passed: correct === total };
}
