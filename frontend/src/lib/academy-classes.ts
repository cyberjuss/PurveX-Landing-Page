import "server-only";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Classes: each has its own passcode and an instructor, who sees the class at
// /academy/instructor. Admins (ACADEMY_ADMIN_EMAILS) create classes and see
// every class. Supabase when configured; per-process memory otherwise.

export type AcademyClass = { id: string; code: string; name: string; instructorEmail: string; createdAt: string; sponsored: boolean };
export type ClassMember = { userId: string; email: string | null; name: string | null; joinedAt: string };

const memoryClasses = new Map<string, AcademyClass>();
const memoryMembers = new Map<string, ClassMember[]>();

export const normalizeClassCode = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "-");
const lower = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

export function isAcademyAdmin(email: string | null): boolean {
  const admins = (process.env.ACADEMY_ADMIN_EMAILS ?? "").split(",").map(lower).filter(Boolean);
  return Boolean(email) && admins.includes(lower(email));
}

const fromRow = (r: Record<string, unknown>): AcademyClass => ({
  id: String(r.id),
  code: String(r.code),
  name: String(r.name),
  instructorEmail: String(r.instructor_email),
  createdAt: String(r.created_at),
  sponsored: Boolean(r.sponsored),
});

export async function findClassByCode(input: string): Promise<AcademyClass | null> {
  const code = normalizeClassCode(input);
  if (!/^[A-Z0-9-]{6,40}$/.test(code)) return null;
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.from("academy_classes").select("*").eq("code", code).maybeSingle();
    if (!error && data) return fromRow(data);
    if (error) console.error("academy_classes read failed", error.message);
  }
  return [...memoryClasses.values()].find((c) => c.code === code) ?? null;
}

/** Every class this person can see: all of them for an admin, their own for an instructor. */
export async function classesFor(email: string | null): Promise<AcademyClass[]> {
  if (!email) return [];
  const admin = isAcademyAdmin(email);
  if (supabaseAdmin) {
    const q = supabaseAdmin.from("academy_classes").select("*").order("created_at", { ascending: false });
    // Emails are stored lowercased, so an exact match is enough.
    const { data, error } = admin ? await q : await q.eq("instructor_email", lower(email));
    if (!error && data) return data.map(fromRow);
    if (error) console.error("academy_classes list failed", error.message);
  }
  return [...memoryClasses.values()].filter((c) => admin || lower(c.instructorEmail) === lower(email));
}

/** A readable code from the class name, plus six random characters so it cannot be
 *  guessed or brute-forced (~2 billion combinations). */
function makeCode(name: string) {
  const word = name.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().split(" ")[0]?.slice(0, 12) || "CLASS";
  const tail = randomBytes(12).toString("base64").replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 6).padEnd(6, "X");
  return normalizeClassCode(`${word.length >= 2 ? word : "CLASS"}-${tail}`);
}

export async function createClass(name: string, instructorEmail: string): Promise<AcademyClass | null> {
  for (let tries = 0; tries < 3; tries++) {
    const cls: AcademyClass = { id: crypto.randomUUID(), code: makeCode(name), name, instructorEmail: lower(instructorEmail), createdAt: new Date().toISOString(), sponsored: false };
    if (!supabaseAdmin) {
      if ([...memoryClasses.values()].some((c) => c.code === cls.code)) continue;
      memoryClasses.set(cls.id, cls);
      return cls;
    }
    const { data, error } = await supabaseAdmin
      .from("academy_classes")
      .insert({ id: cls.id, code: cls.code, name: cls.name, instructor_email: cls.instructorEmail, created_at: cls.createdAt })
      .select("*")
      .single();
    if (!error && data) return fromRow(data);
    // A code clash retries with a new code. Anything else is a real failure.
    if (error && !/duplicate|unique/i.test(error.message)) {
      console.error("academy_classes insert failed", error.message);
      return null;
    }
  }
  return null;
}

/** Enroll a student in a class, moving them out of any other. Returns true when
 *  this is their first time in this class, so the caller can welcome them once. */
export async function joinClass(classId: string, student: { id: string; email: string | null; name: string | null }): Promise<boolean> {
  const member: ClassMember = { userId: student.id, email: student.email, name: student.name, joinedAt: new Date().toISOString() };
  // A student belongs to exactly one class. Clicking a new client's link moves
  // them here rather than leaving them in two rosters, so each client's roster
  // stays clean. Labs and the MCP key are per-student and untouched by this.
  const alreadyInMemory = (memoryMembers.get(classId) ?? []).some((m) => m.userId === student.id);
  for (const [cid, list] of memoryMembers) {
    if (cid === classId) continue;
    const pruned = list.filter((m) => m.userId !== student.id);
    if (pruned.length !== list.length) memoryMembers.set(cid, pruned);
  }
  const list = (memoryMembers.get(classId) ?? []).filter((m) => m.userId !== student.id);
  memoryMembers.set(classId, [...list, member]);
  if (!supabaseAdmin) return !alreadyInMemory;
  // Was the student already in this class? Decides whether to welcome them.
  const { data: existing } = await supabaseAdmin.from("academy_class_members").select("user_id").eq("class_id", classId).eq("user_id", student.id).maybeSingle();
  const already = Boolean(existing);
  // Drop any membership in other classes, then add this one.
  const { error: moveError } = await supabaseAdmin.from("academy_class_members").delete().eq("user_id", student.id).neq("class_id", classId);
  if (moveError) console.error("academy_class_members move failed", moveError.message);
  const { error } = await supabaseAdmin
    .from("academy_class_members")
    .upsert({ class_id: classId, user_id: student.id, email: student.email, name: student.name }, { onConflict: "class_id,user_id", ignoreDuplicates: true });
  if (error) console.error("academy_class_members upsert failed", error.message);
  return !already;
}

/** Every class, for the weekly retention job. Server only. */
export async function allClasses(): Promise<AcademyClass[]> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.from("academy_classes").select("*").order("created_at", { ascending: false });
    if (!error && data) return data.map(fromRow);
    if (error) console.error("academy_classes list-all failed", error.message);
    return [];
  }
  return [...memoryClasses.values()];
}

/** Delete a class and its roster. Students keep their own progress and labs. */
export async function deleteClass(classId: string): Promise<boolean> {
  memoryClasses.delete(classId);
  memoryMembers.delete(classId);
  if (!supabaseAdmin) return true;
  // academy_class_members has an on-delete-cascade FK, so the roster goes with it.
  const { error } = await supabaseAdmin.from("academy_classes").delete().eq("id", classId);
  if (error) {
    console.error("academy_classes delete failed", error.message);
    return false;
  }
  return true;
}

/** True when the student is already on any class roster. */
// A cohort seat is free access for a fixed stretch, not forever. After this a
// student is dropped to the free Explore tier and emailed to get Pro or stay
// free (see the cohort-expiry cron).
export const COHORT_ACCESS_WEEKS = 12;
const COHORT_ACCESS_MS = COHORT_ACCESS_WEEKS * 7 * 86_400_000;

/** A student's cohort standing, from their earliest class membership.
 *  - `member` false: on no roster, so no cohort access at all.
 *  - `sponsored` true: their class is paid for by a partner (GovTech), so they
 *    are Pro with no clock -- `until` is null and access ends only when the
 *    class is un-sponsored (then the daily sweeps reclaim their resources).
 *  - otherwise a free cohort: Pro until COHORT_ACCESS_WEEKS after they joined,
 *    carried in `until`. The earliest join is used, so moving classes never
 *    extends the clock. */
export type CohortAccess = { member: boolean; sponsored: boolean; until: Date | null };

/** The pure part: given the earliest join and whether the class is sponsored,
 *  what access does the student have? Sponsored means no clock (until null),
 *  otherwise 12 weeks from joining. Separated so the rule can be checked without
 *  a database. */
export function cohortAccessFrom(joinedAt: string, sponsored: boolean): CohortAccess {
  return { member: true, sponsored, until: sponsored ? null : new Date(new Date(joinedAt).getTime() + COHORT_ACCESS_MS) };
}

export async function cohortAccess(userId: string): Promise<CohortAccess> {
  const none: CohortAccess = { member: false, sponsored: false, until: null };
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from("academy_class_members")
      .select("joined_at, academy_classes(sponsored)")
      .eq("user_id", userId)
      .order("joined_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) {
      console.error("cohort access lookup failed", error.message);
      return none;
    }
    if (!data?.joined_at) return none;
    const rel = (data as { academy_classes?: unknown }).academy_classes;
    const clsRow = Array.isArray(rel) ? rel[0] : rel;
    const sponsored = Boolean((clsRow as { sponsored?: unknown } | undefined)?.sponsored);
    return cohortAccessFrom(data.joined_at, sponsored);
  }
  let joined: string | null = null;
  let classId: string | null = null;
  for (const [cid, list] of memoryMembers) {
    for (const m of list) {
      if (m.userId === userId && (!joined || m.joinedAt < joined)) {
        joined = m.joinedAt;
        classId = cid;
      }
    }
  }
  if (!joined) return none;
  const sponsored = Boolean(classId && memoryClasses.get(classId)?.sponsored);
  return cohortAccessFrom(joined, sponsored);
}

/** Turn a class's partner sponsorship on or off. On keeps every roster member
 *  Pro with no expiry; off lets the daily sweeps reclaim their labs and Sentinel
 *  workspaces on the next run. */
export async function setClassSponsored(classId: string, sponsored: boolean): Promise<boolean> {
  const mem = memoryClasses.get(classId);
  if (mem) memoryClasses.set(classId, { ...mem, sponsored });
  if (!supabaseAdmin) return Boolean(mem);
  const { error } = await supabaseAdmin.from("academy_classes").update({ sponsored }).eq("id", classId);
  if (error) {
    console.error("academy_classes sponsored update failed", error.message);
    return false;
  }
  return true;
}

/** Every roster seat across all classes, for the expiry cron. */
export async function allClassMembers(): Promise<ClassMember[]> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from("academy_class_members")
      .select("user_id, email, name, joined_at");
    if (error) {
      console.error("all class members read failed", error.message);
      return [];
    }
    return (data ?? []).map((r) => ({ userId: r.user_id, email: r.email, name: r.name, joinedAt: r.joined_at }));
  }
  return [...memoryMembers.values()].flat();
}

export async function isClassMember(userId: string): Promise<boolean> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.from("academy_class_members").select("class_id").eq("user_id", userId).limit(1);
    if (!error) return Boolean(data?.length);
    console.error("academy_class_members lookup failed", error.message);
  }
  return [...memoryMembers.values()].some((list) => list.some((m) => m.userId === userId));
}

/** Runs at least one class. Narrower than classesFor: an admin who instructs
 *  nothing is not an instructor, even though classesFor shows them every class. */
export async function isClassInstructor(email: string | null | undefined): Promise<boolean> {
  if (!email) return false;
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.from("academy_classes").select("id").eq("instructor_email", lower(email)).limit(1);
    if (!error) return Boolean(data?.length);
    console.error("academy_classes instructor lookup failed", error.message);
  }
  return [...memoryClasses.values()].some((c) => lower(c.instructorEmail) === lower(email));
}

/**
 * Discord and the rest of the individual-Pro-only features assume someone with
 * nobody else to coordinate through. A class member has an instructor for that,
 * and an instructor already has their class as the way they reach students, so
 * neither needs Range's own Discord. True for either role, student or instructor.
 */
export async function isClassAffiliated(userId: string, email: string | null | undefined): Promise<boolean> {
  return (await isClassMember(userId)) || (await isClassInstructor(email));
}

export async function classMembers(classId: string): Promise<ClassMember[]> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.from("academy_class_members").select("user_id, email, name, joined_at").eq("class_id", classId);
    if (!error && data) return data.map((r) => ({ userId: r.user_id, email: r.email, name: r.name, joinedAt: r.joined_at }));
    if (error) console.error("academy_class_members read failed", error.message);
  }
  return memoryMembers.get(classId) ?? [];
}
