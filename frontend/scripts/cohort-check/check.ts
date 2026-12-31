/**
 * Does sponsored-class access and the workspace-sweep guard actually behave?
 *
 *   npm run check:cohort   (no database, no network)
 *
 * Two things ship together and both are easy to get subtly wrong:
 *   - A sponsored class (a partner like GovTech paying per seat) must keep its
 *     students Pro with NO 12-week clock, while a free cohort still expires.
 *   - The daily workspace sweep must refuse to run when an improbable share of
 *     workspaces read non-Pro (a Supabase outage reads as "nobody is Pro"),
 *     because teardown force-purges and there is no undo.
 *
 * Runs the real functions. The DB-backed path of cohortAccess is exercised
 * live against the GovTech roster separately; here it runs through the
 * in-memory store (supabaseAdmin is null with no service-role key), which
 * mirrors the same sponsored/expiry logic.
 */
import { cohortAccessFrom, cohortAccess, createClass, joinClass, setClassSponsored, COHORT_ACCESS_WEEKS } from "@/lib/academy-classes";
import { shouldRunWorkspaceSweep } from "@/lib/academy-azure";
import { rangeEntitlement } from "@/lib/range-plan";

let failures = 0;
function t(name: string, ok: boolean, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "\x1b[32mok  \x1b[0m" : "\x1b[31mFAIL\x1b[0m"}  ${name}${detail ? ` (${detail})` : ""}`);
}

const WEEK = 7 * 86_400_000;
const now = Date.now();

async function main() {
  // Offline: no comp, no admin, no subscription row, so the cohort branch is
  // the only thing that can grant Pro -- which is exactly what we are testing.
  process.env.RANGE_PRO_EMAILS = "";
  process.env.ACADEMY_ADMIN_EMAILS = "";

  console.log("\n-- cohortAccessFrom (the pure access rule) --");
  const sponsored = cohortAccessFrom(new Date().toISOString(), true);
  t("sponsored -> no expiry", sponsored.member && sponsored.sponsored && sponsored.until === null);
  const fresh = cohortAccessFrom(new Date(now - 1 * WEEK).toISOString(), false);
  t("free, joined 1wk ago -> still inside window", !!fresh.until && fresh.until.getTime() > now, fresh.until?.toISOString());
  const expired = cohortAccessFrom(new Date(now - (COHORT_ACCESS_WEEKS + 1) * WEEK).toISOString(), false);
  t(`free, joined ${COHORT_ACCESS_WEEKS + 1}wk ago -> expired`, !!expired.until && expired.until.getTime() < now, expired.until?.toISOString());

  console.log("\n-- shouldRunWorkspaceSweep (the mass-purge guard) --");
  t("1 of 10 lapsed -> run", shouldRunWorkspaceSweep(1, 10) === true);
  t("3 of 3 lapsed -> run (below the 4-min floor)", shouldRunWorkspaceSweep(3, 3) === true);
  t("4 of 5 lapsed -> refuse", shouldRunWorkspaceSweep(4, 5) === false);
  t("6 of 10 lapsed -> refuse", shouldRunWorkspaceSweep(6, 10) === false);
  t("4 of 20 lapsed -> run (not over half)", shouldRunWorkspaceSweep(4, 20) === true);
  t("10 of 20 lapsed -> run (exactly half, not over)", shouldRunWorkspaceSweep(10, 20) === true);
  t("0 of 0 -> run (nothing to do)", shouldRunWorkspaceSweep(0, 0) === true);

  console.log("\n-- cohortAccess + rangeEntitlement (the real functions, in-memory) --");
  const cls = await createClass("Test Cohort", "teacher@example.com");
  if (!cls) {
    t("createClass", false, "returned null");
    return;
  }
  const student = { id: "cohort-check-user-1", email: "s1@example.com", name: "Student One" };
  await joinClass(cls.id, student);

  const before = await cohortAccess(student.id);
  t("unsponsored member -> member, not sponsored, has expiry", before.member && !before.sponsored && !!before.until);
  const entBefore = await rangeEntitlement(student);
  t("unsponsored member -> Pro via class, with countdown", entBefore.plan === "pro" && entBefore.source === "class" && entBefore.until !== null, `${entBefore.plan}/${entBefore.source}/until=${entBefore.until}`);

  await setClassSponsored(cls.id, true);
  const after = await cohortAccess(student.id);
  t("after sponsoring -> sponsored, no expiry", after.member && after.sponsored && after.until === null);
  const entAfter = await rangeEntitlement(student);
  t("sponsored member -> Pro via class, NO countdown", entAfter.plan === "pro" && entAfter.source === "class" && entAfter.until === null, `${entAfter.plan}/${entAfter.source}/until=${entAfter.until}`);

  await setClassSponsored(cls.id, false);
  const entUnsponsored = await rangeEntitlement(student);
  t("un-sponsoring -> back to a countdown (still fresh join)", entUnsponsored.plan === "pro" && entUnsponsored.until !== null, `until=${entUnsponsored.until}`);

  const none = await cohortAccess("not-in-any-class");
  t("non-member -> no cohort access", !none.member && none.until === null);
  const entNone = await rangeEntitlement({ id: "not-in-any-class", email: "nobody@example.com", name: null });
  t("non-member -> free", entNone.plan === "free", entNone.plan);

  console.log(`\n${failures ? "\x1b[31m" : "\x1b[32m"}${failures} failure(s)\x1b[0m`);
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
