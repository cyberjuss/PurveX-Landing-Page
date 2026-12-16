import { after, NextResponse } from "next/server";
import { checkGuess, hasMissionKey, missFeedback, missionReveal, needsLabForAnswer } from "@/lib/academy-answers";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import { labGate } from "@/lib/academy-mission-gate";
import { missesOf, REVEAL_AFTER, type MissionResult, type Results } from "@/lib/academy-score";
import { isClassAffiliated } from "@/lib/academy-classes";
import { challengeTitle, discordWinsConfigured, finishedChallenge, finishedChallenges, postWin } from "@/lib/academy-discord";
import { loadLabState, loadProfile, loadProgress, ProgressBusyError, updateProgress } from "@/lib/academy-store";
import { getAcademyStudent } from "@/lib/academy-student";

export const runtime = "nodejs";

// Challenge answers are checked and recorded here, never in the browser.
// The Answer/Problem/Solution box is sent only once it is earned.

// The answer box is withheld until the ticket is solved, or until the
// student has missed it REVEAL_AFTER times: past that, more guessing teaches
// nothing. Solving after the reveal scores nothing, since wrong is already 3.
const earned = (r: MissionResult | undefined) => Boolean(r && (r.solved || missesOf(r) >= REVEAL_AFTER));

async function auth(request: Request) {
  if (!(await isAcademyUnlocked())) return null;
  return getAcademyStudent(request);
}

export async function POST(request: Request) {
  const student = await auth(request);
  if (!student) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  let body: { id?: unknown; guess?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const id = String(body.id || "");
  const guess = String(body.guess || "").slice(0, 120);
  if (!hasMissionKey(id)) return NextResponse.json({ error: "Unknown mission" }, { status: 400 });
  if (!guess.trim()) return NextResponse.json({ error: "Type an answer first" }, { status: 400 });

  // The page waits for the lab first. This makes sure a solve always has it.
  const gate = await labGate(student, id);
  if (!gate.passed) return NextResponse.json({ blocked: true, gate });

  const lab = needsLabForAnswer(id) ? ((await loadLabState(student.id))?.snapshot ?? null) : null;
  const correct = checkGuess(id, guess, lab);
  // Graded against the row as it is at the moment of writing, so an answer
  // that overlaps another write (a second tab, the browser's sync) is never
  // erased and never counts a try twice. See updateProgress.
  const graded: { before: Results; next: MissionResult | null; already: MissionResult | null } = { before: {}, next: null, already: null };
  let results: Results;
  try {
    results = await updateProgress(student.id, student.email, (saved) => {
      const cur: MissionResult = saved[id] ?? { solved: false, wrong: 0, hint: false };
      graded.before = saved;
      graded.already = cur.solved ? cur : null;
      if (cur.solved) return null;
      const next: MissionResult = correct
        ? { ...cur, solved: true, at: new Date().toISOString() }
        : { ...cur, wrong: Math.min(3, cur.wrong + 1), misses: Math.min(REVEAL_AFTER, missesOf(cur) + 1), at: new Date().toISOString() };
      if (next.solved) delete next.flagged;
      graded.next = next;
      return { ...saved, [id]: next };
    });
  } catch (e) {
    console.error("mission answer not saved", student.id, id, e instanceof ProgressBusyError ? "busy" : e);
    return NextResponse.json({ error: "Could not save your answer · Try again" }, { status: 503 });
  }
  const { before, next, already } = graded;
  if (already) return NextResponse.json({ correct: true, result: already, reveal: missionReveal(id) });
  if (!next) return NextResponse.json({ error: "Could not save your answer · Try again" }, { status: 503 });
  // The solve that finished a whole challenge goes to the Discord's #wins,
  // for a student who opted in. After the response, so Discord being slow
  // or down never holds up their answer.
  const finished = correct ? finishedChallenge(before, results, id) : null;
  // A student who has not opted in is asked once, on the first challenge they
  // ever finish: the moment they most want to show someone. Nothing is posted
  // unless they say yes (/academy/api/share-win).
  let shareWin: { challenge: string; title: string } | null = null;
  if (finished && !(await isClassAffiliated(student.id, student.email))) {
    const profile = await loadProfile(student.id).catch(() => null);
    if (profile?.extras?.shareWins) after(() => postWin(profile.callMe || student.name || "", finished).then(() => undefined));
    else if (discordWinsConfigured() && finishedChallenges(before).length === 0) {
      shareWin = { challenge: finished, title: challengeTitle(finished) };
    }
  }
  return NextResponse.json({
    correct,
    result: next,
    reveal: earned(next) ? missionReveal(id) : null,
    feedback: correct ? null : missFeedback(id, guess, lab),
    ...(shareWin ? { shareWin } : {}),
  });
}

/** The boxes this student has earned, for missions restored on page load. */
export async function GET(request: Request) {
  const student = await auth(request);
  if (!student) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const ids = (new URL(request.url).searchParams.get("ids") ?? "").split(",").filter(hasMissionKey).slice(0, 40);
  const results = await loadProgress(student.id);
  const reveals = Object.fromEntries(ids.filter((id) => earned(results[id])).map((id) => [id, missionReveal(id)]));
  return NextResponse.json({ reveals });
}
