import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { getAcademyStudent } from "@/lib/academy-student";
import { loadMovedPortal, loadPortal, sanitizePortal, updatePortal, type PortalState } from "@/lib/academy-store";

export const runtime = "nodejs";

// Week completions, quiz passes, labs done, last stop, and one-time onboarding
// flags. Mission scores live in /academy/api/progress; this is everything the
// portal UI used to keep only in the browser, now on the account so a new
// browser or device restores it after sign-in.

export async function GET(request: Request) {
  if (!(await isAcademyUnlocked())) return NextResponse.json({ error: "Locked" }, { status: 401 });
  const student = await getAcademyStudent(request);
  if (!student) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  try {
    const [portal, moved] = await Promise.all([loadPortal(student.id), loadMovedPortal(student.id)]);
    // A briefly-live build saved progress to academy_saved instead. Folded in
    // here; the page's next save writes the union back to the portal column.
    return NextResponse.json({ portal: mergePortal(portal, moved) });
  } catch {
    return NextResponse.json({ error: "Could not load your Range progress" }, { status: 503 });
  }
}

const union = (a: string[], b: string[], cap = 4000) => [...new Set([...a, ...b])].slice(0, cap);

function mergePortal(a: PortalState, b: PortalState): PortalState {
  return {
    completed: union(a.completed, b.completed),
    quizPasses: union(a.quizPasses, b.quizPasses),
    labsDone: union(a.labsDone, b.labsDone),
    lastStop: b.lastStop ?? a.lastStop,
    flags: { ...a.flags, ...b.flags },
  };
}

export async function PUT(request: Request) {
  if (!(await isAcademyUnlocked())) return NextResponse.json({ error: "Locked" }, { status: 401 });
  const student = await getAcademyStudent(request);
  if (!student) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const incoming = sanitizePortal((payload as { portal?: unknown })?.portal);
  // Progress only grows: union the sets so a second tab or device never erases
  // what another one recorded. updatePortal retries this change against a fresh
  // row version if another progress or results write lands at the same time.
  let merged: PortalState;
  try {
    merged = await updatePortal(student.id, student.email, (saved) => ({
      completed: union(saved.completed, incoming.completed),
      quizPasses: union(saved.quizPasses, incoming.quizPasses),
      labsDone: union(saved.labsDone, incoming.labsDone),
      lastStop: incoming.lastStop ?? saved.lastStop,
      flags: { ...saved.flags, ...incoming.flags },
    }));
  } catch (error) {
    console.error("portal progress save failed", student.id, error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not save your Range progress" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, portal: merged });
}
