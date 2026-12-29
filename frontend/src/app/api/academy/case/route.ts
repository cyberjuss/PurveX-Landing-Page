import { NextResponse } from "next/server";
import { getAcademyStudent } from "@/lib/academy-student";
import { cleanupCaseLab, plantCaseAndRead, type PlantFailReason } from "@/lib/academy-hosted";
import { deleteCaseRun, gradeCase, loadCaseRun, saveCaseRun, saveCaseScore } from "@/lib/academy-case-runs";

// What to tell the student for each way a plant can fail. Transient ones read as
// "wait a moment"; the rest name the real problem so it is not a mystery.
const PLANT_MESSAGE: Record<PlantFailReason, string> = {
  "lab-not-running": "Your lab is not running yet. Give it a moment to come online, then try again.",
  "ssm-warming": "Your lab is finishing start-up. Give it a moment, then try again.",
  "lab-unavailable": "Cloud labs are temporarily unavailable. This is on our side, not something you did. You can work through the case on sample data in the meantime.",
  timeout: "Setting up the case is taking longer than usual. Try again in a moment.",
  "no-output": "The case setup did not report back. Try again in a moment.",
  "no-record": "The lab ran the case but wrote no activity. Try again, and contact support if it keeps happening.",
  "bad-record": "The case data came back unreadable. Try again, and contact support if it keeps happening.",
};
// Reasons worth an automatic retry (the lab just needs a moment); the rest are
// unlikely to fix themselves on an identical retry. lab-unavailable is our
// outage, not a warming lab, so it is deliberately not retryable.
const RETRYABLE: ReadonlySet<PlantFailReason> = new Set<PlantFailReason>(["ssm-warming", "timeout", "no-output", "lab-not-running"]);

export const runtime = "nodejs";
// The plant runs a ~40s burst over SSM and we read the record back in the same
// request, so this needs headroom past the default function duration.
export const maxDuration = 120;

// Phase 2 SOC Center case play, authenticated by the student's Supabase access
// token (Bearer), the same as the other academy routes.
//
//   action "plant"  -> run Case-Week<n>.ps1 on the student's pod, capture the
//                      run record it writes, store it, and return it so the
//                      console can build this week's live case.
//   action "grade"  -> score the ten hunt flags against the stored run record.
//   action "status" -> the student's stored run for the week, if any.
//   action "undo"   -> run Case-Week<n>.ps1 -Undo on the pod to remove what the
//                      case planted, and forget the stored run, so the case and
//                      the lab both return to baseline without a full pod rebuild.
//
// Only weeks with a live plant are accepted; the rest stay in preview.

// Weeks 0, 2, 3, 4, 5 and 7 have plant scripts, are hashed into the trust
// manifest (npm run sign:lab-script) and pass the offline contract check, so
// they join week 1 as live. Week 6 has no plant script. A pod refuses any case
// script whose hash is not in that manifest.
const LIVE_WEEKS = new Set<number>([0, 1, 2, 3, 4, 5, 7]);

type Body = { week?: unknown; action?: unknown; answers?: unknown };

export async function POST(request: Request) {
  const student = await getAcademyStudent(request);
  if (!student) return NextResponse.json({ error: "Sign in to open this case." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  const week = Number(body?.week);
  const action = String(body?.action ?? "");
  if (!Number.isInteger(week) || !LIVE_WEEKS.has(week)) {
    return NextResponse.json({ error: "That week's case is not live yet." }, { status: 400 });
  }
  const script = `Case-Week${week}.ps1`;

  if (action === "status") {
    const run = await loadCaseRun(student.id, week);
    return NextResponse.json({ ok: true, run });
  }

  if (action === "plant") {
    const result = await plantCaseAndRead(student.id, script);
    if (!result.record) {
      return NextResponse.json(
        { error: PLANT_MESSAGE[result.reason], reason: result.reason, retryable: RETRYABLE.has(result.reason) },
        { status: 409 },
      );
    }
    await saveCaseRun(student.id, week, result.record);
    return NextResponse.json({ ok: true, record: result.record });
  }

  if (action === "undo") {
    const run = await loadCaseRun(student.id, week);
    // Tear the plant down on the pod first. False means the lab is not reachable
    // (off, or SSM still warming), so the artifacts are still out there: leave
    // the stored run in place and say so, rather than claiming a clean teardown.
    const sent = await cleanupCaseLab(student.id, script);
    if (!sent) {
      return NextResponse.json(
        { error: "Your lab is not reachable, so the case could not be cleaned up. Start your lab, then try again.", retryable: true },
        { status: 409 },
      );
    }
    await deleteCaseRun(student.id, week);
    return NextResponse.json({ ok: true, hadRun: Boolean(run) });
  }

  if (action === "grade") {
    const run = await loadCaseRun(student.id, week);
    if (!run) return NextResponse.json({ error: "Open the case before grading it." }, { status: 400 });
    const answers = (body?.answers && typeof body.answers === "object" ? body.answers : {}) as Record<string, unknown>;
    const result = gradeCase(run.record, answers);
    await saveCaseScore(student.id, week, result);
    return NextResponse.json({ ok: true, result });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
