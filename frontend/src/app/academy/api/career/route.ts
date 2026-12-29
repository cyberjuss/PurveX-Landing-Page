import { STATE_REQUIRED, hasUsState } from "@/lib/us-states";
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { roleLabel, ROLES, type RoleId } from "@/lib/academy-certs";
import { PROOF_GROUP_ORDER, TRACK_FOR_ROLE, type ProofGroup, type StarPart, type Track, type WorkItem } from "@/lib/academy-proof";
import { loadProofData, type ProofData } from "@/lib/academy-proof-data";
import { readFile } from "@/lib/academy-proof-store";
import { loadRoleBrief } from "@/lib/academy-store";
import { coachAllowance } from "@/lib/academy-coach";
import { cleanDay } from "@/lib/academy-drills";
import { claimCoachQuestion, releaseCoachQuestion } from "@/lib/academy-usage";
import { getAcademyStudent } from "@/lib/academy-student";
import { findJobs, ModelError, pdfFacts, readResume, rewriteBullets } from "@/lib/career-check";
import { marketSkills, scoreResume, targetKeywords, weakestBullets } from "@/lib/career-ats";
import { findUsaJobs } from "@/lib/career-usajobs";
import { JOB_WINDOWS, type CareerJob, type CareerMarket, type JobWindow, type ResumeDoc, type ResumeSource } from "@/lib/career-check-shared";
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
// their own. The scan signs the bullets it picked and when, so a rewrite
// request can only rewrite bullets from the student's own scan, which already
// spent the chat, and only for a while: long enough to retry, not to replay.
const REWRITE_TTL_MS = 30 * 60_000;
const rewriteSig = (secret: string, userId: string, bullets: string[], at: number) => createHmac("sha256", secret).update(`career-rewrite|${userId}|${at}|${JSON.stringify(bullets)}`).digest("base64url");
const rewriteToken = (secret: string, userId: string, bullets: string[], at = Date.now()) => `${at}.${rewriteSig(secret, userId, bullets, at)}`;
function tokenOk(secret: string, userId: string, bullets: string[], token: string) {
  const [stamp, sig = ""] = token.split(".");
  const at = Number(stamp);
  if (!Number.isFinite(at) || Date.now() - at > REWRITE_TTL_MS || at - Date.now() > 60_000) return false;
  const want = Buffer.from(rewriteSig(secret, userId, bullets, at));
  const got = Buffer.from(sig);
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

// Which skill areas belong to which track, so a portfolio shows the work that
// fits the role, not every item re-voiced. A foundational task can fit more than
// one track, which is how shared work lands in both portfolios.
const GROUP_TRACKS: Record<ProofGroup, Track[]> = {
  "Identity and Access Management (IAM)": ["help", "sys"],
  "Systems Administration": ["help", "sys"],
  "Security Monitoring": ["soc"],
  "Incident Response": ["soc"],
  "Networking and Infrastructure": ["soc", "sys"],
  "Data Integrity and Cryptography": ["soc", "help", "sys"],
};

// An item belongs to a track if it was earned there (SOC Center work is SOC,
// home-lab work is the help-desk/sysadmin foundation) or if its skill area fits
// that track. So SOC Center cases stay in the SOC portfolio, lab hardening shows
// in Help Desk, and a security-monitoring lab task appears in both.
function itemInTrack(item: WorkItem, track: Track): boolean {
  const earned: Track = item.from === "Live shift" ? "soc" : "help";
  return earned === track || (GROUP_TRACKS[item.group]?.includes(track) ?? true);
}

/** The resume built straight from the portfolio, for students with no file yet. No model needed. */
// roleId renders the resume as that role: each item carries a phrasing per track,
// and the work is filtered to what fits the role. The student picks it from the
// roles they target; left out, it falls back to the role Goals leads with.
function portfolioDoc(data: ProofData, roleId?: RoleId): ResumeDoc | null {
  const s = data.settings;
  const name = s?.displayName?.trim();
  if (!name) return null;
  const track = roleId ? TRACK_FOR_ROLE[roleId] : data.track;
  const roleName = roleId ? roleLabel(roleId) : data.roleName;
  const contact = [s?.contactEmail, s?.location, s?.linkedinUrl, s?.githubUrl, s?.websiteUrl, s?.slug ? `purvex.io/p/${s.slug}` : ""].filter((x): x is string => Boolean(x));
  const bullets = PROOF_GROUP_ORDER.flatMap((g) => data.items.filter((i) => i.group === g && itemInTrack(i, track))).map((i) => text(i.bullets[track]));
  const certs = [...data.certs, ...(s?.extraCerts ?? []).map((c) => ({ name: c.name, status: c.status }))].map((c) => `${c.name} (${c.status})`);
  const sections: ResumeDoc["sections"] = [
    { heading: "Summary", entries: [], lines: [s?.headline ?? (roleName ? `Entry-level ${roleName} candidate with hands-on, verified lab work.` : "")].filter(Boolean) },
    { heading: "Skills", entries: [], lines: data.skills.map((g) => `${g.group}: ${g.items.join(", ")}`) },
    { heading: "Projects", entries: [{ title: "Hands-on security lab", org: "PurveX Range", where: "Remote", dates: "", bullets: bullets.slice(0, 8) }], lines: [] },
    { heading: "Certifications", entries: [], lines: certs },
  ];
  return { name, contact, sections: sections.filter((x) => x.lines.length || x.entries.some((e) => e.bullets.length)) };
}

// ── The market grade's postings ──────────────────────────────────────────
// Live entry-level postings for the student's goal roles, nationwide, from the
// past month: 10 to 15 of them, read while the resume is read, so the grade
// waits on whichever is slower, not on both.

const MARKET_MAX = 15;
const postingKey = (url: string) => url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/[?#].*$/, "").replace(/\/+$/, "");

async function marketSearch(apiKey: string, roles: RoleId[]): Promise<CareerMarket | null> {
  const base = { location: "", remote: false, have: [], days: 30 as JobWindow, budgetMs: 44_000 };
  const runs: Promise<CareerJob[] | null>[] =
    roles.length === 1
      ? [findJobs(apiKey, { ...base, role: roles[0], sites: "employers" }), findJobs(apiKey, { ...base, role: roles[0], sites: "boards" })]
      : roles.map((role, i) => findJobs(apiKey, { ...base, role, sites: i % 2 ? "boards" : "employers" }));
  runs.push(findUsaJobs({ ...base, role: roles[0] }));
  const lists = (
    await Promise.all(
      runs.map((p) =>
        p.catch((err) => {
          console.error("career market search failed", err);
          return null;
        }),
      ),
    )
  ).filter((x): x is CareerJob[] => Array.isArray(x));
  // Taken in turn from each search, so every goal role is in the mix.
  const jobs: CareerJob[] = [];
  const keys = new Set<string>();
  for (let i = 0; jobs.length < MARKET_MAX && lists.some((l) => i < l.length); i++) {
    for (const l of lists) {
      const j = l[i];
      if (!j || jobs.length >= MARKET_MAX || keys.has(postingKey(j.url))) continue;
      keys.add(postingKey(j.url));
      jobs.push(j);
    }
  }
  // Only postings whose requirements could be read count toward the skills.
  const counted = jobs.filter((j) => j.keywords.length >= 2);
  console.info(`career market: ${lists.length} sources · ${jobs.length} postings · ${counted.length} with requirements`);
  if (!counted.length) return null;
  return { postings: counted.length, roles: roles.map(roleLabel), skills: marketSkills(counted, roles), jobs };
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
    // Grade: a letter against live postings for the goal roles. Scan: the ATS score for one posting.
    const mode: "grade" | "scan" = form.get("mode") === "scan" ? "scan" : "grade";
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
    if (mode === "scan" && jobKeywords.length < 3 && pasted.length < 40) return NextResponse.json({ error: "Pick a job or paste its description first" }, { status: 400 });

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
    // The portfolio renders as the role the student chose, but only one they
    // actually target. Anything else falls back to the role Goals leads with.
    const portfolioRole = data.roles.length === 0 || data.roles.includes(roleId) ? roleId : undefined;
    // The goal roles from Goals, up to three; the role picked here when Goals has none.
    const goalRoles = mode === "grade" ? (data.roles.length ? data.roles.slice(0, 3) : [roleId]) : [];
    const marketP = mode === "grade" ? marketSearch(apiKey, goalRoles).catch(() => null) : null;

    // Two lines of JSON on one response: the score the moment the resume is
    // read, then the rewrites. The student sees a grade in seconds.
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(ctrl) {
        const send = (o: unknown) => ctrl.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
        let graded = false;
        try {
          const [doc, brief] = await Promise.all([
            source === "portfolio" ? Promise.resolve(portfolioDoc(data, portfolioRole)) : readResume(apiKey, { pdf }),
            loadRoleBrief(roleId).catch(() => null),
          ]);
          if (!doc) {
            await releaseCoachQuestion(userId, day);
            send({ type: "error", error: source === "portfolio" ? "Add your name under Your details first" : "Could not read that PDF · Export it from Word or Google Docs and try again" });
            return;
          }
          const facts = pdf ? pdfFacts(pdf) : null;
          const scoreOpts = { pages: facts?.pages ?? null, hasText: facts?.hasText ?? null, source, verifiedCount: verified.length, mode };
          const targets = mode === "grade" ? targetKeywords(goalRoles[0] ?? roleId, { briefTools: brief?.tools, briefCerts: brief?.certs }) : targetKeywords(roleId, { jobDescription: pasted, jobKeywords, briefTools: brief?.tools, briefCerts: brief?.certs });
          const base = scoreResume(doc, { ...scoreOpts, targets });
          const weakest = weakestBullets(doc);
          const rewrite = { bullets: weakest, token: rewriteToken(apiKey, userId, weakest), missing: base.keywords.missing, jobDescription };
          send({ type: "grade", grade: { ...base, bullets: [], resume: doc, verifiedCount: verified.length, gradedAt: new Date().toISOString() }, rewrite, left, roles: goalRoles.map(roleLabel) });
          graded = true;
          // The grade proper: the same resume against the skills the postings ask for.
          if (marketP) {
            const market = await marketP;
            const score = market ? scoreResume(doc, { ...scoreOpts, targets: market.skills.map((x) => x.skill) }) : null;
            send({ type: "market", market, score });
          }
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
      // Name the cause, so a screenshot of the message says what broke.
      const code = err instanceof ModelError ? err.code : err instanceof Error && err.name === "TimeoutError" ? "timeout" : "server";
      const busy = /^AI (429|529|503)$/.test(code);
      return NextResponse.json({ error: busy ? "The AI is busy right now · Try again in a minute" : `Could not write the rewrites (${code}) · Try again` }, { status: 502 });
    }
  }

  if (op === "jobs") {
    const body = (await request.json().catch(() => null)) as { role?: unknown; location?: unknown; remote?: unknown; have?: unknown; days?: unknown; day?: unknown } | null;
    const role = typeof body?.role === "string" ? body.role : "";
    if (!ROLE_IDS.has(role)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
    const location = typeof body?.location === "string" ? body.location.replace(/[^\p{L}\p{N} ,.'-]/gu, "").trim().slice(0, 60) : "";
    if (!hasUsState(location)) return NextResponse.json({ error: STATE_REQUIRED }, { status: 400 });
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
        // Each line names its source, so the page can show each one finishing.
        const run = (source: "federal" | "employers" | "boards", p: Promise<CareerJob[] | null>) =>
          p
            .catch((err) => {
              console.error("career jobs failed", source, err);
              return null;
            })
            .then((jobs) => {
              send(jobs ? { type: "jobs", source, jobs } : { type: "source", source, off: true });
              return jobs;
            });
        // Federal listings plus two web searches over different sites: 10 or more postings.
        const found = await Promise.all([run("federal", findUsaJobs(opts)), run("employers", findJobs(apiKey, { ...opts, sites: "employers" })), run("boards", findJobs(apiKey, { ...opts, sites: "boards" }))]);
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
