import { after, NextResponse } from "next/server";
import { isAcademyUnlocked } from "@/lib/academy-auth";
import {
  advanceReset,
  beginReset,
  canUseHostedLab,
  extendHostedLab,
  hostedLabLink,
  hostedLabsConfigured,
  hostedLabIdleStopMinutes,
  hostedLabIdleReadyMinutes,
  hostedLabSessionHours,
  hostedLabStatus,
  isAwsConfigError,
  labHours,
  linuxCredentials,
  LabHoursSpentError,
  PodSlotsFullError,
  startHostedLab,
  stopDueHostedLabs,
  stopOrphanedHostedLabs,
  stopHostedLab,
} from "@/lib/academy-hosted";
import { LabUsageUnreadableError, PodSlotsUnreadableError } from "@/lib/academy-store";
import { bindDcrToArcMachine, ensureStudentWorkspace } from "@/lib/academy-azure";
import { isRangePro, proRequired } from "@/lib/range-plan";
import { getAcademyStudent } from "@/lib/academy-student";

export const runtime = "nodejs";
export const maxDuration = 60;

// The lab button: status, start, open in the browser, extend, stop, reset.

// Two separate questions, and the commercial one is asked first. isRangePro
// is "did this account pay for a cloud lab"; canUseHostedLab is "can we hand
// one over right now" -- AWS configured, account inside the pilot allowlist.
// Asking the operational one first told a paying student their subscription
// was the problem whenever AWS config was missing, and told a free student
// nothing at all unless they happened to be in the pilot.
type Denied = { denied: "pro" | "unavailable" };
const isDenied = (v: unknown): v is Denied => typeof v === "object" && v !== null && "denied" in v;

async function auth(request: Request) {
  if (!(await isAcademyUnlocked())) return null;
  const student = await getAcademyStudent(request);
  if (!student) return null;
  if (!(await isRangePro(student))) return { denied: "pro" } as const;
  if (!canUseHostedLab(student.email)) return { denied: "unavailable" } as const;
  return student;
}

// Labs past their stop time are stopped whenever anyone checks their lab, at most
// every 5 minutes per server. The daily cron catches anything left overnight.
let lastSweep = 0;
function sweep() {
  if (Date.now() - lastSweep < 5 * 60_000) return;
  lastSweep = Date.now();
  after(() =>
    Promise.all([stopDueHostedLabs(), stopOrphanedHostedLabs()])
      .then(() => undefined)
      .catch(() => undefined)
  );
}

// The student's DCR binds to their Arc machine only after the pod has booted
// and registered, so the bind is attempted lazily off the status poll rather
// than at launch. bindDcrToArcMachine is a no-op once bound, before the machine
// exists, or when Azure provisioning is off; this just keeps it from running on
// every 60s poll. Users bound this process are dropped entirely, and the rest
// are rate-limited so a never-provisioned (or never-booted) lab is not retried
// each poll. Never blocks the response.
const bound = new Set<string>();
const lastBindAttempt = new Map<string, number>();
function tryBindDcr(userId: string, hasPod: boolean) {
  if (!hasPod || bound.has(userId)) return;
  const now = Date.now();
  if (now - (lastBindAttempt.get(userId) ?? 0) < 2 * 60_000) return;
  lastBindAttempt.set(userId, now);
  after(() =>
    bindDcrToArcMachine(userId)
      .then((done) => {
        if (done) bound.add(userId);
      })
      .catch(() => undefined)
  );
}

// One payload for the status read and for every action's reply. An action that
// answered with the bare lab status dropped the hours meter and the session
// length off the panel until the next read, so stopping a lab made its own
// hours disappear.
async function statusPayload(userId: string) {
  // The hours meter never decides whether an action worked. It is a reading on
  // the panel, and a start that succeeded must not report a failure because the
  // month's minutes could not be read.
  const [status, hours] = await Promise.all([hostedLabStatus(userId), labHours(userId).catch(() => null)]);
  // advanceReset both moves an in-progress reset forward by one step and
  // says whether one is still running -- `status` has nothing to show for
  // it, since an in-place reset leaves the instance "running" throughout.
  // A thrown LabHoursSpentError/LabUsageUnreadableError becomes a message
  // here rather than a failed request: a reset's own failure is something
  // the next poll reports, not something this read should itself fail on.
  const reset = await advanceReset(userId).catch((err) => ({
    resetting: false,
    error:
      err instanceof LabHoursSpentError || err instanceof LabUsageUnreadableError
        ? err.message
        : "Could not reset the lab. Try again.",
  }));
  return {
    available: true,
    ...status,
    ...(reset.resetting ? { resetting: true } : {}),
    ...(reset.error ? { error: reset.error } : {}),
    hoursUsed: hours ? Math.round(hours.used) : 0,
    // Minutes as well: a twenty-minute session rounds to nothing in hours, and
    // the panel shows a clock.
    minutesUsed: hours ? Math.round(hours.minutes) : 0,
    // hoursLeft is Infinity when the cap is off, which JSON turns into null --
    // the page reads null as "no cap to show", not "no hours left".
    hoursLimit: hours?.limit || null,
    hoursLeft: hours && Number.isFinite(hours.left) ? Math.round(hours.left) : null,
    sessionHours: hostedLabSessionHours(),
    idleStopMinutes: hostedLabIdleStopMinutes(),
    idleReadyMinutes: hostedLabIdleReadyMinutes(),
  };
}

export async function GET(request: Request) {
  if (!(await isAcademyUnlocked())) return NextResponse.json({ available: false });
  const student = await getAcademyStudent(request);
  if (!student) return NextResponse.json({ available: false });
  // available:false keeps every lab control off the page -- a Start button
  // that always 403s is worse than no button. locked:true rides along so the
  // one place it is worth selling, the Home Lab setup tab, can say what Pro
  // would give them. Checked before the pilot allowlist, since whether to
  // make the offer is a billing question, not an AWS one. Still conditional
  // on hosted labs existing at all: advertising a lab we cannot build is
  // worse than staying quiet.
  if (!(await isRangePro(student))) {
    return hostedLabsConfigured()
      ? NextResponse.json({ available: false, locked: true, upgrade: "/range/upgrade" })
      : NextResponse.json({ available: false });
  }
  // Pro, but this account is not in the pilot allowlist yet. available stays
  // false so no Start button appears -- it would only 503 -- but notEnabled
  // rides along so the lab surfaces can say why instead of showing a plain
  // "Offline" with a Start button that fails. A student left with the silent
  // version has no way to tell this apart from a lab they simply have not
  // started, which is how it reached support as "I cannot go online".
  if (!canUseHostedLab(student.email)) return NextResponse.json({ available: false, notEnabled: true });
  sweep();
  try {
    const payload = await statusPayload(student.id);
    // Bind the DCR to the Arc machine once the pod exists. "none" means there
    // is no instance, so there is no machine to bind to yet.
    tryBindDcr(student.id, payload.state !== "none");
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ available: true, state: "none", error: "Could not reach your lab · Try again in a minute" });
  }
}

export async function POST(request: Request) {
  const student = await auth(request);
  if (!student) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  // "Buy Pro" and "this is broken right now" are different answers, and a
  // paying student told to buy what they already bought has no way forward.
  if (isDenied(student)) {
    return student.denied === "pro"
      ? NextResponse.json(proRequired("Your own cloud lab"), { status: 403 })
      : NextResponse.json({ error: "Cloud labs are not switched on for this account yet · Email support@purvex.io" }, { status: 503 });
  }
  let action = "";
  try {
    action = String(((await request.json()) as { action?: unknown }).action || "");
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    if (action === "start") {
      await startHostedLab(student.id);
      // A cohort student reaches a lab start without a Stripe webhook ever having
      // fired, so this is the only moment their Sentinel workspace gets built.
      // Out of band and idempotent: a paying student already has one (a cheap
      // no-op), and a slow ARM call never holds up the lab start. The pod takes
      // ~20 min to boot before it tries to bind to the DCR, so provisioning
      // kicked off here has a head start on the bind.
      after(() =>
        ensureStudentWorkspace(student.id, student.email).catch((err) =>
          console.error("lazy workspace provision failed", student.id, err instanceof Error ? err.message : err)
        )
      );
    }
    // Not awaited. stopPod makes up to a handful of sequential AWS calls --
    // one describe plus up to two stop attempts (hibernate, then a plain
    // fallback) per machine in the pod -- and that chain, on top of the
    // status read this request already builds below, is what has timed the
    // whole request out in production (confirmed in Vercel's own runtime
    // errors: 30s and 300s task timeouts on this route). The student doesn't
    // need to wait on it: the instance's own state is what the next status
    // poll reads anyway, same as idle-stop already defers this same call.
    else if (action === "stop")
      after(() =>
        stopHostedLab(student.id).catch((err) =>
          console.error("hosted lab stop failed", student.id, err instanceof Error ? err.message : err)
        )
      );
    else if (action === "extend") await extendHostedLab(student.id);
    else if (action === "reset") await beginReset(student.id);
    else if (action === "open") {
      const url = await hostedLabLink(student.id);
      if (!url) return NextResponse.json({ error: "The lab is not running yet · Start it first" }, { status: 409 });
      return NextResponse.json({ url });
    } else if (action === "credentials") {
      // Asked for, never pushed. The Ubuntu desktop signs in on its own, so
      // this exists for the sudo prompt the domain-join lab runs into.
      const creds = await linuxCredentials(student.id);
      if (!creds) return NextResponse.json({ error: "The Ubuntu machine is not running yet" }, { status: 409 });
      return NextResponse.json(creds);
    } else return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    return NextResponse.json(await statusPayload(student.id));
  } catch (err) {
    // Running out of hours is not a fault, so it does not get the AWS wording
    // or the error log. 429 so the page can tell them apart from a real outage.
    if (err instanceof LabHoursSpentError) return NextResponse.json({ error: err.message, hoursSpent: true }, { status: 429 });
    // Every pod security group is taken. Not a fault either, and the fix is
    // ours (raise pod_slots and apply), so it is logged but worded for them.
    if (err instanceof PodSlotsFullError) {
      console.error("hosted lab pod slots exhausted");
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    // Our own missing migration, not AWS. Saying "try again in a minute" sends
    // them round a loop that cannot end until someone runs academy.sql.
    if (err instanceof PodSlotsUnreadableError) {
      console.error("hosted lab blocked: academy.sql has not been run", err.cause);
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    // The month could not be read, so the session was never charged. Refusing
    // is the honest answer: starting anyway hands out hours nothing counts.
    if (err instanceof LabUsageUnreadableError) {
      console.error("hosted lab blocked: lab hours unreadable", err.cause);
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    // Our AWS credentials or permissions are being rejected -- the whole lab
    // backend is down, not this one student's lab. "Try again in a minute" sends
    // them round a loop that cannot end until someone fixes the key, so say so.
    if (isAwsConfigError(err)) {
      console.error("hosted lab blocked: AWS credentials/permissions rejected", action, err instanceof Error ? err.message : err);
      return NextResponse.json(
        { error: "Cloud labs are temporarily unavailable · This is on our side, not you — try again later", unavailable: true },
        { status: 503 },
      );
    }
    console.error("hosted lab action failed", action, err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Your lab didn't accept that · Try again in a minute" }, { status: 502 });
  }
}
