import { NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { COACH_DAILY_LIMIT, effectiveCoachBonus } from "@/lib/academy-coach";
import {
  checkChange,
  cleanDay,
  coachBonus,
  drillHint,
  drillStats,
  gradeDrill,
  incidentHold,
  jobProgress,
  LEVEL_NAMES,
  levelFor,
  missedQuestions,
  pickFormat,
  pickTargetJob,
  recentPrompts,
  reissueDrill,
  startDrill,
  stockCtf,
  unlockGate,
  weekStart,
  weeklyReport,
  type DrillEntry,
  type DrillMode,
} from "@/lib/academy-drills";
import { formatLabAge, labIsLive } from "@/lib/academy-lab";
import { requestLabSync } from "@/lib/academy-hosted";
import { auditLab } from "@/lib/academy-audit";
import { CERTS, examFocus, examLinks, jobsForDomain, type StudentProfile } from "@/lib/academy-certs";
import { createRealCtf } from "@/lib/academy-live";
import { generateCtf, generateDaily, responseGrader } from "@/lib/academy-scenario";
import { summarize, type Results } from "@/lib/academy-score";
import { loadDailyDrill, loadDrills, loadLabLive, loadLabState, loadProfile, loadProgress, loadShift, saveDailyDrill, saveDrill, touchLabLive } from "@/lib/academy-store";
import { sameShiftWeek } from "@/lib/academy-shift-run";
import { shiftOver } from "@/lib/academy-shift";
import { LIVE_MINUTES, isVerified } from "@/lib/academy-verify";
import { isRangePro } from "@/lib/range-plan";
import { getAcademyStudent } from "@/lib/academy-student";
import { labFeed } from "@/lib/academy-lab-feed";

export const runtime = "nodejs";
export const maxDuration = 60;

async function auth(request: Request) {
  if (!(await isAcademyUnlocked())) return { error: NextResponse.json({ error: "Locked" }, { status: 401 }) };
  const student = await getAcademyStudent(request);
  if (!student) return { error: NextResponse.json({ error: "Sign in first" }, { status: 401 }) };
  return { student };
}

// What the student's own lab says about when they last worked in it.
function labInfo(lab: Awaited<ReturnType<typeof loadLabState>>, verified = false) {
  if (!lab) return { synced: false, live: false, syncedAt: null, ago: null, days: null, security: false, events: false, verified: false, feed: [] };
  const age = formatLabAge(lab.uploadedAt);
  return {
    synced: true,
    // synced means a snapshot has ever arrived; live means one arrived in the
    // last few minutes, so the Desk's green pill reflects a lab reporting now,
    // not one that last checked in yesterday.
    live: labIsLive(lab.uploadedAt),
    syncedAt: lab.uploadedAt,
    ago: age.ago,
    days: Number.isNaN(age.hours) ? null : Math.floor(age.hours / 24),
    // False until the student runs the updated lab script, which reports security settings.
    security: Boolean(lab.snapshot.security?.passwordPolicy || lab.snapshot.security?.audit),
    // Whether the lab sent a digest of its real Security log, which the weekly CTF asks about.
    events: Boolean(lab.snapshot.events),
    // True when a planted challenge code showed up in a snapshot in the last 30 days.
    verified,
    // The newest Security log events, for the Desk's live feed.
    feed: lab.snapshot.events ? labFeed(lab.snapshot.events) : [],
  };
}

function ctfOf(entries: DrillEntry[], day: string) {
  return entries.find((e) => e.mode === "ctf" && e.id === `ctf-${weekStart(day)}`) ?? null;
}

/** The exam area the student's practice should lean on, and the job tasks that practice it. */
function examAim(profile: StudentProfile | null, results: Results, entries: DrillEntry[]) {
  const focus = examFocus(profile, results, entries.flatMap((e) => e.detail ?? []));
  return {
    focus: focus ? { label: `${CERTS[focus.cert].label} ${focus.name}`, topics: focus.topics } : null,
    prefer: focus ? new Set(jobsForDomain(focus.id)) : null,
  };
}

async function status(userId: string, day: string) {
  const [entries, labState, results, labLive, profile, lastShift] = await Promise.all([
    loadDrills(userId),
    loadLabState(userId),
    loadProgress(userId),
    loadLabLive(userId),
    loadProfile(userId),
    loadShift(userId).catch(() => null),
  ]);
  const lab = labInfo(labState, isVerified(labLive.verifiedAt));
  const gap = summarize(results).focus[0];
  const level = levelFor(entries);
  const chats = coachBonus(entries, day);
  // Real findings from the student's own lab. Hands-on work only ever comes from these.
  const findings = labState ? auditLab(labState.snapshot) : [];
  const labJobs = labState ? new Set(findings.filter((f) => f.task && !f.ticket).map((f) => f.job)) : null;
  return {
    stats: drillStats(entries, day),
    lab,
    focus: gap ? gap.label : null,
    level: { n: level, name: LEVEL_NAMES[level - 1] },
    ctf: { week: weekStart(day), entry: ctfOf(entries, day) },
    // One shift a week: worked means a shift started this week and has ended.
    shiftDone: Boolean(lastShift && sameShiftWeek(lastShift.startedAt) && (lastShift.status === "done" || shiftOver(lastShift))),
    report: weeklyReport(entries, day),
    missed: missedQuestions(entries, 8),
    chats: { base: COACH_DAILY_LIMIT, ...chats, bonus: effectiveCoachBonus(chats.bonus) },
    incidentUntil: incidentHold(entries)?.until ?? null,
    jobs: jobProgress(entries, results, labState?.snapshot),
    nextJob: pickTargetJob(entries, `${userId}:${day}`, labJobs, results, labState?.snapshot, examAim(profile, results, entries).prefer)?.id ?? null,
    findings: findings.slice(0, 12).map((f) => ({ id: f.id, severity: f.severity, title: f.title, facts: f.facts, fixable: Boolean(f.task), job: f.job, ticket: f.ticket ?? null })),
  };
}

/** A lab task or the weekly CTF is waiting on the lab, so let it sync every minute for a while. */
async function liveForTask(userId: string, mode: DrillMode, drill: { items: { kind?: string }[] }) {
  if (mode === "ctf" || drill.items.some((i) => i.kind === "change")) {
    await touchLabLive(userId, LIVE_MINUTES).catch(() => {});
  }
}

// First result stands: one daily drill a day, one CTF a week. Timed drills always count unless late.
const DAY_MS = 24 * 60 * 60 * 1000;
const daysApart = (a: string, b: string) => Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY_MS;

/** A daily drill can only be finished on its own day (or the next), and a CTF within its week. Old tokens cannot backfill a streak. */
function tokenExpired(entry: { mode: string; day: string }) {
  const utc = new Date().toISOString().slice(0, 10);
  if (entry.mode === "daily") return daysApart(entry.day, utc) > 1;
  if (entry.mode === "ctf") return daysApart(entry.day, utc) > 8;
  return false;
}

async function record(userId: string, gradedRaw: NonNullable<Awaited<ReturnType<typeof gradeDrill>>>, day: string) {
  if (tokenExpired(gradedRaw.entry)) return null;
  // Which exam areas each question practiced, shown on the result only.
  const profile = await loadProfile(userId);
  const graded = { ...gradedRaw, review: gradedRaw.review.map(({ job, ...r }) => ({ ...r, exam: examLinks({ job, skill: r.skill }, profile) })) };
  let entry = graded.entry;
  if (entry.mode === "daily" || entry.mode === "ctf") {
    const entries = await loadDrills(userId);
    const prior = entry.mode === "daily" ? drillStats(entries, entry.day).today : entries.find((e) => e.id === entry.id) ?? null;
    if (prior) entry = prior;
    else await saveDrill(userId, entry);
  } else if (!graded.late) {
    if (entry.mode === "timed" && incidentHold(await loadDrills(userId))) {
      return {
        entry,
        review: graded.review,
        late: graded.late,
        counted: false,
        ...(await status(userId, day)),
      };
    }
    await saveDrill(userId, entry);
  }
  return {
    entry,
    review: graded.review,
    late: graded.late,
    counted: entry.id === graded.entry.id && entry.at === graded.entry.at,
    ...(await status(userId, day)),
  };
}

export async function GET(request: Request) {
  const a = await auth(request);
  if (a.error) return a.error;
  const day = cleanDay(new URL(request.url).searchParams.get("day"));
  return NextResponse.json(await status(a.student.id, day));
}

export async function POST(request: Request) {
  const a = await auth(request);
  if (a.error) return a.error;
  const userId = a.student.id;

  let body: { action?: unknown; mode?: unknown; day?: unknown; token?: unknown; answers?: unknown; format?: unknown; final?: unknown; job?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const day = cleanDay(body.day);
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (body.action === "hint") {
    const hint = typeof body.token === "string" ? drillHint(userId, body.token) : null;
    return NextResponse.json({ hint: hint ?? "No hint for this one." });
  }

  if (body.action === "start") {
    // Writing a fresh scenario is a model call per student per day, so it is
    // Pro. Explore gets the built-in questions, the same ones served with no key.
    const writerKey = apiKey && (await isRangePro(a.student)) ? apiKey : undefined;
    const mode: DrillMode = body.mode === "timed" ? "timed" : body.mode === "ctf" ? "ctf" : "daily";
    const entries = await loadDrills(userId);

    if (mode === "daily" && drillStats(entries, day).today) {
      return NextResponse.json({ done: true, ...(await status(userId, day)) });
    }
    if (mode === "timed" && incidentHold(entries)) {
      return NextResponse.json({ done: true, ...(await status(userId, day)) });
    }
    if (mode === "ctf" && ctfOf(entries, day)) {
      return NextResponse.json({ done: true, ...(await status(userId, day)) });
    }

    // Daily and CTF scenarios are written once and then kept, so a reload
    // brings back the same question. A student who cannot do a lab change
    // right now can swap today's for a written case.
    let swap = mode === "daily" && body.format === "respond";
    let replaceSaved = false;
    // Swapping a lab task for a written case is a one-time way out. Each swap costs a model call, so it is not repeatable.
    if (swap) {
      const current = await loadDailyDrill(userId, day, "daily");
      const open = current ? reissueDrill(userId, current) : null;
      if (open && open.items[0]?.kind !== "change") return NextResponse.json(open);
      if (!open) swap = false;
    }
    const kind = mode === "ctf" ? "ctf" : "daily";
    const keyDay = mode === "ctf" ? weekStart(day) : day;
    if (mode !== "timed" && !swap) {
      const saved = await loadDailyDrill(userId, keyDay, kind);
      const reopened = saved ? reissueDrill(userId, saved) : null;
      // Tasks from an older version planted practice accounts. Those are gone, so start fresh.
      const stale = Boolean(reopened?.items.some((i) => i.setup));
      const again = stale ? null : reopened;
      if (again) {
        await liveForTask(userId, mode, again);
        return NextResponse.json(again);
      }
      replaceSaved = stale;
    }

    // The weekly CTF is asked about the student's own Security log when it has one.
    if (mode === "ctf") {
      const real = await createRealCtf(userId, day).catch((err) => {
        console.error("ctf: real log question failed", err);
        return null;
      });
      if (real) return NextResponse.json(real);
    }

    const [snapshot, results, profile] = await Promise.all([
      loadLabState(userId).then((l) => l?.snapshot ?? null),
      loadProgress(userId),
      loadProfile(userId),
    ]);
    // Aim at the least practiced exam area of the cert they are working toward, through a hands-on case.
    const aim = examAim(profile, results, entries);
    const level = levelFor(entries);
    const recent = recentPrompts(entries);

    let item = null;
    if (writerKey && mode === "daily") {
      // Aim at the on-the-job task they have shown the least, so the daily drill covers what the job needs.
      const fixable = snapshot ? auditLab(snapshot).filter((f) => f.task && !f.ticket) : [];
      const labJobs = snapshot ? new Set(fixable.map((f) => f.job)) : null;
      // A student can aim the day's case at one job, which is how the
      // portfolio's open tasks become doable rather than a wait for the
      // generator to pick them. Choosing the topic is not choosing how many:
      // the one-a-day check above still stands.
      const wanted = typeof body.job === "string" ? body.job : "";
      const chosen = wanted ? (jobProgress(entries, results, snapshot).find((j) => j.id === wanted) ?? null) : null;
      const target = chosen ?? pickTargetJob(entries, `${userId}:${day}`, labJobs, results, snapshot, aim.prefer);
      // A hands-on job only takes a change format when this lab actually has
      // something to fix for it. A chosen one that does not gets written work
      // rather than a change nothing can confirm.
      const hands = Boolean(target?.lab) && (!chosen || Boolean(labJobs?.has(chosen.id)));
      const format = swap ? "respond" : pickFormat(`${userId}:${day}`, level, fixable.length > 0, hands);
      const targetJob = target ? { id: target.id, label: target.label } : null;
      item = await generateDaily({ apiKey: writerKey, userId, day, snapshot, results, level, recent, format, targetJob, examFocus: aim.focus }).catch(() => null);
    } else if (writerKey && mode === "ctf") {
      item = await generateCtf({ apiKey: writerKey, userId, week: keyDay, snapshot, results, level, recent }).catch((err) => {
        console.error("ctf: writer failed", err);
        return null;
      });
    }
    if (mode === "ctf" && !item) item = stockCtf(snapshot, keyDay);

    const drill = startDrill({
      userId,
      mode,
      day,
      snapshot,
      results,
      level: mode === "ctf" ? Math.min(4, level + 1) : level,
      avoid: recent.map((r) => r.p),
      items: item ? [item] : undefined,
      id: mode === "ctf" ? `ctf-${keyDay}` : undefined,
    });
    if (mode !== "timed" && drill.ai) await saveDailyDrill(userId, keyDay, drill.token, kind, swap || replaceSaved);
    await liveForTask(userId, mode, drill);
    return NextResponse.json(drill);
  }

  // A gated CTF: the typed answer unlocks the lab task.
  if (body.action === "unlock") {
    if (typeof body.token !== "string") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const unlocked = unlockGate(userId, body.token, body.answers);
    if (!unlocked) return NextResponse.json({ error: "That drill expired · Start a new one" }, { status: 400 });
    return NextResponse.json(unlocked);
  }

  // Check a lab change against the newest snapshot the student's domain controller sent.
  if (body.action === "check") {
    if (typeof body.token !== "string") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    // Push a fresh snapshot now and wait briefly for it to land, so a change the
    // student just made grades in seconds instead of waiting for the heartbeat.
    const before = await loadLabState(userId);
    const beforeAt = before ? new Date(before.uploadedAt).getTime() : 0;
    if (await requestLabSync(userId, true)) {
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 300));
        const cur = await loadLabState(userId);
        if (cur && new Date(cur.uploadedAt).getTime() > beforeAt) break;
      }
    }
    const lab = await loadLabState(userId);
    const checked = checkChange(userId, body.token, lab, body.answers);
    if (!checked) return NextResponse.json({ error: "That drill expired · Start a new one" }, { status: 400 });
    const syncedAgo = lab ? formatLabAge(lab.uploadedAt).ago : null;
    if (!checked.passed) {
      // The student is waiting on the lab, so let it sync every few minutes for a while.
      if (lab) await touchLabLive(userId, LIVE_MINUTES).catch(() => {});
      return NextResponse.json({ ...checked, syncedAgo });
    }
    const graded = await gradeDrill(userId, body.token, body.answers ?? [], { changePassed: true });
    if (!graded) return NextResponse.json({ error: "That drill expired · Start a new one" }, { status: 400 });
    const recorded = await record(userId, graded, day);
    if (!recorded) return NextResponse.json({ error: "That drill expired · Start a new one" }, { status: 400 });
    return NextResponse.json({ ...checked, syncedAgo, ...recorded });
  }

  if (body.action === "finish") {
    if (typeof body.token !== "string") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    let graded;
    try {
      graded = await gradeDrill(userId, body.token, body.answers, { grader: apiKey ? responseGrader(apiKey) : undefined });
    } catch {
      return NextResponse.json({ error: "Could not mark your answer just now · Try again" }, { status: 503 });
    }
    if (!graded) return NextResponse.json({ error: "That drill expired · Start a new one" }, { status: 400 });
    // A wrong typed answer to the weekly CTF does not close it, the same as on the assistant side. Only giving up does.
    if (graded.entry.mode === "ctf" && body.final !== true && graded.review.every((r) => !r.correct)) {
      return NextResponse.json({ retry: true });
    }
    const recorded = await record(userId, graded, day);
    if (!recorded) return NextResponse.json({ error: "That drill expired · Start a new one" }, { status: 400 });
    return NextResponse.json(recorded);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
