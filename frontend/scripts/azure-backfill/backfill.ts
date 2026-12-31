/**
 * One-time backfill: provision the Azure workspace + Sentinel pipeline for
 * students who are already Range Pro, so existing customers get what new ones
 * now get automatically on upgrade (the Stripe webhook -> lib/range-billing.ts).
 *
 *   npm run backfill:azure -- --dry-run        # list who would be provisioned
 *   npm run backfill:azure                      # provision for real
 *   npm run backfill:azure -- --limit 5         # only the first 5 (a trial run)
 *
 * Idempotent: ensureStudentWorkspace re-confirms a student who already has a
 * workspace and skips the work, so re-running after a partial failure is safe.
 * Sequential with a delay between students to stay well under Azure's ARM rate
 * limits.
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and the Azure
 * provisioning variables (HOSTED_LAB_ARC_* and HOSTED_LAB_AZURE_PROV_* / _DCE_ID)
 * from the environment, or from frontend/.env.local when present. These are the
 * same values Vercel holds for the Range project.
 */
import { readFileSync } from "node:fs";

// Load .env.local into process.env BEFORE importing the app libs below, since
// supabase-admin and the Azure config both read process.env when they load.
// Tolerates a missing file so preset-environment runs still work.
try {
  const text = readFileSync(new URL("../../.env.local", import.meta.url), "utf8");
  for (const line of text.split(/\r?\n/)) {
    if (!line.includes("=") || line.trimStart().startsWith("#")) continue;
    const i = line.indexOf("=");
    const key = line.slice(0, i).trim();
    const value = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = value;
  }
} catch {
  // No .env.local: rely on a preset environment.
}

const { supabaseAdmin } = await import("@/lib/supabase-admin");
const { ensureStudentWorkspace, mintProvisioningToken } = await import("@/lib/academy-azure");
const { subscriptionGrantsPro } = await import("@/lib/range-plan");

const dryRun = process.argv.includes("--dry-run");
const limitArg = process.argv.indexOf("--limit");
const limit = limitArg >= 0 ? Math.max(0, Number(process.argv[limitArg + 1]) || 0) : 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!supabaseAdmin) {
    console.error("SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_URL not set -- cannot read who is Pro.");
    process.exit(1);
  }

  // Provisioning being configured is checked up front rather than per student,
  // so a dry run against an unconfigured environment still says so.
  if (!dryRun && !(await mintProvisioningToken())) {
    console.error("Azure provisioning is not configured (or the provisioning SP token failed) -- nothing to do.");
    process.exit(1);
  }

  const { data, error } = await supabaseAdmin
    .from("academy_subscriptions")
    .select("user_id, email, status, current_period_end, canceled_at");
  if (error) {
    console.error("Could not read academy_subscriptions:", error.message);
    process.exit(1);
  }

  const pro = (data ?? []).filter((row) => subscriptionGrantsPro(row));
  const targets = limit > 0 ? pro.slice(0, limit) : pro;
  console.log(`${pro.length} paying Pro students; ${targets.length} in this run${dryRun ? " (dry run)" : ""}.`);
  console.log("Note: comped (RANGE_PRO_EMAILS) and class-seat students have no subscription row and are not included.\n");

  let ok = 0;
  let failed = 0;
  for (const row of targets) {
    const id8 = String(row.user_id).slice(0, 8);
    if (dryRun) {
      console.log(`would provision  ${id8}  ${row.email ?? "(no email)"}`);
      continue;
    }
    const result = await ensureStudentWorkspace(row.user_id, row.email ?? null);
    if (result === null) {
      console.error(`skipped ${id8}: provisioning not configured`);
      failed++;
    } else if (result.ok) {
      console.log(`ok       ${id8}  ${row.email ?? ""}  (${result.status})`);
      ok++;
    } else {
      console.error(`FAILED   ${id8}  ${row.email ?? ""}  (${result.detail ?? result.status})`);
      failed++;
    }
    await sleep(1500);
  }

  if (!dryRun) console.log(`\nDone. ${ok} provisioned, ${failed} failed.`);
}

await main();
