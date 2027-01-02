import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { getAcademyStudent } from "@/lib/academy-student";
import { isRangePro, proRequired } from "@/lib/range-plan";
import { loadCaseRun } from "@/lib/academy-case-runs";
import { draftIncidentReport, type ReportFindings } from "@/lib/academy-report-coach";
import { FLAG_IDS, type FlagId } from "@/lib/soc-case-record";

export const runtime = "nodejs";
export const maxDuration = 60;

// The write-up draft. After the hunt and triage, AI drafts the incident report
// from what the student found; they verify and sign off. Grounded server-side in
// the stored run record for THIS student and week, so the facts are their own
// lab's, never the request's, and never another student's.

async function resolve(request: Request) {
  if (!(await isAcademyUnlocked())) return null;
  const student = await getAcademyStudent(request);
  if (!student) return null;
  if (!(await isRangePro(student))) return "pro" as const;
  return student;
}

// Only the ten known flag ids, each a short string. Anything else in the body
// is dropped, so the prompt carries nothing but the student's own findings.
function cleanFindings(raw: unknown): ReportFindings {
  const out: ReportFindings = {};
  if (raw && typeof raw === "object") {
    const m = raw as Record<string, unknown>;
    for (const id of FLAG_IDS) {
      const v = m[id];
      if (typeof v === "string" && v.trim()) out[id as FlagId] = v.trim().slice(0, 400);
    }
  }
  return out;
}

export async function POST(request: Request) {
  const who = await resolve(request);
  if (!who) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (who === "pro") return NextResponse.json(proRequired("The write-up assistant"), { status: 403 });

  let body: { week?: unknown; findings?: unknown; decision?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const week = Number(body.week);
  if (!Number.isInteger(week) || week < 0 || week > 12) {
    return NextResponse.json({ error: "Unknown case." }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "The write-up assistant is not available right now." }, { status: 503 });

  // Ground truth for this student and week. No run means the case has not been
  // worked yet, so there is nothing to write up.
  const run = await loadCaseRun(who.id, week);
  if (!run?.record) return NextResponse.json({ error: "Work the case first, then draft the report." }, { status: 409 });

  try {
    const { text } = await draftIncidentReport({
      apiKey,
      record: run.record,
      findings: cleanFindings(body.findings),
      decision: typeof body.decision === "string" ? body.decision : undefined,
    });
    return NextResponse.json({ draft: text });
  } catch (err) {
    console.error("report draft failed", who.id, week, err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not draft the report. Try again in a moment." }, { status: 502 });
  }
}
