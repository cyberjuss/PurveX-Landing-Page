import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { ROLES, type RoleId } from "@/lib/academy-certs";
import { PROOF_GROUP_ORDER, type StarPart } from "@/lib/academy-proof";
import { loadProofData, type ProofData } from "@/lib/academy-proof-data";
import { readFile } from "@/lib/academy-proof-store";
import { loadRoleBrief } from "@/lib/academy-store";
import { coachAllowance } from "@/lib/academy-coach";
import { cleanDay } from "@/lib/academy-drills";
import { claimCoachQuestion, releaseCoachQuestion } from "@/lib/academy-usage";
import { getAcademyStudent } from "@/lib/academy-student";
import { findJobs, gradeResume } from "@/lib/career-check";
import { JOB_WINDOWS, type JobWindow, type ResumeSource } from "@/lib/career-check-shared";
import { isRangePro, proRequired } from "@/lib/range-plan";

export const runtime = "nodejs";
// A graded PDF or a job search with web search can take most of a minute.
export const maxDuration = 120;

const MAX_BYTES = 4 * 1024 * 1024;
const ROLE_IDS = new Set<string>(ROLES.map((r) => r.id));
// A grade or a job search spends one of the student's daily Coach chats: one
// allowance for every Claude call, so the cost per student stays bounded.
async function claimChat(userId: string, day: string) {
  const { limit } = await coachAllowance(userId, day);
  const used = await claimCoachQuestion(userId, limit, day);
  return used === null ? null : Math.max(0, limit - used);
}
const OUT_OF_CHATS = "You have used today's Coach chats. A drill earns more, or try again tomorrow.";

async function auth(request: Request) {
  if (!(await isAcademyUnlocked())) return { error: NextResponse.json({ error: "Locked" }, { status: 401 }) } as const;
  const student = await getAcademyStudent(request);
  if (!student) return { error: NextResponse.json({ error: "Sign in first" }, { status: 401 }) } as const;
  if (!(await isRangePro(student))) return { error: NextResponse.json(proRequired("Resume check and job match"), { status: 403 }) } as const;
  return { student } as const;
}

const text = (parts: StarPart[]) => parts.map(([, t]) => t).join(" ").replace(/\s+([,.])/g, "$1").trim();

/** The verified lab work, as plain facts the grader may use in rewrites. */
function verifiedFacts(data: ProofData): string[] {
  return data.items.slice(0, 14).map((i) => `${i.title}: ${i.actions.join("; ")}`);
}

/** A plain-text resume built from the portfolio, for students with no file yet. */
function portfolioResume(data: ProofData): string {
  const s = data.settings;
  const contact = [s?.contactEmail, s?.location, s?.linkedinUrl, s?.githubUrl, s?.websiteUrl].filter(Boolean).join(" | ");
  const groups = PROOF_GROUP_ORDER.map((g) => ({ g, items: data.items.filter((i) => i.group === g) })).filter((x) => x.items.length);
  const out = [
    s?.displayName ?? "",
    contact,
    s?.slug ? `Portfolio: purvex.io/p/${s.slug}` : "",
    "",
    "SUMMARY",
    s?.headline ?? (data.roleName ? `Entry-level ${data.roleName} candidate with hands-on, verified lab work.` : ""),
    "",
    "SKILLS",
    ...data.skills.map((g) => `${g.group}: ${g.items.join(", ")}`),
    "",
    "PROJECTS",
    "PurveX Range: hands-on Active Directory security lab",
    ...groups.flatMap((x) => x.items.map((i) => `- ${text(i.bullets[data.track])}`)),
    "",
    "CERTIFICATIONS",
    ...[...data.certs, ...(s?.extraCerts ?? []).map((c) => ({ name: c.name, status: c.status }))].map((c) => `${c.name} (${c.status})`),
  ];
  return out.join("\n").slice(0, 12_000);
}

export async function POST(request: Request) {
  const a = await auth(request);
  if (a.error) return a.error;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Resume check is not set up yet" }, { status: 503 });
  const op = new URL(request.url).searchParams.get("op");
  const userId = a.student.id;

  if (op === "grade") {
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "Bad request" }, { status: 400 });
    const source = String(form.get("source") ?? "") as ResumeSource;
    const role = String(form.get("role") ?? "");
    const jobDescription = String(form.get("jobDescription") ?? "").replace(/\s+\n/g, "\n").trim().slice(0, 8000);
    if (!["uploaded", "file", "portfolio"].includes(source) || !ROLE_IDS.has(role)) return NextResponse.json({ error: "Bad request" }, { status: 400 });

    const data = await loadProofData(userId);
    let pdf: Buffer | undefined;
    if (source === "uploaded") {
      const path = data.settings?.resumePath;
      const bytes = path ? await readFile(path) : null;
      if (!bytes) return NextResponse.json({ error: "Upload a resume on your portfolio first" }, { status: 400 });
      pdf = bytes;
    } else if (source === "file") {
      const file = form.get("file");
      if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a PDF" }, { status: 400 });
      if (file.size > MAX_BYTES) return NextResponse.json({ error: "Keep the PDF under 4 MB" }, { status: 400 });
      const bytes = Buffer.from(await file.arrayBuffer());
      if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") return NextResponse.json({ error: "That file is not a PDF" }, { status: 400 });
      pdf = bytes;
    } else if (!data.items.length) {
      return NextResponse.json({ error: "Finish a lab task first, so your portfolio has work to grade" }, { status: 400 });
    }

    const day = cleanDay(form.get("day"));
    const left = await claimChat(userId, day);
    if (left === null) return NextResponse.json({ error: OUT_OF_CHATS }, { status: 429 });
    try {
      const grade = await gradeResume(apiKey, {
        source,
        pdf,
        resumeText: source === "portfolio" ? portfolioResume(data) : undefined,
        role: role as RoleId,
        brief: await loadRoleBrief(role as RoleId).catch(() => null),
        jobDescription,
        verified: verifiedFacts(data),
      });
      if (!grade) {
        await releaseCoachQuestion(userId, day);
        return NextResponse.json({ error: "Could not grade it this time · Try again" }, { status: 502 });
      }
      return NextResponse.json({ grade, left });
    } catch (err) {
      console.error("career grade failed", err);
      await releaseCoachQuestion(userId, day);
      return NextResponse.json({ error: "Could not grade it this time · Try again" }, { status: 502 });
    }
  }

  if (op === "jobs") {
    const body = (await request.json().catch(() => null)) as { role?: unknown; location?: unknown; remote?: unknown; have?: unknown; days?: unknown; day?: unknown } | null;
    const role = typeof body?.role === "string" ? body.role : "";
    if (!ROLE_IDS.has(role)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
    const location = typeof body?.location === "string" ? body.location.replace(/[^\p{L}\p{N} ,.'-]/gu, "").trim().slice(0, 60) : "";
    const have = Array.isArray(body?.have) ? body.have.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 60)).slice(0, 40) : [];
    // A month is the most: the window only ever narrows.
    const days: JobWindow = JOB_WINDOWS.find((w) => w.days === body?.days)?.days ?? 7;
    const day = cleanDay(body?.day);
    const left = await claimChat(userId, day);
    if (left === null) return NextResponse.json({ error: OUT_OF_CHATS }, { status: 429 });
    try {
      const jobs = await findJobs(apiKey, { role: role as RoleId, location, remote: body?.remote === true, have, days });
      if (jobs === null) {
        await releaseCoachQuestion(userId, day);
        return NextResponse.json({ error: "Could not search jobs this time · Try again" }, { status: 502 });
      }
      return NextResponse.json({ jobs, left });
    } catch (err) {
      console.error("career jobs failed", err);
      await releaseCoachQuestion(userId, day);
      return NextResponse.json({ error: "Could not search jobs this time · Try again" }, { status: 502 });
    }
  }

  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}
