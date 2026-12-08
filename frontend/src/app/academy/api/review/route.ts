import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { isAcademyAdmin } from "@/lib/academy-classes";
import { getAcademyStudent, type AcademyStudent } from "@/lib/academy-student";
import { loadMyReview, saveReview, setReviewHidden } from "@/lib/academy-reviews";
import { loadProofData } from "@/lib/academy-proof-data";

export const runtime = "nodejs";

async function me(request: Request) {
  if (!(await isAcademyUnlocked())) return { error: NextResponse.json({ error: "Locked" }, { status: 401 }) } as const;
  const student = await getAcademyStudent(request);
  if (!student) return { error: NextResponse.json({ error: "Sign in first" }, { status: 401 }) } as const;
  return { student } as const;
}

function fallbackName(student: AcademyStudent): string {
  return student.name || (student.email ? student.email.split("@")[0] : "Student");
}

// The student's own review, if any, plus the name to prefill the form with.
export async function GET(request: Request) {
  const a = await me(request);
  if (a.error) return a.error;
  const review = await loadMyReview(a.student.id);
  return NextResponse.json({ review, name: review?.name ?? fallbackName(a.student) });
}

// Save (or update) the signed-in student's review. Auto-published.
export async function POST(request: Request) {
  const a = await me(request);
  if (a.error) return a.error;

  // Anti-spam. A review requires a real, confirmed account that has actually
  // done lab work -- which a bot would have to fake all the way through.
  // getAcademyStudent only returns an email when Supabase has confirmed it.
  if (!a.student.email) {
    return NextResponse.json({ error: "Confirm your email address first, then leave a review." }, { status: 403 });
  }
  const proof = await loadProofData(a.student.id);
  if (!proof.items.length) {
    return NextResponse.json({ error: "Complete at least one lab before leaving a review." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const result = await saveReview(a.student.id, body, fallbackName(a.student));
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ review: result.review });
}

// Admin one-click kill switch: hide or unhide any review from the public page.
export async function PATCH(request: Request) {
  const a = await me(request);
  if (a.error) return a.error;
  if (!isAcademyAdmin(a.student.email)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  let body: { id?: unknown; hidden?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; hidden?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "Which review?" }, { status: 400 });
  const ok = await setReviewHidden(id, Boolean(body.hidden));
  if (!ok) return NextResponse.json({ error: "Could not update that review." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
