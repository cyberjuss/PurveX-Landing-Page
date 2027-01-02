/**
 * Does every Phase 2 case actually plant, grade and clean up on a real pod?
 *
 *   npm run check:case:live -- <userId>
 *
 * The companion to `check:case`. That one is pure: it proves the record each
 * plant is *designed* to emit passes the validate/grade contract. It says so
 * itself -- it cannot prove the PowerShell observes those values on a real
 * domain controller. This does exactly that. For every live week it runs the
 * real Case-Week<n>.ps1 on a student's pod over SSM, reads back the record the
 * script actually wrote, and checks three things against ground truth:
 *
 *   1. the record validates (the server would accept and store it),
 *   2. every one of the ten flags has a real observed answer (no blank or
 *      "undefined" leaking into the answer key), and
 *   3. the plant's own answers grade ten of ten (the hunt is winnable).
 *
 * Then it runs the plant's -Undo and confirms the cleanup reported success, so
 * a case that plants but cannot be torn down is caught here, not after it has
 * polluted a student's lab.
 *
 * Run it against a DEDICATED TEST account with a pod that is already running
 * (start one with `npm run check:lab-health` first, or from the portal). It
 * needs the lab's AWS credentials in the environment (the HOSTED_LAB_*
 * variables Vercel holds) and touches only that one account's pod. It plants
 * and tears down real telemetry on that pod, so never point it at a student
 * mid-course. Allow ~90s per week.
 *
 * Exit 0 when every live week plants, grades and cleans up; non-zero otherwise,
 * so it can gate a release or run on a schedule.
 */
import { plantCaseAndRead, cleanupCaseLab } from "@/lib/academy-hosted";
import { acceptedFlagAnswers, gradeCase } from "@/lib/academy-case-runs";
import { FLAG_IDS, LIVE_CASE_WEEK_SLUGS, isCaseRunRecord, type CaseRunRecord } from "@/lib/soc-case-record";

const userId = process.argv[2];
if (!userId) {
  console.error("usage: npm run check:case:live -- <userId>");
  process.exit(1);
}

// The live weeks, straight from the one source of truth, as the numbers the
// Case-Week<n>.ps1 scripts are named with.
const WEEKS = Array.from(LIVE_CASE_WEEK_SLUGS, (slug) => Number(slug.replace("week-", "")))
  .filter((n) => Number.isInteger(n))
  .sort((a, b) => a - b);

let failures = 0;
function t(name: string, ok: boolean, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "\x1b[32mok  \x1b[0m" : "\x1b[31mFAIL\x1b[0m"}  ${name}${detail ? `  (${detail})` : ""}`);
}

// A perfect answer sheet built from the record's own observed answers: the first
// accepted value for each flag. If the plant is self-consistent this grades 10/10.
function perfectSheet(rec: CaseRunRecord): Record<string, string> {
  const accepted = acceptedFlagAnswers(rec);
  const sheet: Record<string, string> = {};
  for (const id of FLAG_IDS) sheet[id] = accepted[id]?.[0] ?? "";
  return sheet;
}

async function main() {
  console.log(`case-live: ${WEEKS.length} live weeks against pod for ${userId}\n`);

  for (const week of WEEKS) {
    const script = `Case-Week${week}.ps1`;
    console.log(`--- week ${week} (${script}) ---`);

    const plant = await plantCaseAndRead(userId, script);
    if (plant.record === null) {
      // The pod not being ready is a run-setup problem, not a case defect, and
      // nothing past here can run, so say so plainly and stop.
      if (plant.reason === "lab-not-running" || plant.reason === "ssm-warming" || plant.reason === "lab-unavailable") {
        console.error(
          `\nCannot reach a ready pod for ${userId} (${plant.reason}). ` +
            `Start the lab first (npm run check:lab-health -- ${userId}, or the portal) and re-run.`,
        );
        process.exit(1);
      }
      t(`week ${week}: plant wrote a valid record`, false, plant.reason);
      continue;
    }

    const rec = plant.record;
    t(`week ${week}: record validates`, isCaseRunRecord(rec));

    const accepted = acceptedFlagAnswers(rec);
    const blank = FLAG_IDS.filter((id) => (accepted[id]?.length ?? 0) === 0);
    t(`week ${week}: every flag has an observed answer`, blank.length === 0, blank.length ? `blank: ${blank.join(",")}` : "");

    const graded = gradeCase(rec, perfectSheet(rec));
    t(`week ${week}: the plant's own answers grade 10/10`, graded.correct === 10 && graded.passed, `correct ${graded.correct}/${graded.total}`);

    const cleaned = await cleanupCaseLab(userId, script);
    t(`week ${week}: cleanup (-Undo) reported success`, cleaned);

    console.log("");
  }

  console.log(failures === 0 ? "\x1b[32mall live case checks passed\x1b[0m" : `\x1b[31m${failures} failed\x1b[0m`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("case-live crashed", err instanceof Error ? `${err.name}: ${err.message}` : err);
  process.exit(1);
});
