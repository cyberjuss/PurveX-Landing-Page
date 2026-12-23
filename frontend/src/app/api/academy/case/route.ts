import { NextResponse } from "next/server";
import { getAcademyStudent } from "@/lib/academy-student";
import { plantCaseAndRead } from "@/lib/academy-hosted";
import { gradeCase, loadCaseRun, saveCaseRun, saveCaseScore } from "@/lib/academy-case-runs";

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
//
// Only weeks with a live plant are accepted; the rest stay in preview.

const LIVE_WEEKS = new Set<number>([1]);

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
    const record = await plantCaseAndRead(student.id, script);
    if (!record) {
      return NextResponse.json(
        { error: "Could not set up the case. Start your lab and wait for it to be ready, then open the case again." },
        { status: 409 },
      );
    }
    await saveCaseRun(student.id, week, record);
    return NextResponse.json({ ok: true, record });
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
