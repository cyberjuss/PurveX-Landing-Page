import { createHmac, timingSafeEqual } from "node:crypto";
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
import { findJobs, pdfFacts, readResume, rewriteBullets } from "@/lib/career-check";
import { scoreResume, targetKeywords, weakestBullets } from "@/lib/career-ats";
import { findUsaJobs } from "@/lib/career-usajobs";
import { JOB_WINDOWS, type CareerJob, type JobWindow, type ResumeDoc, type ResumeSource } from "@/lib/career-check-shared";
import { isRangePro, proRequired } from "@/lib/range-plan";

export const runtime = "nodejs";
// A grade lands in seconds; a job search with web search can take most of a minute.
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;
const ROLE_IDS = new Set<string>(ROLES.map((r) => r.id));
// A grade or a job search spends one of the student's daily Coach chats: one
// allowance for every Claude call, so the cost per student stays bounded.
async function claimChat(userId: string, day: string) {
  const { limit } = await coachAllowance(userId, day);
  const used = await claimCoachQuestion(userId, limit, day);
  return used === null ? null : Math.max(0, limit - used);
}
// A scan's rewrites run in their own request, with a full time budget of
// their own. The scan signs the bullets it picked, so a rewrite request can
// only rewrite bullets from the student's own scan, which already spent the chat.
const rewriteToken = (secret: string, userId: string, bullets: string[]) => createHmac("sha256", secret).update(`career-rewrite|${userId}|${JSON.stringify(bullets)}`).digest("base64url");
function tokenOk(secret: string, userId: string, bullets: string[], token: string) {
  const want = Buffer.from(rewriteToken(secret, userId, bullets));
  const got = Buffer.from(token);
  return want.length === got.length && timingSafeEqual(want, got);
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

/** The resume built straight from the portfolio, for students with no file yet. No model needed. */
function portfolioDoc(data: ProofData): ResumeDoc | null {
  const s = data.settings;
  const name = s?.displayName?.trim();
  if (!name) return null;
  const contact = [s?.contactEmail, s?.location, s?.linkedinUrl, s?.githubUrl, s?.websiteUrl, s?.slug ? `purvex.io/p/${s.slug}` : ""].filter((x): x is string => Boolean(x));
  const bullets = PROOF_GROUP_ORDER.flatMap((g) => data.items.filter((i) => i.group === g)).map((i) => text(i.bullets[data.track]));
  const certs = [...data.certs, ...(s?.extraCerts ?? []).map((c) => ({ name: c.name, status: c.status }))].map((c) => `${c.name} (${c.status})`);
  const sections: ResumeDoc["sections"] = [
    { heading: "Summary", entries: [], lines: [s?.headline ?? (data.roleName ? `Entry-level ${data.roleName} candidate with hands-on, verified lab work.` : "")].filter(Boolean) },
    { heading: "Skills", entries: [], lines: data.skills.map((g) => `${g.group}: ${g.items.join(", ")}`) },
    { heading: "Projects", entries: [{ title: "Hands-on security lab", org: "PurveX Range", where: "Remote", dates: "", bullets: bullets.slice(0, 8) }], lines: [] },
    { heading: "Certifications", entries: [], lines: certs },
  ];
  return { name, contact, sections: sections.filter((x) => x.lines.length || x.entries.some((e) => e.bullets.length)) };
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
    const pasted = String(form.get("jobDescription") ?? "").replace(/\s+\n/g, "\n").trim().slice(0, 8000);
    // A posting picked from the job finder: its title and requirement keywords.
    const jobTitle = String(form.get("jobTitle") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
    let jobKeywords: string[] = [];
    try {
      const parsed: unknown = JSON.parse(String(form.get("jobKeywords") ?? "[]"));
      if (Array.isArray(parsed)) jobKeywords = parsed.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 50)).slice(0, 20);
    } catch {}
    const jobDescription = pasted || (jobKeywords.length ? `${jobTitle || "The posting"}. Requirements: ${jobKeywords.join(", ")}.` : "");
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
    const verified = verifiedFacts(data);
    const roleId = role as RoleId;

    // Two lines of JSON on one response: the score the moment the resume is
    // read, then the rewrites. The student sees a grade in seconds.
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(ctrl) {
        const send = (o: unknown) => ctrl.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
        let graded = false;
        try {
          const [doc, brief] = await Promise.all([
            source === "portfolio" ? Promise.resolve(portfolioDoc(data)) : readResume(apiKey, { pdf }),
            loadRoleBrief(roleId).catch(() => null),
          ]);
          if (!doc) {
            await releaseCoachQuestion(userId, day);
            send({ type: "error", error: source === "portfolio" ? "Add your name under Your details first" : "Could not read that PDF · Export it from Word or Google Docs and try again" });
            return;
          }
          const facts = pdf ? pdfFacts(pdf) : null;
          const targets = targetKeywords(roleId, { jobDescription: pasted, jobKeywords, briefTools: brief?.tools, briefCerts: brief?.certs });
          const base = scoreResume(doc, { targets, pages: facts?.pages ?? null, hasText: facts?.hasText ?? null, source, verifiedCount: verified.length });
          const weakest = weakestBullets(doc);
          const rewrite = { bullets: weakest, token: rewriteToken(apiKey, userId, weakest), missing: base.keywords.missing, jobDescription };
          send({ type: "grade", grade: { ...base, bullets: [], resume: doc, gradedAt: new Date().toISOString() }, rewrite, left });
          graded = true;
        } catch (err) {
          console.error("career grade failed", err);
          if (!graded) await releaseCoachQuestion(userId, day);
          if (!graded) send({ type: "error", error: "Could not grade it this time · Try again" });
        } finally {
          ctrl.close();
        }
      },
    });
    return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
  }

  if (op === "rewrite") {
    const body = (await request.json().catch(() => null)) as { bullets?: unknown; token?: unknown; role?: unknown; missing?: unknown; jobDescription?: unknown } | null;
    const bullets = Array.isArray(body?.bullets) ? body.bullets.filter((x): x is string => typeof x === "string") : [];
    const role = typeof body?.role === "string" ? body.role : "";
    if (!bullets.length || bullets.length > 8 || bullets.some((b) => b.length > 500) || typeof body?.token !== "string" || !ROLE_IDS.has(role)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
    if (!tokenOk(apiKey, userId, bullets, body.token)) return NextResponse.json({ error: "Scan again to get rewrites" }, { status: 403 });
    const missing = Array.isArray(body?.missing) ? body.missing.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 50)).slice(0, 12) : [];
    const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription.slice(0, 8000) : "";
    try {
      const verified = verifiedFacts(await loadProofData(userId));
      const out = await rewriteBullets(apiKey, { bullets, role: role as RoleId, missing, verified, jobDescription });
      return NextResponse.json({ bullets: out });
    } catch (err) {
      console.error("career rewrite failed", err);
      return NextResponse.json({ error: "Could not write the rewrites · Try again" }, { status: 502 });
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
    const opts = { role: role as RoleId, location, remote: body?.remote === true, have, days };

    // Each source sends its jobs the moment it has them: the official federal
    // listings in about a second, the web search's finds within the minute.
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(ctrl) {
        const send = (o: unknown) => ctrl.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
        send({ type: "left", left });
        const run = (p: Promise<CareerJob[] | null>) =>
          p
            .catch((err) => {
              console.error("career jobs failed", err);
              return null;
            })
            .then((jobs) => {
              if (jobs) send({ type: "jobs", jobs });
              return jobs;
            });
        // Federal listings plus two web searches over different sites: 10 or more postings.
        const found = await Promise.all([run(findUsaJobs(opts)), run(findJobs(apiKey, { ...opts, sites: "employers" })), run(findJobs(apiKey, { ...opts, sites: "boards" }))]);
        if (found.every((x) => x === null)) {
          await releaseCoachQuestion(userId, day);
          send({ type: "error", error: "Could not search jobs this time · Try again" });
        }
        send({ type: "done" });
        ctrl.close();
      },
    });
    return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
  }

  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}
