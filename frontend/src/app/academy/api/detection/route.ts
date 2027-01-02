import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { getAcademyStudent } from "@/lib/academy-student";
import { isRangePro, proRequired } from "@/lib/range-plan";
import { deployDetectionRule, deleteDetectionRule, runDetectionQuery, type DetectionSeverity } from "@/lib/academy-azure";

export const runtime = "nodejs";
export const maxDuration = 60;

// Build-a-detection: run a student's KQL against their own Sentinel workspace,
// or deploy it there as a real scheduled analytics rule. Pro-gated, because the
// workspace only exists for a Pro student. Every academy-azure call keys off the
// session-verified student id, so a request can only ever touch that student's
// own workspace -- the body never names a workspace, subscription or resource.

async function resolve(request: Request) {
  if (!(await isAcademyUnlocked())) return null;
  const student = await getAcademyStudent(request);
  if (!student) return null;
  if (!(await isRangePro(student))) return "pro" as const;
  return student;
}

export async function POST(request: Request) {
  const who = await resolve(request);
  if (!who) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (who === "pro") return NextResponse.json(proRequired("Build-a-detection"), { status: 403 });

  let body: { action?: unknown; name?: unknown; kql?: unknown; severity?: unknown; ruleId?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const action = String(body.action || "");
  if (action === "run") {
    const r = await runDetectionQuery(who.id, String(body.kql || ""));
    return NextResponse.json(r, { status: r.ok ? 200 : 400 });
  }
  if (action === "deploy") {
    const r = await deployDetectionRule(who.id, {
      name: String(body.name || ""),
      kql: String(body.kql || ""),
      severity: body.severity as DetectionSeverity,
    });
    return NextResponse.json(r, { status: r.ok ? 200 : 400 });
  }
  if (action === "delete") {
    const r = await deleteDetectionRule(who.id, String(body.ruleId || ""));
    return NextResponse.json(r, { status: r.ok ? 200 : 400 });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
