import "server-only";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Daily Coach-question counters. The cap must be decided in the same statement
// that spends a question, so Postgres settles it under a row lock (or a bounded
// compare-and-set while the stored function is not yet installed). A per-process
// map is the last resort when Supabase is not configured.

const memoryUsage = new Map<string, { day: string; count: number }>();
const memoryLabCoach = new Map<string, { day: string; count: number }>();

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

// A Postgres function this code calls that the database has not got yet.
const missingFunction = (code?: string) => code === "PGRST202" || code === "42883";

export async function readUsage(userId: string, day = todayStamp()): Promise<number> {
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from("academy_coach_usage")
      .select("count")
      .eq("user_id", userId)
      .eq("day", day)
      .maybeSingle();
    if (typeof data?.count === "number") return data.count;
  }
  const row = memoryUsage.get(userId);
  return row && row.day === day ? row.count : 0;
}

export async function resetUsage(userId: string, day = todayStamp()) {
  memoryUsage.set(userId, { day, count: 0 });
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin.from("academy_coach_usage").upsert({
    user_id: userId,
    day,
    count: 0,
    updated_at: new Date().toISOString(),
  });
  if (error) console.error("academy_coach_usage reset failed", error.message);
}

/**
 * Claim one Coach question for today, or null when the student is at the cap.
 *
 * The cap has to be decided in the same statement that spends the question.
 * Read-check-call-write left the model call inside the window, so a handful of
 * requests fired together all read the same count, all passed, and all wrote
 * the same total: the daily limit held for one request at a time and for
 * nothing else. Postgres decides it now, under a row lock.
 *
 * `limit` is the base allowance plus today's drill bonus, so it is passed in.
 */
/**
 * Spends one unit of a daily counter, atomically, without a stored function.
 *
 * The atomic claim is a Postgres function that has to be run by hand, and
 * until it is this is the path every request takes -- so "read it, check it,
 * write it" would have been the rate limit having a hole in it rather than a
 * rate limit. Each write here is a single conditional statement instead: the
 * update only matches while the count is still what was read, so of two
 * requests arriving together exactly one lands and the loser reads again.
 *
 * The insert is the same bet on the primary key. Both are bounded, and
 * running out of tries refuses rather than spends, because the limit is the
 * thing being protected.
 */
async function claimCounter(
  table: "academy_coach_usage" | "academy_lab_coach_usage",
  match: Record<string, string>,
  limit: number
): Promise<number | null | "unavailable"> {
  if (!supabaseAdmin) return "unavailable";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    let read = supabaseAdmin.from(table).select("count");
    for (const [k, v] of Object.entries(match)) read = read.eq(k, v);
    const { data: row, error } = await read.maybeSingle();
    if (error) {
      console.error(`${table} read failed`, error.message);
      return "unavailable";
    }
    const used = typeof row?.count === "number" ? row.count : null;
    if (used !== null && used >= limit) return null;
    const next = (used ?? 0) + 1;
    const updated_at = new Date().toISOString();
    if (used === null) {
      const { error: insErr } = await supabaseAdmin.from(table).insert({ ...match, count: 1, updated_at });
      if (!insErr) return 1;
      // Somebody inserted first. Read again and take the update path.
      continue;
    }
    let write = supabaseAdmin.from(table).update({ count: next, updated_at });
    for (const [k, v] of Object.entries(match)) write = write.eq(k, v);
    // The condition. Nothing matches if the count moved under us.
    const { data: won, error: upErr } = await write.eq("count", used).select("count");
    if (upErr) {
      console.error(`${table} claim write failed`, upErr.message);
      return "unavailable";
    }
    if ((won ?? []).length) return next;
  }
  console.error(`${table} claim gave up after five attempts`);
  return null;
}

/**
 * Hands one unit back, atomically, the same way.
 */
async function releaseCounter(table: "academy_coach_usage" | "academy_lab_coach_usage", match: Record<string, string>): Promise<void> {
  if (!supabaseAdmin) return;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    let read = supabaseAdmin.from(table).select("count");
    for (const [k, v] of Object.entries(match)) read = read.eq(k, v);
    const { data: row, error } = await read.maybeSingle();
    if (error || typeof row?.count !== "number") return;
    if (row.count <= 0) return;
    let write = supabaseAdmin.from(table).update({ count: row.count - 1, updated_at: new Date().toISOString() });
    for (const [k, v] of Object.entries(match)) write = write.eq(k, v);
    const { data: won, error: upErr } = await write.eq("count", row.count).select("count");
    if (upErr) return;
    if ((won ?? []).length) return;
  }
}

export async function claimCoachQuestion(userId: string, limit: number, day = todayStamp()): Promise<number | null> {
  if (limit <= 0) return null;
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.rpc("academy_claim_coach_question", { p_user: userId, p_day: day, p_limit: limit });
    if (!error) {
      // null is the cap, not a failure: the conflict update was skipped.
      if (data === null) return null;
      if (typeof data === "number") {
        memoryUsage.set(userId, { day, count: data });
        return data;
      }
    }
    if (error && !missingFunction(error.code)) {
      console.error("academy_coach_usage claim failed", error.code, error.message);
      // Refusing would close Coach on a database hiccup.
    }
    // The function is not there yet, so this is the path every request takes.
    // Compare-and-set rather than read-check-write: the limit is the thing
    // being protected and a hole in it is not a fallback.
    const claimed = await claimCounter("academy_coach_usage", { user_id: userId, day }, limit);
    if (claimed !== "unavailable") {
      if (typeof claimed === "number") memoryUsage.set(userId, { day, count: claimed });
      return claimed;
    }
  }
  // No database at all. One process, one counter: it goes when the process
  // does, which is why it is the last resort rather than the fallback.
  const row = memoryUsage.get(userId);
  const used = row && row.day === day ? row.count : 0;
  if (used >= limit) return null;
  memoryUsage.set(userId, { day, count: used + 1 });
  return used + 1;
}

/** Hand a claimed question back after a failed model call. */
export async function releaseCoachQuestion(userId: string, day = todayStamp()): Promise<void> {
  const row = memoryUsage.get(userId);
  if (row && row.day === day) memoryUsage.set(userId, { day, count: Math.max(0, row.count - 1) });
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin.rpc("academy_release_coach_question", { p_user: userId, p_day: day });
  if (!error) return;
  if (!missingFunction(error.code)) console.error("academy_coach_usage release failed", error.code, error.message);
  // Without the function, hand it back the same conditional way, or a failed
  // turn would keep costing a question it never spent -- and two releases
  // landing together would both write the same lower number.
  await releaseCounter("academy_coach_usage", { user_id: userId, day });
}

/** The same claim for the per-lab cap, so one browser lab cannot spend the day. */
export async function claimLabCoachQuestion(userId: string, lab: string, limit: number, day = todayStamp()): Promise<number | null> {
  if (limit <= 0) return null;
  const key = `${userId}|${lab}`;
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.rpc("academy_claim_lab_coach_question", { p_user: userId, p_day: day, p_lab: lab, p_limit: limit });
    if (!error) {
      if (data === null) return null;
      if (typeof data === "number") {
        memoryLabCoach.set(key, { day, count: data });
        return data;
      }
    }
    if (error && !missingFunction(error.code)) {
      console.error("academy_lab_coach_usage claim failed", error.code, error.message);
    }
    // Same compare-and-set as the daily claim while the function is missing.
    const claimed = await claimCounter("academy_lab_coach_usage", { user_id: userId, day, lab }, limit);
    if (claimed !== "unavailable") {
      if (typeof claimed === "number") memoryLabCoach.set(key, { day, count: claimed });
      return claimed;
    }
  }
  const row = memoryLabCoach.get(key);
  const used = row && row.day === day ? row.count : 0;
  if (used >= limit) return null;
  memoryLabCoach.set(key, { day, count: used + 1 });
  return used + 1;
}

export async function releaseLabCoachQuestion(userId: string, lab: string, day = todayStamp()): Promise<void> {
  const key = `${userId}|${lab}`;
  const row = memoryLabCoach.get(key);
  if (row && row.day === day) memoryLabCoach.set(key, { day, count: Math.max(0, row.count - 1) });
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin.rpc("academy_release_lab_coach_question", { p_user: userId, p_day: day, p_lab: lab });
  if (!error) return;
  if (!missingFunction(error.code)) console.error("academy_lab_coach_usage release failed", error.code, error.message);
  await releaseCounter("academy_lab_coach_usage", { user_id: userId, day, lab });
}
