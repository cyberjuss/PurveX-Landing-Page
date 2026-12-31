import "server-only";
import { after } from "next/server";
import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID } from "crypto";
import {
  DescribeInstancesCommand,
  DescribeSecurityGroupsCommand,
  EC2Client,
  RunInstancesCommand,
  StartInstancesCommand,
  StopInstancesCommand,
  TerminateInstancesCommand,
} from "@aws-sdk/client-ec2";
import { DescribeInstanceInformationCommand, GetCommandInvocationCommand, SendCommandCommand, SSMClient } from "@aws-sdk/client-ssm";
import { NodeHttpHandler } from "@smithy/node-http-handler";
import { LAB_SCRIPT_HASHES } from "@/lib/lab-script-hashes";
import {
  addLabMinutes,
  hostedLabsWithNoSession,
  LabUsageUnreadableError,
  claimLabSessionEnd,
  claimPodSlot,
  deleteHostedLab,
  hostedLabsDueToStop,
  hostedLabsIdleSince,
  hostedLabsRunning,
  loadHostedLab,
  loadLabState,
  loadResetState,
  POD_RESERVED,
  readLabMinutes,
  saveHostedLab,
  saveResetState,
  type HostedLabResetState,
  type HostedLabRow,
} from "@/lib/academy-store";
import { createLabKey } from "@/lib/academy-keys";
import { isCaseRunRecord, type CaseRunRecord } from "@/lib/soc-case-record";
import { isRangePro } from "@/lib/range-plan";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { throttle } from "@/lib/auth-guard";

// Hosted labs: each student's own two-machine pod in AWS. A Windows domain
// controller cloned from the image lab-environment/hosted builds, and an Ubuntu
// server beside it on the same small network. On first boot the domain
// controller links itself to the student with a lab key and installs the same
// sync task a self-hosted lab uses, so Coach, the MCP server, missions and the
// portfolio see it the same way. Students open both machines in the browser
// through the Guacamole gateway with one signed link.
//
// Isolation is the pod's security group, one per student, created by Terraform
// and picked by slot number (see claimPodSlot). The two machines in a pod reach
// each other on every port and nothing else on the network: no student's lab can
// see another's, and nothing on the internet can open a connection to either
// machine. This key cannot create or change a security group, so that shape
// holds even if it leaks.

export type HostedLabState = "none" | "starting" | "ready" | "stopping" | "stopped";
export type HostedLabStatus = {
  state: HostedLabState;
  stopAt: string | null;
  startedAt: string | null;
  firstBoot: boolean;
  instanceType: string;
  /** True once the pod has an Ubuntu server too, so the UI can offer both machines. */
  linux: boolean;
};

function cfg() {
  // Trimmed: a value pasted or piped into Vercel can carry a stray line break.
  const e = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith("HOSTED_LAB_")).map(([k, v]) => [k, (v ?? "").trim()]));
  return {
    region: e.HOSTED_LAB_REGION || "us-east-1",
    accessKeyId: e.HOSTED_LAB_AWS_ACCESS_KEY_ID || "",
    secretAccessKey: e.HOSTED_LAB_AWS_SECRET_ACCESS_KEY || "",
    ami: e.HOSTED_LAB_AMI || "",
    subnet: e.HOSTED_LAB_SUBNET || "",
    securityGroup: e.HOSTED_LAB_SECURITY_GROUP || "",
    instanceType: e.HOSTED_LAB_INSTANCE_TYPE || "t3.medium",
    /** The Ubuntu server beside the domain controller. Unset means pods are built
     *  with the domain controller alone, which is what they were before. */
    linuxAmi: e.HOSTED_LAB_LINUX_AMI || "",
    linuxInstanceType: e.HOSTED_LAB_LINUX_INSTANCE_TYPE || "t3.small",
    /** How many pod security groups Terraform made. A pod takes one while it
     *  exists, so this is also the cap on students holding a lab at once. */
    podSlots: Math.max(0, Number(e.HOSTED_LAB_POD_SLOTS) || 0),
    /** Gives each lab the SSM agent role, so Range can fire Shift incidents into it. */
    instanceProfile: e.HOSTED_LAB_INSTANCE_PROFILE || "",
    gatewayUrl: (e.HOSTED_LAB_GATEWAY_URL || "").replace(/\/+$/, ""),
    gatewayKey: e.HOSTED_LAB_GATEWAY_KEY || "",
    secret: e.HOSTED_LAB_SECRET || "",
    syncUrl: (e.HOSTED_LAB_SYNC_URL || "https://purvex.io").replace(/\/+$/, ""),
    sessionHours: Math.min(8, Math.max(1, Number(e.HOSTED_LAB_SESSION_HOURS) || 3)),
    /** Hours of lab a subscription buys per week, counted Monday to Monday in
     *  UTC. Without a cap a student can restart a session every day
     *  indefinitely, and the AWS bill for that passes what they pay us. 0 turns
     *  the cap off. The old monthly variable is still read so an environment
     *  that sets it keeps a cap rather than silently losing one. */
    weeklyHours: Math.max(0, Number(e.HOSTED_LAB_WEEKLY_HOURS || e.HOSTED_LAB_MONTHLY_HOURS) || 20),
    /** Minutes with nobody at the keyboard before the pod stops itself. The
     *  student gets the rest of the session back, so a forgotten lab costs them
     *  what they used rather than the whole session. 0 turns it off. */
    idleStopMinutes: Math.max(0, Number(e.HOSTED_LAB_IDLE_STOP_MINUTES) || 20),
    /** Minutes a lab the student has never opened may sit before it stops
     *  itself. The same as the idle window unless it is set, because the
     *  panel promises one number and a lab that outlives it reads as broken.
     *  It was briefly longer, to protect a pod still building -- but the
     *  build is protected properly now, by the pod starting its own clock
     *  when the lab is ready and by the grace below, so a second number
     *  bought nothing and contradicted the screen. */
    unopenedStopMinutes: Math.max(0, Number(e.HOSTED_LAB_UNOPENED_STOP_MINUTES) || Number(e.HOSTED_LAB_IDLE_STOP_MINUTES) || 20),
    /** Days a lab may sit untouched before it is terminated. Its disks bill
     *  every month whether or not anyone signs in, so a lab nobody has opened
     *  since this long ago is pure cost. 0 turns reclaiming off. */
    idleDays: Math.max(0, Number(e.HOSTED_LAB_IDLE_DAYS) || 21),
    emails: (e.HOSTED_LAB_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    /** Azure Arc onboarding. When every field is set, each pod connects to Azure
     *  Arc on first boot so its logs reach the student's own Sentinel workspace.
     *  The client secret lives here, in Range's server env, and never touches a
     *  pod: Range mints a short-lived onboarding token with it and passes only
     *  that token into the first-boot script. Unset means pods build exactly as
     *  before, with no Arc step. */
    arc: {
      tenantId: e.HOSTED_LAB_ARC_TENANT_ID || "",
      subscriptionId: e.HOSTED_LAB_ARC_SUBSCRIPTION_ID || "",
      clientId: e.HOSTED_LAB_ARC_CLIENT_ID || "",
      clientSecret: e.HOSTED_LAB_ARC_CLIENT_SECRET || "",
      resourceGroup: e.HOSTED_LAB_ARC_RESOURCE_GROUP || "",
      location: e.HOSTED_LAB_ARC_LOCATION || "eastus",
    },
  };
}

/** Arc onboarding values that reach a pod. Note what is NOT here: the client
 *  secret. Only the short-lived token travels into the first-boot script, so a
 *  student who is administrator on the pod and reads its UserData gets a token
 *  that expires within the hour and can do nothing but onboard a machine to one
 *  resource group. */
export type ArcOnboard = {
  token: string;
  tenantId: string;
  subscriptionId: string;
  resourceGroup: string;
  location: string;
  resourceName: string;
  studentId: string;
  correlationId: string;
};

/** Mints a short-lived Azure AD access token for `azcmagent connect`, using the
 *  Arc onboarding service principal. Returns null when Arc is not configured or
 *  the token call fails, so the pod simply builds without the Arc step rather
 *  than failing to launch. The service principal should hold only the "Azure
 *  Connected Machine Onboarding" role, scoped to the student resource group, so
 *  this token's blast radius is one RG and onboarding alone. */
async function mintArcToken(userId: string): Promise<ArcOnboard | null> {
  const a = cfg().arc;
  if (!a.tenantId || !a.subscriptionId || !a.clientId || !a.clientSecret || !a.resourceGroup) return null;
  try {
    const res = await fetch(`https://login.microsoftonline.com/${a.tenantId}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: a.clientId,
        client_secret: a.clientSecret,
        // The onboarding token is an ARM token; azcmagent accepts it for connect.
        scope: "https://management.azure.com/.default",
      }),
    });
    if (!res.ok) {
      console.error("mintArcToken: token endpoint returned", res.status);
      return null;
    }
    const data = (await res.json()) as { access_token?: string };
    if (!data.access_token) return null;
    return {
      token: data.access_token,
      tenantId: a.tenantId,
      subscriptionId: a.subscriptionId,
      resourceGroup: a.resourceGroup,
      location: a.location,
      // One Arc machine per student, named so the DCR/workspace plumbing can find it.
      resourceName: `casefile-${userId.slice(0, 8)}`,
      studentId: userId,
      correlationId: randomUUID(),
    };
  } catch (err) {
    console.error("mintArcToken: threw", err instanceof Error ? `${err.name}: ${err.message}` : err);
    return null;
  }
}

/** A span of hours as a student would say it: minutes below an hour, and at
 *  most one decimal above. Printing the raw number put "0.3999999999999986
 *  of your 20" on the screen, because the hours left are one float minus
 *  another, and asked for a session of "0.5 hours" rather than 30 minutes. */
function spanText(hours: number): string {
  const mins = Math.round(hours * 60);
  if (mins < 60) return `${mins} ${mins === 1 ? "minute" : "minutes"}`;
  const hrs = Math.round(hours * 10) / 10;
  return `${hrs} ${hrs === 1 ? "hour" : "hours"}`;
}

/** Thrown when a student has spent their month, or has so little left that a
 *  session could not finish booting on it. The route turns it into a 429 with
 *  this message, which is written for the student rather than the log. */
export class LabHoursSpentError extends Error {
  constructor(public readonly used: number, public readonly limit: number, session = 0) {
    const left = Math.max(0, limit - used);
    // Under a minute is no time at all. Naming it would offer the student a
    // number they cannot start anything with, so it reads as spent instead.
    const usable = session > 0 && Math.round(left * 60) >= 1;
    super(
      // Short, because it also shows in a one-paragraph red strip in the lab
      // panel. What is left comes first: it is the number they act on.
      usable
        ? `Only ${spanText(left)} of lab time left this week, and a session needs ${spanText(session)}. Hours reset Monday, or email support@purvex.io.`
        : `Your ${limit} lab hours are used for this week. Hours reset Monday, or email support@purvex.io.`
    );
    this.name = "LabHoursSpentError";
  }
}

/**
 * Hours used and left this week: what finished sessions cost, plus what the
 * one in hand has run so far. The number counts up while the lab is on and
 * stops when it stops, which is the only reading a student ever tried to
 * read off it.
 */
export async function labHours(userId: string): Promise<{ used: number; limit: number; left: number; minutes: number }> {
  const limit = cfg().weeklyHours;
  const closed = await readLabMinutes(userId);
  const row = await loadHostedLab(userId).catch(() => null);
  // stopAt is null on a lab that is not in a session, so there is nothing
  // running to add.
  const live = row?.stopAt ? sessionMinutes(row) : 0;
  const minutes = closed + live;
  const used = minutes / 60;
  return { used, limit, left: limit ? Math.max(0, limit - used) : Infinity, minutes };
}

/** Charges one session against the month, or refuses when nothing is left.
 *  Charged when a session starts rather than when it ends: a lab that is never
 *  stopped cleanly would otherwise cost us the hours and never record them. */
/**
 * Minutes this session has been up, which is what a lab costs.
 *
 * Hours used to be reserved: a session took its three hours the moment it
 * started and handed back whatever was left when it stopped. It was honest
 * arithmetic and nobody could read it. The meter jumped three hours on Start,
 * the number on the panel was not hours anybody had spent, and a session that
 * ended badly left the reservation behind.
 *
 * Now a lab costs the time it was actually up. updatedAt is the last write to
 * the row, and nothing writes it between a start and a stop, so it is when
 * this session began. Capped at a session's length, because a row that was
 * somehow never closed should not bill a week.
 */
export function sessionMinutes(row: HostedLabRow, now = Date.now()): number {
  const from = Date.parse(row.updatedAt);
  if (!Number.isFinite(from)) return 0;
  return Math.max(0, Math.min(cfg().sessionHours * 60, Math.round((now - from) / 60_000)));
}

/**
 * Charges what this session used. Called behind claimLabSessionEnd, so two
 * stops landing together cannot bill the same session twice.
 */
async function chargeElapsed(userId: string, row: HostedLabRow): Promise<void> {
  if (!cfg().weeklyHours) return;
  const minutes = sessionMinutes(row);
  if (minutes <= 0) return;
  await addLabMinutes(userId, minutes).catch((err) => {
    console.error("lab hours charge failed", err instanceof Error ? err.message : err);
    return 0;
  });
}

/**
 * Ends the session a row is in, and bills it, exactly once.
 *
 * Every way a lab stops has to come through here, because clearing the stop
 * time is what ends a session and billing is what paid for it. They were
 * separate: stopHostedLab did both, and the sweep that stops a lab at the end
 * of its own session just wrote stopAt null -- so the most ordinary stop
 * there is, a session reaching its own end, cost nothing at all.
 *
 * The claim is one conditional write, so two stops landing together cannot
 * bill the same session twice. Charged from the row as it was read, because
 * winning the claim moves updatedAt, which is the start the charge measures
 * from.
 */
async function endSession(userId: string, row: HostedLabRow): Promise<void> {
  if (!row.stopAt) return;
  if (await claimLabSessionEnd(userId, row.stopAt)) await chargeElapsed(userId, row);
}

// A domain controller alone can take up to 20 minutes to boot and finish
// promoting the forest (the build screen says as much). A session shorter
// than this was handed out silently -- no idle, orphan, or lapsed-Pro log,
// just the ordinary due-sweep -- and stopped the machine before it ever
// finished becoming a domain, which is what "AD won't let me log in" turned
// out to be. Refusing the start instead costs nothing: no session opened, no
// hours charged.
const MIN_USEFUL_SESSION_MINUTES = 30;

/**
 * Refuses a start when the week is spent, or when what's left could not
 * finish a build, and says how long the session may run for otherwise. A
 * student with forty minutes left gets forty minutes, not a three-hour
 * session they cannot pay for.
 */
async function sessionLengthMs(userId: string): Promise<number> {
  const c = cfg();
  const full = c.sessionHours * 3600_000;
  if (!c.weeklyHours) return full;
  const { used, limit } = await labHours(userId);
  if (used >= limit) throw new LabHoursSpentError(Math.round(used), limit);
  const minHours = MIN_USEFUL_SESSION_MINUTES / 60;
  const left = limit - used;
  if (left < minHours) throw new LabHoursSpentError(Math.round(used * 10) / 10, limit, minHours);
  return Math.min(full, left * 3600_000);
}

/** How long one session runs before the lab stops itself. The briefing and the
 *  panel both state it, so it comes from the same config the stop clock uses
 *  rather than a number written down twice. */
export const hostedLabSessionHours = (): number => cfg().sessionHours;

/** Minutes of nobody at the keyboard before the lab stops itself. The briefing
 *  states it, so it comes from the same config the stop uses. */
export const hostedLabIdleStopMinutes = (): number => cfg().idleStopMinutes;

/** How old the session itself has to be before idle-stop is even eligible to
 *  fire (shouldStopIdle's build grace, on top of the idle window). Without
 *  this the briefing's idle-stop line reads as broken: a student who idles
 *  for exactly idleStopMinutes early in a session sees nothing happen,
 *  because the session itself is not old enough yet. */
export const hostedLabIdleReadyMinutes = (): number => cfg().idleStopMinutes + IDLE_BUILD_GRACE_MINUTES;

export function hostedLabsConfigured(): boolean {
  const c = cfg();
  return Boolean(c.accessKeyId && c.secretAccessKey && c.ami && c.subnet && c.securityGroup && c.gatewayUrl && /^[0-9a-f]{32}$/i.test(c.gatewayKey) && /^[0-9a-f]{64}$/i.test(c.secret));
}

/** Pilot allowlist: HOSTED_LAB_EMAILS lists who may use a hosted lab, or "*" for everyone. */
export function canUseHostedLab(email: string | null): boolean {
  if (!hostedLabsConfigured()) return false;
  const { emails } = cfg();
  return emails.includes("*") || Boolean(email && emails.includes(email.toLowerCase()));
}

// Neither client below set a request timeout, so a single AWS call that hung
// (a network blip on their side, a slow retry) sat on the socket until this
// whole route's 30-second budget ran out, and a Lambda killed mid-call never
// gets a clean error back to the browser -- the student just sees "Could not
// reach Range." A short, bounded timeout turns that silent hang into a fast,
// catchable failure instead, which every caller here already handles.
const awsRequestHandler = () => new NodeHttpHandler({ connectionTimeout: 3_000, requestTimeout: 5_000 });

let client: EC2Client | null = null;
function ec2() {
  const c = cfg();
  client ??= new EC2Client({
    region: c.region,
    credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
    maxAttempts: 2,
    requestHandler: awsRequestHandler(),
  });
  return client;
}

// ---- secrets ------------------------------------------------------------

function sealPassword(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(cfg().secret, "hex"), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ct].map((b) => b.toString("base64url")).join(".");
}

function openPassword(sealed: string): string {
  const [iv, tag, ct] = sealed.split(".").map((p) => Buffer.from(p, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", Buffer.from(cfg().secret, "hex"), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

/** Meets the domain's complexity rule and never needs quoting. */
const newPassword = () => `Pvx-${randomBytes(12).toString("base64url").replace(/[-_]/g, "x")}-9k`;

// ---- first boot -----------------------------------------------------------

const ps = (v: string) => `'${v.replace(/'/g, "''")}'`;

/**
 * The keys every pod would otherwise share, re-rolled so this student's forest
 * has its own.
 *
 * Each pod is cloned from one image, so without this every student's domain has
 * the same `krbtgt` key and the same directory-restore password. A student who
 * dumped `krbtgt` from their own domain controller would hold a golden-ticket
 * key for everyone else's. The security groups are what stop them using it, and
 * this is what makes those groups the outer layer rather than the only one.
 *
 * `krbtgt` is reset twice on purpose. Active Directory keeps the previous key
 * and still accepts tickets signed with it, so one reset leaves the image's
 * shared key working; the second reset is what evicts it. Resetting twice in
 * quick succession is the thing to avoid in a real forest with several domain
 * controllers, because the second reset can outrun replication. There is one
 * domain controller here, nothing to replicate to, and no tickets issued yet.
 *
 * Neither secret is kept. Nothing in Range or the lab content uses either one:
 * the restore password exists for a recovery mode no student enters, and
 * `krbtgt` is never typed. Active Directory also ignores the password handed to
 * a `krbtgt` reset and generates its own, so these are rolled on the machine
 * rather than passed in -- EC2 user data can be read back from inside the
 * instance, and a secret nobody needs should not be sitting there.
 */
function rekeyLines(): string[] {
  return [
    "# Give this student's forest its own krbtgt key and restore password.",
    "$rand = { -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ }) }",
    "try {",
    "  foreach ($pass in 1, 2) {",
    "    Set-ADAccountPassword -Identity krbtgt -Reset -NewPassword (ConvertTo-SecureString (& $rand) -AsPlainText -Force) -ErrorAction Stop",
    '    Write-Host "krbtgt reset $pass of 2"',
    "    if ($pass -eq 1) { Start-Sleep -Seconds 20 }",
    "  }",
    "  # The domain controller is holding tickets signed with the key we just replaced.",
    "  & klist.exe purge -li 0x3e7 | Out-Null",
    "  & klist.exe purge | Out-Null",
    "} catch {",
    '  Write-Host "krbtgt reset failed: $($_.Exception.Message)"',
    "}",
    "try {",
    '  & ntdsutil.exe "set dsrm password" "reset password on server null" (& $rand) q q | Out-Null',
    '  Write-Host "directory restore password reset"',
    "} catch {",
    '  Write-Host "restore password reset failed: $($_.Exception.Message)"',
    "}",
  ];
}

/**
 * PowerShell that refuses a downloaded lab script we did not publish.
 *
 * Three paths put a file on a pod and run it as SYSTEM: the build script on
 * first boot, the ticket repair, and each Incident-*.ps1 that Shift fires.
 * All three download from the site over TLS, which proves only that the bytes
 * came from the server answering to the name. A hijacked deployment, a leaked
 * token or a mis-issued certificate would each serve a file a pod would run.
 *
 * Build-Environment.ps1 solves this for its own self-update with a signature,
 * because the pod has to judge the download on its own. Here it does not: the
 * command comes from Range through SSM, on a channel AWS authenticates with
 * our credentials, so the expected hash can travel inside the command. Nobody
 * who controls what the web server serves can reach it.
 *
 * Hashed over LF-normalised UTF-8, like the signature, because the checkout a
 * hash was generated from may have CRLF where the site serves LF.
 *
 * `pathVar` is the PowerShell variable already holding the downloaded file's
 * path. `published` is the path under public/lab-scripts, which is the key
 * npm run sign:lab-script writes.
 */
export function verifyDownloaded(pathVar: string, published: string): string {
  const want = LAB_SCRIPT_HASHES[published];
  // A script with no published hash is a deploy mistake, not a pod's problem.
  // Throwing here fails the action with a line in our log, rather than sending
  // a command that can never pass.
  if (!want) throw new Error(`no published hash for lab-scripts/${published}; run npm run sign:lab-script`);
  return [
    `$t=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes(${pathVar})) -replace "\`r\`n","\`n"`,
    "$sha=[Security.Cryptography.SHA256]::Create()",
    'try { $h=[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($t))).Replace("-","").ToLower() } finally { $sha.Dispose() }',
    `if($h -ne '${want}'){ throw "${published} is not the published copy (got $h)" }`,
  ].join("; ");
}

/** PowerShell EC2 runs once, on the lab's first boot. Builds PurveX Financial
 *  and installs the same sync task a self-hosted lab gets. */
export function firstBootScript(key: string, password: string, url: string, arc?: ArcOnboard | null): string {
  return [
    "<powershell>",
    '$dir = "C:\\ProgramData\\PurveX"',
    "New-Item -ItemType Directory -Path $dir -Force | Out-Null",
    'Start-Transcript -Path "$dir\\first-boot.log" -Append',
    "# Active Directory takes a minute or two after boot.",
    "for ($i = 0; $i -lt 60; $i++) { try { Import-Module ActiveDirectory -ErrorAction Stop; Get-ADDomain -ErrorAction Stop | Out-Null; break } catch { Start-Sleep -Seconds 10 } }",
    // Get-ADDomain answering means AD is reachable, not that a password write
    // against it will succeed yet -- a change made within the next few seconds
    // of that can still throw. This had no retry and no -ErrorAction Stop, so
    // a throw here logged itself and the script carried on to build the rest
    // of the lab, which still reached "ready": a pod that answered the brief
    // perfectly while running the image's own baked-in password underneath,
    // which is not the one Guacamole was handed. NLA then failed against it,
    // and whatever the student saw next was the student's problem to explain.
    // The reset and the never-expire flag are set together and only counted as
    // done when BOTH succeed: Administrator must never age past the domain's max
    // password age (its default 42 days), or a long-lived pod demands a change
    // at logon that the student has no password for. Without this flag every pod
    // that got a clean reset still locked its student out about six weeks later.
    `for ($pwi = 0; $pwi -lt 18; $pwi++) { try { Set-ADAccountPassword -Identity Administrator -Reset -NewPassword (ConvertTo-SecureString ${ps(password)} -AsPlainText -Force) -ErrorAction Stop; Set-ADUser -Identity Administrator -PasswordNeverExpires $true -ErrorAction Stop; break } catch { if ($pwi -eq 17) { Write-Host "Administrator password reset never took: $($_.Exception.Message)" }; Start-Sleep -Seconds 10 } }`,
    // Prefer the script Range serves now over the copy baked into the image. A
    // ticket added to the script after the image was built is otherwise missing
    // from every pod cloned from it, with nothing that ever repairs it. The
    // baked copy stays the fallback, so a lab still gets built when the download
    // fails.
    '$build = "$dir\\image\\Build-Environment.ps1"',
    "[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12",
    "try {",
    '  $latest = "$dir\\image\\Build-Environment.latest.ps1"',
    `  Invoke-WebRequest -Uri ${ps(`${url}/lab-scripts/Build-Environment.ps1`)} -OutFile $latest -UseBasicParsing -TimeoutSec 60`,
    // A 404 or a redirect saves an HTML page over the script, and a lab built
    // from that has no objects at all. The marker is a function only the current
    // script has, so this also refuses a copy too old to plant the tickets.
    // The hash first: anything that is not the copy this deployment published
    // throws, and the catch below falls back to the image's own script. The
    // marker stays too, because it is what says a fallback copy is new enough
    // to plant the tickets.
    `  ${verifyDownloaded("$latest", "Build-Environment.ps1")}`,
    '  if (-not ((Get-Content -LiteralPath $latest -Raw).Contains("Ensure-CTFChallengeData"))) { throw "that download is not Build-Environment.ps1" }',
    "  $build = $latest",
    "} catch {",
    '  Write-Host "using the image build script: $($_.Exception.Message)"',
    "}",
    "# Link it to this student, the same way the Range download does.",
    // The needles are named once and used twice, because the fallback has to
    // link the same way the first attempt did.
    `$keyNeedle = ${ps(`[string]$PurvexKey = ""`)}`,
    `$urlNeedle = ${ps(`[string]$PurvexUrl = ""`)}`,
    `$keyValue = ${ps(`[string]$PurvexKey = ${ps(key)}`)}`,
    `$urlValue = ${ps(`[string]$PurvexUrl = ${ps(url)}`)}`,
    "$link = { param($p) (Get-Content -LiteralPath $p -Raw).Replace($keyNeedle, $keyValue).Replace($urlNeedle, $urlValue) }",
    "$text = & $link $build",
    // Parsed after the key is written in, not only after the download. The
    // marker above says the right file arrived; this says linking did not
    // break it on the way past. It did once, quietly: the needle Replace
    // looks for also sat inside the script's own updater, so a pod wrote
    // itself a file PowerShell refused, built nothing, and sat on "Linking
    // to Range" until its hours ran out. The image's copy builds an older
    // lab, which beats building none.
    "$lerr = $null",
    "[void][System.Management.Automation.Language.Parser]::ParseInput($text, [ref]$null, [ref]$lerr)",
    'if ($lerr.Count) { Write-Host "the linked copy will not parse, so falling back to the image script"; $text = & $link "$dir\\image\\Build-Environment.ps1" }',
    'New-Item -ItemType Directory -Path "$dir\\hosted" -Force | Out-Null',
    'Set-Content -LiteralPath "$dir\\hosted\\Build-Environment.ps1" -Value $text -Encoding UTF8',
    // Build it, rather than -InstallSync. That flag returns before the build, so
    // a hosted pod held only the objects its image happened to be baked with. A
    // linked copy plants the ticket objects, sends the first snapshot and installs
    // the Coach sync task at the end of a normal build, so this one run does what
    // -InstallSync did and the build besides.
    //
    // The lab accounts' initial password is rolled on the machine and kept
    // nowhere: every lab account must change it at next logon and nobody signs in as one.
    // Shaped so it clears the domain's complexity rule every time.
    '$labPw = "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"',
    "try {",
    '  & "$dir\\hosted\\Build-Environment.ps1" -IncludeCTF -InitialPassword (ConvertTo-SecureString $labPw -AsPlainText -Force)',
    "} catch {",
    '  Write-Host "lab build failed: $($_.Exception.Message)"',
    "}",
    // Onboard to Azure Arc so the domain controller ships its Security log and
    // Sysmon events to the student's own Sentinel workspace. Only a short-lived
    // onboarding token reaches the pod -- never a reusable secret -- and the
    // token can do nothing but register a machine into one resource group. The
    // data collection rule is bound to the machine by tag (Azure Policy), which
    // deploys the Azure Monitor Agent and starts collection; nothing here needs
    // the agent or a workspace key. A failure only skips telemetry: the lab is
    // still built and still syncs to Range over HTTPS.
    ...arcLines(arc),
    // Last, so nothing else in first boot runs across a Kerberos key change. The
    // sync that follows talks to Range over HTTPS and does not use Kerberos.
    ...rekeyLines(),
    "Stop-Transcript",
    "</powershell>",
  ].join("\r\n");
}

/** The Azure Arc connect step for first boot, or nothing when Arc is not
 *  configured. The token is the only secret that reaches the pod and it is
 *  short-lived and onboarding-scoped (see {@link mintArcToken}). */
function arcLines(arc?: ArcOnboard | null): string[] {
  if (!arc) return [];
  const azcm = '"$env:ProgramFiles\\AzureConnectedMachineAgent\\azcmagent.exe"';
  return [
    "try {",
    `  if (Test-Path ${azcm}) {`,
    // --access-token: an AAD token Range minted, so no secret is stored here.
    // --tags carry the student id, which the data collection rule binds on.
    `    & ${azcm} connect --access-token ${ps(arc.token)} --tenant-id ${ps(arc.tenantId)} --subscription-id ${ps(arc.subscriptionId)} --resource-group ${ps(arc.resourceGroup)} --location ${ps(arc.location)} --resource-name ${ps(arc.resourceName)} --correlation-id ${ps(arc.correlationId)} --cloud AzureCloud --tags ${ps(`student=${arc.studentId},casefile=lab`)}`,
    '    Write-Host "Azure Arc connect finished"',
    "  } else {",
    '    Write-Host "Azure Arc agent is not installed on this image; skipping telemetry onboarding"',
    "  }",
    "} catch {",
    '  Write-Host "Azure Arc connect failed: $($_.Exception.Message)"',
    "}",
  ];
}

/** Thrown when every pod security group is taken. Raising var.pod_slots in
 *  Terraform and applying again makes more; they cost nothing while empty. */
export class PodSlotsFullError extends Error {
  constructor() {
    super("Every lab slot is in use right now. Try again in a few minutes, or email support@purvex.io.");
    this.name = "PodSlotsFullError";
  }
}

// ---- pod security group ---------------------------------------------------
// Terraform makes casefile-pod-0 .. casefile-pod-N, each one a group only one
// student's two machines ever share. We look the slot's group up by name rather
// than keeping a list of ids in the environment, and cache it: the ids never
// change once Terraform has made them.

const podGroupIds = new Map<number, string>();

async function podSecurityGroup(slot: number): Promise<string> {
  const cached = podGroupIds.get(slot);
  if (cached) return cached;
  const name = `casefile-pod-${slot}`;
  // Both the name and our own tag, so this can only ever find a group Terraform
  // made for a pod. A group named the same in some other VPC would be refused by
  // RunInstances anyway, but matching on the tag means it is never even picked.
  const out = await ec2().send(
    new DescribeSecurityGroupsCommand({
      Filters: [
        { Name: "group-name", Values: [name] },
        { Name: "tag:casefile-pod", Values: ["true"] },
      ],
    })
  );
  const id = out.SecurityGroups?.[0]?.GroupId;
  if (!id) throw new Error(`No security group named ${name}. Raise pod_slots in Terraform and apply.`);
  podGroupIds.set(slot, id);
  return id;
}

// ---- the Ubuntu server ----------------------------------------------------

const sh = (v: string) => `'${v.replace(/'/g, `'\\''`)}'`;

/**
 * Cloud-init for the Ubuntu server, which boots standalone: its own local
 * account, its own services, not joined to the domain. Joining it is a lab the
 * student does by hand, so this only gets them as far as the starting line --
 * the domain controller is in /etc/hosts and the tools a join needs are already
 * installed, and the rest is theirs to work out.
 *
 * DNS is left pointing at the Amazon resolver on purpose. AWS exempts its own
 * resolver from security group rules, so name resolution and apt keep working
 * on a pod whose egress is 80 and 443 only -- and pointing resolution at the
 * domain controller instead is the first real step of the join.
 */
export function linuxCloudInit(dcIp: string, password: string): string {
  return [
    "#!/bin/bash",
    "set -x",
    "exec > /var/log/purvex-first-boot.log 2>&1",
    "hostnamectl set-hostname web01",
    // The domain controller by name, so the student can reach it before they fix DNS.
    `echo ${sh(`${dcIp} dc01.purvexfinancial.local dc01`)} >> /etc/hosts`,
    `echo ${sh("127.0.0.1 web01 web01.purvexfinancial.local")} >> /etc/hosts`,
    // The account the browser signs in with. Guacamole signs in with a password
    // and the Canonical image turns password logins off, so put it back in a file
    // that sorts ahead of the image's own: sshd keeps the first setting it reads.
    "id -u student >/dev/null 2>&1 || useradd -m -s /bin/bash -G sudo student",
    `echo ${sh(`student:${password}`)} | chpasswd`,
    `echo ${sh("PasswordAuthentication yes")} > /etc/ssh/sshd_config.d/00-purvex.conf`,
    `echo ${sh("PermitRootLogin no")} >> /etc/ssh/sshd_config.d/00-purvex.conf`,
    "systemctl restart ssh || systemctl restart sshd",
    // The tools the domain-join lab needs, plus what Tier 1 work on a Linux box
    // takes. Installed now so the lab does not depend on apt being reachable.
    "export DEBIAN_FRONTEND=noninteractive",
    "apt-get update -y",
    "apt-get install -y --no-install-recommends realmd sssd sssd-tools adcli samba-common-bin krb5-user packagekit oddjob oddjob-mkhomedir libnss-sss libpam-sss ldap-utils smbclient dnsutils net-tools auditd cron curl",
    // Packet capture for the Week 3 labs. Wireshark asks at install time whether
    // non-root users may capture, and a noninteractive install answers no, which
    // leaves dumpcap without the capability and the tool listing no interfaces.
    // Preseed yes, then put student in the group the postinst grants capture to.
    `echo ${sh("wireshark-common wireshark-common/install-setuid boolean true")} | debconf-set-selections`,
    "apt-get install -y --no-install-recommends tcpdump tshark wireshark nmap",
    "usermod -aG wireshark student",
    // A real IDS for the Week 3 detection-writing lab. Disabled at boot so it
    // never runs the package's own default config: the student starts it
    // themselves, pointed at only their own one-line rule, which keeps it
    // from burning CPU on a full default ruleset nobody asked it to load.
    // The rules file is writable without sudo, since editing a rule should
    // not need root even though capturing packets with it does.
    "apt-get install -y --no-install-recommends suricata",
    "systemctl disable --now suricata || true",
    "mkdir -p /etc/suricata/rules",
    "touch /etc/suricata/rules/local.rules",
    "chmod 0666 /etc/suricata/rules/local.rules",
    // The nightly settlement job, which is what the Week 3 challenge captures.
    // It signs in to the directory with an LDAP simple bind, and a simple bind
    // puts the password on the wire in the clear. It then reads the batch off
    // the share, which Windows does not encrypt by default, so the file body is
    // readable too. The account and password are planted to match INC-1057 in
    // Build-Environment.ps1 and must stay in step with it.
    //
    // Root-only so the credentials are not lying in front of the student. sudo
    // still reads it: this is a lab prop and the capture is the intended route.
    `echo ${sh("#!/bin/sh")} > /usr/local/bin/settlement-push.sh`,
    `echo ${sh("DC=dc01")} >> /usr/local/bin/settlement-push.sh`,
    `echo ${sh("ACCT=svc-settlements")} >> /usr/local/bin/settlement-push.sh`,
    `echo ${sh("PASS=Autumn2026")} >> /usr/local/bin/settlement-push.sh`,
    `echo ${sh('ldapsearch -x -H ldap://$DC -D "$ACCT@purvexfinancial.local" -w "$PASS" -b "DC=purvexfinancial,DC=local" "(sAMAccountName=$ACCT)" dn > /dev/null 2>&1')} >> /usr/local/bin/settlement-push.sh`,
    // -D Finance rather than a path, so no backslash has to survive the shell.
    `echo ${sh('smbclient //$DC/Shares -U "$ACCT%$PASS" -D Finance -c "get settlement-batch-0930.csv /tmp/settlement-batch-0930.csv" > /dev/null 2>&1')} >> /usr/local/bin/settlement-push.sh`,
    "chmod 0700 /usr/local/bin/settlement-push.sh",
    // Every three minutes, so there is always something to catch, and on demand
    // so nobody has to sit watching an idle capture wait for the timer.
    `echo ${sh("*/3 * * * * root /usr/local/bin/settlement-push.sh")} > /etc/cron.d/purvex-settlement`,
    "chmod 0644 /etc/cron.d/purvex-settlement",
    `echo ${sh("student ALL=(root) NOPASSWD: /usr/local/bin/settlement-push.sh")} > /etc/sudoers.d/purvex-settlement`,
    "chmod 0440 /etc/sudoers.d/purvex-settlement",
    "systemctl enable --now cron || true",
    // A member server with nothing to serve is a thin lab, so it has a web server
    // and a database to look after, the way a real one would.
    "apt-get install -y --no-install-recommends nginx",
    "systemctl enable --now nginx",
    `echo ${sh("web01 -- PurveX Financial internal")} > /var/www/html/index.html`,
    // A desktop, so the Ubuntu half is a machine you look at rather than a
    // terminal. XFCE because it runs in the memory a lab instance has, and
    // xrdp because the gateway already speaks RDP to the domain controller and
    // the pod group already allows 3389 to both machines.
    //
    // Recommends are left in here: a desktop without them comes up missing the
    // session bits that make it usable.
    "apt-get install -y xfce4 xfce4-goodies xrdp dbus-x11 x11-xserver-utils",
    // xrdp reads this to decide what to start. The image's default tries the
    // system session, which on a server install is nothing.
    `echo ${sh("#!/bin/sh")} > /etc/xrdp/startwm.sh`,
    `echo ${sh("export XDG_SESSION_DESKTOP=xfce")} >> /etc/xrdp/startwm.sh`,
    `echo ${sh("export XDG_CURRENT_DESKTOP=XFCE")} >> /etc/xrdp/startwm.sh`,
    `echo ${sh("exec startxfce4")} >> /etc/xrdp/startwm.sh`,
    "chmod +x /etc/xrdp/startwm.sh",
    `echo ${sh("xfce4-session")} > /home/student/.xsession`,
    "chown student:student /home/student/.xsession",
    // xrdp reads the machine certificate, which is root-owned by default.
    // A browser, because a desktop without one is a desktop that cannot reach
    // the web -- which is most of what the egress rules on this pod are for.
    // Mozilla's own .deb rather than the snap: the snap is a quarter of a
    // gigabyte and takes the better part of a minute to open the first time on
    // an instance this size, which reads as a broken lab.
    "install -d -m 0755 /etc/apt/keyrings",
    "curl -fsSL https://packages.mozilla.org/apt/repo-signing-key.gpg -o /etc/apt/keyrings/packages.mozilla.org.asc",
    `echo ${sh("deb [signed-by=/etc/apt/keyrings/packages.mozilla.org.asc] https://packages.mozilla.org/apt mozilla main")} > /etc/apt/sources.list.d/mozilla.list`,
    // Without the pin, apt prefers Ubuntu's firefox package, which is a stub
    // that pulls the snap back in.
    `echo ${sh("Package: *")} > /etc/apt/preferences.d/mozilla`,
    `echo ${sh("Pin: origin packages.mozilla.org")} >> /etc/apt/preferences.d/mozilla`,
    `echo ${sh("Pin-Priority: 1000")} >> /etc/apt/preferences.d/mozilla`,
    "apt-get update -y",
    "apt-get install -y firefox || apt-get install -y --no-install-recommends epiphany-browser",
    // The desktop asks xdg which browser to open a link with, and on a server
    // install the answer is nothing.
    "update-alternatives --install /usr/bin/x-www-browser x-www-browser /usr/bin/firefox 200 || true",
    "xdg-settings set default-web-browser firefox.desktop || true",
    // On the desktop itself, so it is the first thing the student sees.
    "install -d -m 0755 -o student -g student /home/student/Desktop",
    "cp /usr/share/applications/firefox.desktop /home/student/Desktop/firefox.desktop 2>/dev/null || true",
    "chown student:student /home/student/Desktop/firefox.desktop 2>/dev/null || true",
    "chmod +x /home/student/Desktop/firefox.desktop 2>/dev/null || true",
    "adduser xrdp ssl-cert || true",
    "systemctl enable --now xrdp",
    "echo first boot finished",
  ].join("\n");
}

// ---- AWS ------------------------------------------------------------------

// AWS writes this as e.g. "User initiated (2026-11-11 18:00:00 GMT)". The
// parenthesised part is the only clock that says when the CURRENT state
// began, which is what lets hostedLabStatus notice a stop that has been
// "stopping" for far longer than hibernate ever legitimately takes.
function parseStateTransition(reason: string | undefined): number | null {
  const m = reason?.match(/\(([^)]+)\)/);
  const ms = m ? Date.parse(m[1]) : NaN;
  return Number.isFinite(ms) ? ms : null;
}

// AWS errors that mean our own credentials, permissions or config are wrong --
// not that the student's lab is merely still coming up. None of these fix
// themselves on a retry, so the surfaces that classify a failure treat them as
// "temporarily unavailable, on us" rather than "give it a moment".
const AWS_CONFIG_ERROR_NAMES = new Set([
  "InvalidClientTokenId",
  "AuthFailure",
  "UnrecognizedClientException",
  "SignatureDoesNotMatch",
  "AccessDenied",
  "AccessDeniedException",
  "UnauthorizedOperation",
  "CredentialsProviderError",
]);
export function isAwsConfigError(err: unknown): boolean {
  const name = (err as { name?: string } | null)?.name;
  return typeof name === "string" && AWS_CONFIG_ERROR_NAMES.has(name);
}

async function describe(instanceId: string) {
  const out = await ec2().send(new DescribeInstancesCommand({ InstanceIds: [instanceId] }));
  const inst = out.Reservations?.[0]?.Instances?.[0];
  // LaunchTime is when this machine last started, which is the only clock an
  // orphan sweep can trust: the row it is judging is the row that is wrong.
  return inst
    ? {
        state: inst.State?.Name ?? "unknown",
        privateIp: inst.PrivateIpAddress ?? null,
        startedAt: inst.LaunchTime ? inst.LaunchTime.getTime() : null,
        stateSince: parseStateTransition(inst.StateTransitionReason),
      }
    : null;
}

/**
 * Builds a student's pod: their domain controller, then the Ubuntu server beside
 * it in the same security group.
 *
 * The domain controller is saved before the Ubuntu server is launched, so a
 * failure on the second machine leaves a working one-machine pod rather than an
 * EC2 instance nothing in the database knows about. A pod with no Ubuntu server
 * is what every pod was before, and the rest of this file treats it that way.
 */
async function launch(userId: string, sessionMs: number): Promise<HostedLabRow> {
  const c = cfg();

  // The slot picks the security group that isolates this pod. Without a pool
  // configured yet, fall back to the shared group and a single machine: that is
  // how labs ran before pods, and it keeps a half-finished rollout working.
  const slot = c.podSlots ? await claimPodSlot(userId, c.podSlots) : null;
  if (c.podSlots && slot === null) throw new PodSlotsFullError();
  const securityGroup = slot === null ? c.securityGroup : await podSecurityGroup(slot);

  const key = await createLabKey(userId);
  const password = newPassword();
  // Minted per launch; null when Arc is not configured, so the pod builds as
  // before. The token is short-lived and onboarding-scoped, so it being inside
  // the (student-readable) UserData is bounded: it expires within the hour and
  // can only register a machine into the one resource group.
  const arc = await mintArcToken(userId);
  const tags = (role: string) => [
    { Key: "Name", Value: `casefile-${role}-${userId.slice(0, 8)}` },
    { Key: "casefile-lab", Value: "true" },
    { Key: "casefile-user", Value: userId },
    { Key: "casefile-role", Value: role },
  ];
  const out = await ec2().send(
    new RunInstancesCommand({
      ImageId: c.ami,
      InstanceType: c.instanceType as never,
      MinCount: 1,
      MaxCount: 1,
      SubnetId: c.subnet,
      SecurityGroupIds: [securityGroup],
      UserData: Buffer.from(firstBootScript(key, password, c.syncUrl, arc)).toString("base64"),
      // Never throttled to 20% CPU. Costs a little more only under long heavy load.
      CreditSpecification: { CpuCredits: "unlimited" },
      // Stop keeps memory on disk, so the lab resumes with the student's windows still open.
      HibernationOptions: { Configured: true },
      MetadataOptions: { HttpTokens: "required", HttpPutResponseHopLimit: 1 },
      InstanceInitiatedShutdownBehavior: "stop",
      // The SSM agent role, so Shift incidents can be fired into the lab. Omitted when not set up.
      ...(c.instanceProfile ? { IamInstanceProfile: { Name: c.instanceProfile } } : {}),
      TagSpecifications: [
        { ResourceType: "instance", Tags: tags("dc") },
        { ResourceType: "volume", Tags: tags("dc") },
      ],
    })
  );
  const dc = out.Instances?.[0];
  const instanceId = dc?.InstanceId;
  if (!instanceId) throw new Error("AWS did not return an instance.");

  const row: HostedLabRow = {
    instanceId,
    passwordEnc: sealPassword(password),
    // However much of the week is left, up to a session. A student with forty
    // minutes gets forty minutes rather than a three-hour window they cannot
    // pay for and a stop that arrives early with no explanation.
    stopAt: new Date(Date.now() + sessionMs).toISOString(),
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    linuxInstanceId: null,
    // Both set together once the Ubuntu server is up. A password with no machine
    // to use it on would only be a stale secret sitting in the database.
    linuxPasswordEnc: null,
    podSlot: slot,
  };
  await saveHostedLab(userId, row);

  // The Ubuntu server needs the domain controller's address, which RunInstances
  // has already assigned. A private address survives stop and start, so writing
  // it into the Ubuntu server's /etc/hosts once at first boot is enough.
  if (!c.linuxAmi || slot === null || !dc.PrivateIpAddress) return row;
  const linux = await launchLinux(securityGroup, dc.PrivateIpAddress, tags("linux")).catch((err) => {
    console.error("pod Ubuntu server failed to launch", err instanceof Error ? err.message : err);
    return null;
  });
  if (!linux) return row;
  const full = { ...row, linuxInstanceId: linux.instanceId, linuxPasswordEnc: sealPassword(linux.password) };
  await saveHostedLab(userId, full);
  return full;
}

/** The Ubuntu half of a pod. No hibernation: xrdp hands back a fresh session on
 *  reconnect anyway, and a plain stop is one less thing to go wrong. */
async function launchLinux(
  securityGroup: string,
  dcIp: string,
  tags: { Key: string; Value: string }[]
): Promise<{ instanceId: string; password: string }> {
  const c = cfg();
  const password = newPassword();
  const out = await ec2().send(
    new RunInstancesCommand({
      ImageId: c.linuxAmi,
      InstanceType: c.linuxInstanceType as never,
      MinCount: 1,
      MaxCount: 1,
      SubnetId: c.subnet,
      SecurityGroupIds: [securityGroup],
      UserData: Buffer.from(linuxCloudInit(dcIp, password)).toString("base64"),
      CreditSpecification: { CpuCredits: "unlimited" },
      MetadataOptions: { HttpTokens: "required", HttpPutResponseHopLimit: 1 },
      InstanceInitiatedShutdownBehavior: "stop",
      ...(c.instanceProfile ? { IamInstanceProfile: { Name: c.instanceProfile } } : {}),
      BlockDeviceMappings: [{ DeviceName: "/dev/sda1", Ebs: { VolumeSize: 20, VolumeType: "gp3", Encrypted: true, DeleteOnTermination: true } }],
      TagSpecifications: [
        { ResourceType: "instance", Tags: tags },
        { ResourceType: "volume", Tags: tags },
      ],
    })
  );
  const instanceId = out.Instances?.[0]?.InstanceId;
  if (!instanceId) throw new Error("AWS did not return the Ubuntu server.");
  return { instanceId, password };
}

/** Every machine in the pod. A reserved-but-unbuilt row holds no machine yet, and
 *  a pod from before the Ubuntu server holds only its domain controller. */
function podInstanceIds(row: HostedLabRow): string[] {
  return [row.instanceId, row.linuxInstanceId].filter((id): id is string => Boolean(id) && id !== POD_RESERVED);
}

// A hibernate write can legitimately run several minutes, but one has now
// been observed wedged past 18 minutes with its console output frozen at
// the 6-minute mark -- AWS-side, not anything this app's own request timing
// could cause. Past this ceiling, force a plain stop (no hibernate) instead
// of leaving the student staring at "Saving your lab" with nothing ever
// catching it, the same gap RESET_MAX_MS already closed for a stuck reset.
const STOP_MAX_MS = 12 * 60_000;

export async function hostedLabStatus(userId: string): Promise<HostedLabStatus> {
  const c = cfg();
  const none: HostedLabStatus = { state: "none", stopAt: null, startedAt: null, firstBoot: false, instanceType: c.instanceType, linux: false };
  const row = await loadHostedLab(userId);
  if (!row || row.instanceId === POD_RESERVED) return none;
  // Each start sets the stop time a session ahead, so the start time is one session before it.
  const startedAt = row.stopAt ? new Date(Date.parse(row.stopAt) - c.sessionHours * 3600_000).toISOString() : null;
  const inst = await describe(row.instanceId).catch(() => null);
  if (!inst || inst.state === "terminated" || inst.state === "shutting-down") {
    // DescribeInstances lags RunInstances by a few seconds, so the read right
    // after a launch can find no machine at all. Answering "none" there told a
    // student their brand-new lab had not started -- and since nothing was
    // moving, the panel stopped polling and sat on Offline until a reload. A
    // row this young names a machine that is coming up, not one that is gone.
    const launching = !inst && Date.now() - Date.parse(row.createdAt) < 5 * 60_000;
    if (!launching) return none;
    return { state: "starting", stopAt: row.stopAt, startedAt, firstBoot: true, instanceType: c.instanceType, linux: Boolean(row.linuxInstanceId) };
  }
  // Ready once the lab has sent a snapshot since it was created: first boot has finished linking it.
  const lab = await loadLabState(userId).catch(() => null);
  const linked = Boolean(lab && Date.parse(lab.uploadedAt) >= Date.parse(row.createdAt));
  // Once a pod is reachable and linked, every status poll is a chance to make
  // sure it is not sitting on a script from weeks ago (see "lab script
  // freshness" below). after() so this never slows the status read down.
  // The frontend polls this constantly. The push is throttled anyway.
  if (linked && inst.state === "running") after(() => pushLabScriptUpdate(userId).then(() => undefined).catch(() => undefined));
  if (inst.state === "stopping" && inst.stateSince && Date.now() - inst.stateSince > STOP_MAX_MS) {
    // Throttled per instance so a student leaving the panel open polling
    // every few seconds doesn't resend this on every single read.
    if (throttle(`force-stop:${row.instanceId}`, 1, 60_000)) {
      const id = row.instanceId;
      after(() =>
        ec2()
          .send(new StopInstancesCommand({ InstanceIds: [id], Force: true }))
          .catch((err) => console.error("forced stop (stuck hibernate) failed", id, err instanceof Error ? err.message : err))
      );
    }
  }
  const map: Record<string, HostedLabState> = { pending: "starting", running: linked ? "ready" : "starting", stopping: "stopping", stopped: "stopped" };
  return { state: map[inst.state] ?? "starting", stopAt: row.stopAt, startedAt, firstBoot: !linked, instanceType: c.instanceType, linux: Boolean(row.linuxInstanceId) };
}

export type HostedLabNode = { role: "dc" | "desktop"; label: string; os: string; ip: string | null };
export type HostedLabNetwork = {
  nodes: HostedLabNode[];
  dns: { name: string; ip: string }[];
  firewall: { name: string; enabled: boolean; direction: string; action: string; localPort: string; remoteAddress: string }[];
};

/**
 * The pod's own network, as the student's lab actually reports it: the two
 * machines' real addresses, plus the DNS records and firewall rules their own
 * domain controller holds. Nothing invented for the map to show -- a pod with
 * no Ubuntu server yet, or no snapshot yet, just has less of this than a
 * finished one does, same as everywhere else that reads a snapshot.
 */
export async function hostedLabNetwork(userId: string): Promise<HostedLabNetwork | null> {
  const row = await loadHostedLab(userId);
  if (!row || row.instanceId === POD_RESERVED) return null;
  const lab = await loadLabState(userId).catch(() => null);
  const infra = lab?.snapshot.infra;
  const nodes: HostedLabNode[] = [{ role: "dc", label: "PurveX Financial DC", os: "Windows Server 2022", ip: infra?.dcIps?.[0] ?? null }];
  if (row.linuxInstanceId) {
    const linux = await describe(row.linuxInstanceId).catch(() => null);
    nodes.push({ role: "desktop", label: "web01 (Ubuntu)", os: "Ubuntu 24.04", ip: linux?.privateIp ?? null });
  }
  return { nodes, dns: infra?.dns ?? [], firewall: infra?.firewall ?? [] };
}

export async function startHostedLab(userId: string): Promise<void> {
  const row = await loadHostedLab(userId);
  // Not caught on purpose. A describe that throws means AWS could not be
  // reached, which is not the same thing as the lab being gone, and treating
  // the two alike is what left five domain controllers running: the call
  // failed, the branch below built a second pod, and the row stopped naming
  // the first one. Failing the Start is the cheaper mistake.
  const inst = row && row.instanceId !== POD_RESERVED ? await describe(row.instanceId) : null;
  if (!row || !inst || inst.state === "terminated" || inst.state === "shutting-down") {
    // Whatever the old row still points at is about to stop being tracked, so
    // take it down first. A machine nothing in the database names is a machine
    // no stop button and no reaper can ever reach again.
    if (row) await terminatePod(row);
    // Nothing is charged up front any more. sessionLengthMs refuses the start
    // when the week is spent, and the lab bills for the time it is actually
    // up, so a launch that dies costs the student nothing and needs no refund.
    await launch(userId, await sessionLengthMs(userId));
    return;
  }
  // A running lab still inside its window is the session they already paid for,
  // so pressing Start again is a no-op. Resetting the stop time here instead
  // would hand out free hours to anyone who kept pressing it.
  if (inst.state === "running" && row.stopAt && Date.parse(row.stopAt) > Date.now()) return;
  // The machine is not running, but the row may still think a session is
  // open -- a stop that half failed, or one made outside the app. Writing a
  // new stop time over it would lose the old session without billing it.
  await endSession(userId, row);
  const length = await sessionLengthMs(userId);
  // Both machines come back together. A student who opens the Ubuntu server and
  // finds it stopped has a broken lab, not half a lab, so the pod starts as one.
  const ids = podInstanceIds(row);
  if (ids.length) await ec2().send(new StartInstancesCommand({ InstanceIds: ids }));
  // Written last, and this write is the session's start: hours are counted
  // from it, so it must not be set before the machines are actually coming up.
  await saveHostedLab(userId, { ...row, stopAt: new Date(Date.now() + length).toISOString() });
}

// How long a pod is allowed to spend becoming usable before the idle clock
// means anything to someone who has *already* worked in it and then stopped.
// Was 30: with the default 20-minute idle window that put the earliest
// possible stop at 50 minutes of session time, which read as "idle stop
// doesn't work" to a student who walked away at 30. Cut to 10, a real but
// smaller margin, not removed outright -- this exact rule has cost a student
// a paid session twice before by moving too fast.
const IDLE_BUILD_GRACE_MINUTES = 10;

// The same grace, but for a lab nobody has ever connected to yet -- which is
// not "a student mid-session went quiet," it is "the build might still be
// running." A domain controller can take up to 20 minutes to boot, join the
// forest and plant the tickets (the build screen says so itself), and the
// 10-minute margin above added to the 20-minute idle window left as little
// as 10 minutes between a slow build finishing and the lab being killed for
// having never been opened -- not much room to notice "ready" and click in.
// Pods were observed dying at almost exactly session-minute 30, never
// connected once, which is this number doing exactly what it was set to do,
// just too eagerly. Large enough to clear a worst-case build with real room
// to spare, since nothing here is refunded for being hard to notice in time.
const UNOPENED_BUILD_GRACE_MINUTES = 30;

/**
 * Should a lab be stopped for want of anyone using it?
 *
 * Pulled out of stopIdleHostedLab because the rule has been wrong twice and
 * both times it cost a student their session. It takes numbers and returns a
 * decision, so check:lab-verify can put the awkward cases through it without
 * an AWS account.
 *
 * `idleMinutes` is what the pod reports: minutes since anyone was last at the
 * keyboard, counted from when the lab came up if nobody ever has been.
 * `everConnected` is how to read that number, and is undefined on a pod still
 * running an older script.
 */
export function shouldStopIdle(args: {
  idleMinutes: number | undefined;
  everConnected: boolean | undefined;
  sessionStartedMs: number;
  now: number;
  idleStopMinutes: number;
  unopenedStopMinutes: number;
  openedBuildGraceMinutes: number;
  unopenedBuildGraceMinutes: number;
}): { stop: boolean; why: string } {
  const { idleMinutes, everConnected, sessionStartedMs, now } = args;
  if (typeof idleMinutes !== "number") return { stop: false, why: "the pod did not report its idleness" };
  // Two different things wearing one number. A student reading the brief for
  // half an hour before they open the window looks exactly like one who
  // walked away, and they used to be treated the same: the lab stopped itself
  // at twenty minutes, before it had been used once. Undefined means a pod on
  // an older script, which keeps the old shorter window rather than quietly
  // handing every stale pod the longer one.
  const opened = everConnected !== false;
  const after = opened ? args.idleStopMinutes : args.unopenedStopMinutes;
  if (!after) return { stop: false, why: "the idle stop is switched off" };
  if (idleMinutes < after) return { stop: false, why: `${Math.round(idleMinutes)} of ${after} minutes` };
  // A lab nobody has had the chance to use yet is not an idle lab. A pod used
  // to count its whole build as idle time, so a lab was stopped by its own
  // first report: charged for, never seen. The pod no longer counts the
  // build, and this makes a third mistake like it cost nothing.
  if (!Number.isFinite(sessionStartedMs)) return { stop: false, why: "the session start could not be read" };
  const sessionMinutes = (now - sessionStartedMs) / 60_000;
  // Different grace for each: once opened, the build is over and the only
  // question is how fast a real idle stop should bite. Never opened, the
  // question is still whether the build is even done.
  const buildGrace = opened ? args.openedBuildGraceMinutes : args.unopenedBuildGraceMinutes;
  if (sessionMinutes < after + buildGrace) {
    return { stop: false, why: `the session is ${Math.round(sessionMinutes)} minutes old, inside the build grace` };
  }
  return { stop: true, why: opened ? `idle ${Math.round(idleMinutes)} minutes` : `never opened, ${Math.round(idleMinutes)} minutes` };
}

/**
 * Stops a lab nobody is working in, and hands back the rest of the session.
 *
 * A student who starts a lab and walks away used to pay the whole three
 * hours, and we paid to run it, so both sides lost the same hour. Routed
 * through stopHostedLab on purpose: that is where the refund claim is.
 */
export async function stopIdleHostedLab(userId: string, idleMinutes: number | undefined, everConnected?: boolean): Promise<boolean> {
  const c = cfg();
  const row = await loadHostedLab(userId);
  // stopAt is null on a lab that is already stopped, so this never fires twice.
  if (!row?.stopAt) return false;
  // updatedAt is the session's own start: a start and an extend both write
  // it and nothing else touches the row before the lab stops (see sessionMinutes
  // above). Working stopAt backward by the *configured* sessionHours used to
  // stand in for this, which is only right when the session actually ran the
  // full configured length -- a session capped short by the weekly-hour limit
  // runs less than that, so the old math placed its start earlier than it
  // really was and read every such session as older than it is, letting both
  // build-grace windows expire too soon for exactly the students closest to
  // their cap. createdAt would not do either: a restart boots and builds
  // again and leaves createdAt where it was.
  const verdict = shouldStopIdle({
    idleMinutes,
    everConnected,
    sessionStartedMs: Date.parse(row.updatedAt),
    now: Date.now(),
    idleStopMinutes: c.idleStopMinutes,
    unopenedStopMinutes: c.unopenedStopMinutes,
    openedBuildGraceMinutes: IDLE_BUILD_GRACE_MINUTES,
    unopenedBuildGraceMinutes: UNOPENED_BUILD_GRACE_MINUTES,
  });
  if (!verdict.stop) return false;
  const inst = await describe(row.instanceId).catch(() => null);
  if (inst?.state !== "running") return false;
  console.log("hosted lab idle stop", userId, verdict.why);
  await stopHostedLab(userId);
  return true;
}

/** Hibernate suits the domain controller: the student gets their windows back as
 *  they left them. The Ubuntu server runs no desktop, so it takes a plain stop. */
async function stopInstance(instanceId: string, hibernate: boolean) {
  if (!hibernate) {
    await ec2().send(new StopInstancesCommand({ InstanceIds: [instanceId] }));
    return;
  }
  try {
    await ec2().send(new StopInstancesCommand({ InstanceIds: [instanceId], Hibernate: true }));
  } catch (err) {
    // Hibernation is not ready for a few minutes after launch, so falling back
    // is right. Saying so is new: a hibernated lab resumes in about half a
    // minute and a plain-stopped one takes five, and this was a silent catch.
    // If hibernation ever stopped working, every student would quietly get the
    // five-minute start and nothing anywhere would mention it.
    console.error("hibernate refused, falling back to a plain stop", instanceId, err instanceof Error ? err.message : err);
    await ec2().send(new StopInstancesCommand({ InstanceIds: [instanceId] }));
  }
}

/** Stops every machine in the pod that is up. Each one on its own, so a failure
 *  on the Ubuntu server still stops the domain controller -- the expensive half. */
async function stopPod(row: HostedLabRow): Promise<boolean> {
  let stopped = false;
  for (const id of podInstanceIds(row)) {
    const inst = await describe(id).catch(() => null);
    if (inst?.state !== "running" && inst?.state !== "pending") continue;
    try {
      await stopInstance(id, id === row.instanceId);
      stopped = true;
    } catch (err) {
      console.error("pod stop failed", id, err instanceof Error ? err.message : err);
    }
  }
  return stopped;
}

/** Every machine a row still names, gone. Used when a row is about to be
 *  replaced or dropped: after that moment nothing knows these instances exist,
 *  so this is the last chance to stop paying for them. Best effort, because a
 *  machine that is already terminated must not block the launch behind it. */
async function terminatePod(row: HostedLabRow): Promise<void> {
  const ids = podInstanceIds(row);
  if (!ids.length) return;
  await ec2()
    .send(new TerminateInstancesCommand({ InstanceIds: ids }))
    .catch((err) => console.error("pod terminate failed", ids.join(","), err instanceof Error ? err.message : err));
}

export async function stopHostedLab(userId: string): Promise<void> {
  const row = await loadHostedLab(userId);
  if (!row) return;
  await stopPod(row);
  // Clearing the stop time is the claim on the refund, and it is one
  // conditional write: whichever stop clears it is the one that hands the hours
  // back. Reading the time, refunding it and then clearing it meant two stops
  // fired together both refunded the same session.
  await endSession(userId, row);
}

export async function extendHostedLab(userId: string): Promise<string | null> {
  const row = await loadHostedLab(userId);
  if (!row) return null;
  // Bank what has run so far before the clock is reset, or extending would
  // wipe the start the charge is measured from and the first stretch would be
  // free.
  await chargeElapsed(userId, row);
  const stopAt = new Date(Date.now() + (await sessionLengthMs(userId))).toISOString();
  await saveHostedLab(userId, { ...row, stopAt });
  return stopAt;
}

/**
 * PowerShell that puts the lab's contents back without replacing the machine.
 *
 * A reset used to terminate the pod and build a new one, which is the slowest
 * thing the product does: five minutes, three of them Windows booting, to
 * undo changes to a few dozen directory objects. The machine was never the
 * problem -- the objects on it were.
 *
 * Deleting the three lab OUs and running the build again recreates every
 * user, group, OU and computer from scratch. tickets.txt goes too, because it
 * is the record of which non-directory tickets have been planted, and without
 * clearing it the DNS record, the firewall rule, the Group Policy link and
 * the file on the share would all stay as the student left them.
 */
function inPlaceResetCommand(url: string, adminPassword: string): string {
  const dir = "C:/ProgramData/PurveX";
  // A reset is also how an existing pod picks up the Administrator fix without a
  // full rebuild: set the account back to the password this pod hands the student
  // and stop it ever expiring. Best-effort -- a failure here must not abort the
  // lab rebuild below. Empty password (shouldn't happen) skips it rather than
  // blanking the account.
  const fixAdmin = adminPassword
    ? [`try { Set-ADAccountPassword -Identity Administrator -Reset -NewPassword (ConvertTo-SecureString ${ps(adminPassword)} -AsPlainText -Force); Set-ADUser -Identity Administrator -PasswordNeverExpires $true } catch {}`]
    : [];
  return [
    "$ErrorActionPreference='Stop'",
    ...fixAdmin,
    `$s='${dir}/Build-Environment.ps1'`,
    "if (-not (Test-Path $s)) { throw 'no lab script on this pod' }",
    // Fresh from the site, linked with this pod's own key, so a reset also
    // brings the lab up to the current script.
    "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12",
    "$tmp=Join-Path $env:TEMP 'pvx-reset'",
    "New-Item -ItemType Directory -Path $tmp -Force | Out-Null",
    `Invoke-WebRequest -Uri '${url}/lab-scripts/Remove-Environment.ps1' -OutFile (Join-Path $tmp 'Remove-Environment.ps1') -UseBasicParsing -TimeoutSec 60`,
    // Checked before it runs, like every other script a pod downloads. This
    // one deletes three OUs and everything in them, so it is the last thing
    // that should run on trust.
    "$f = Join-Path $tmp 'Remove-Environment.ps1'",
    verifyDownloaded("$f", "Remove-Environment.ps1"),
    "& $f -Force -Confirm:$false",
    // The planted-ticket record, so the infrastructure tickets plant again.
    "Remove-Item -LiteralPath 'C:/PurveX/tickets.txt' -Force -ErrorAction SilentlyContinue",
    // Same shape as first boot: a password nobody keeps, rolled on the machine.
    '$labPw = "Pvx-" + (-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })) + "-9k"',
    "& $s -IncludeCTF -InitialPassword (ConvertTo-SecureString $labPw -AsPlainText -Force)",
    "Write-Output 'reset done'",
  ].join("; ");
}

/**
 * True once the lab is a whole lab again.
 *
 * Counting the baseline staff is not enough. The build plants the challenge
 * objects after them and the directory watch sends a snapshot as soon as the
 * first ones appear, so the baseline staff count was reached while the build was
 * still running -- and the reset reported itself finished against a lab that
 * had no challenge accounts, one computer and no infrastructure tickets.
 * Those are the last things the build does, so they are what to wait for.
 */
async function resetLanded(userId: string, after: number): Promise<boolean> {
  const lab = await loadLabState(userId).catch(() => null);
  if (!lab || Date.parse(lab.uploadedAt) <= after) return false;
  const s = lab.snapshot;
  const sams = new Set(s.users.map((u) => u.sam.toLowerCase()));
  return (
    s.ous.length >= 5 &&
    s.groups.length >= 8 &&
    ["old.intern", "svc-backup-job", "kai.mendes", "noah.kim"].every((u) => sams.has(u)) &&
    s.computers.length >= 3 &&
    (s.infra?.planted?.length ?? 0) > 0
  );
}

// A reset used to run as one long background call: resetInPlace alone waited
// up to 6 minutes for the agent, up to 8 for the replant command, then polled
// up to 90s more to confirm it landed. None of that fits inside a serverless
// function's own time limit (Hobby's is well under a minute), so it was
// fired through after() and left to run -- except after() still counts
// against the same limit, and the whole thing was dying before it ever sent
// a single command to AWS. advanceReset instead does one bounded unit of
// work -- a handful of AWS calls, no waiting -- each time the panel's own
// status poll calls it, and the step it is on is persisted (see
// HostedLabResetState) so any serverless instance can pick the next one up.
// The panel already polls fast while a reset is in flight, so a multi-minute
// reset just takes on the order of a hundred quick polls instead of one call
// nothing could keep open long enough to finish.
const RESET_MAX_MS = 17 * 60_000;

/** Starts a lab reset. Returns once the first step is recorded; advanceReset
 *  (called from the status route on every poll) does the actual work. */
export async function beginReset(userId: string): Promise<void> {
  // A pod still mid first boot (state "starting": EC2 running but not yet
  // linked, or not yet running at all) is already getting a clean rebuild
  // from that boot script. Queuing an in-place reset on top of it would run
  // Remove-Environment.ps1 concurrently with the very script building the
  // objects it deletes -- a race that can leave the directory half built.
  // Confirmed live: a reset fired on a pod the previous reset had just
  // replaced, seconds after it relaunched.
  const status = await hostedLabStatus(userId).catch(() => null);
  if (status?.state === "starting") return;
  await saveResetState(userId, { step: "starting", startedAt: new Date().toISOString() }, null);
}

/**
 * Moves an in-progress reset forward by exactly one step, and says whether
 * one is still running. Called from the lab's own status read, so it is
 * driven by the same poll that already watches Start and Stop -- nothing
 * else needs to ask for it.
 *
 * Each step claims the next one with a conditional write (saveResetState's
 * expectedStep) before doing anything to AWS, so two overlapping polls for
 * the same student cannot both start the instance or both send the replant
 * command: whichever loses the claim does nothing this round and lets the
 * next poll read the fresher state.
 *
 * Giving up on an in-place reset, at any step, replaces the pod instead --
 * the same fallback the old blocking version used, just reached without a
 * minutes-long loop to get there.
 */
export async function advanceReset(userId: string): Promise<{ resetting: boolean; error?: string }> {
  const rs = await loadResetState(userId);
  if (!rs) return { resetting: false };

  const row = await loadHostedLab(userId);
  if (!row || row.instanceId === POD_RESERVED) {
    await saveResetState(userId, null, rs.step);
    return { resetting: false };
  }

  if (Date.now() - Date.parse(rs.startedAt) > RESET_MAX_MS) {
    if (await saveResetState(userId, null, rs.step)) {
      return replaceAfterReset(userId, row);
    }
    return { resetting: true };
  }

  // Tracks whichever step is currently claimed, so the catch block below
  // clears the step actually on the row -- not rs.step -- if a claim moved
  // it forward before the AWS call after that claim went on to throw.
  let activeStep: HostedLabResetState["step"] = rs.step;
  try {
    switch (rs.step) {
      case "starting": {
        if (!(await saveResetState(userId, { ...rs, step: "waiting_ssm" }, rs.step))) return { resetting: true };
        activeStep = "waiting_ssm";
        const inst = await describe(row.instanceId).catch(() => null);
        if (!inst || inst.state === "terminated" || inst.state === "shutting-down") {
          if (await saveResetState(userId, null, activeStep)) return replaceAfterReset(userId, row);
          return { resetting: true };
        }
        if (inst.state === "stopped") {
          // Starting it is starting it, whatever button was pressed. Charged
          // and given a stop time exactly as a Start would, or Reset would
          // have been a way to run a lab for nothing.
          await endSession(userId, row);
          const length = await sessionLengthMs(userId);
          await ec2().send(new StartInstancesCommand({ InstanceIds: podInstanceIds(row) }));
          await saveHostedLab(userId, { ...row, stopAt: new Date(Date.now() + length).toISOString() });
        }
        // Anything else (already running, or pending) just waits for the
        // agent from here -- waiting_ssm's own check covers all three.
        return { resetting: true };
      }

      case "waiting_ssm": {
        // Resumed pod answers in about half a minute, a cold one in a few
        // minutes. Checked once per poll rather than waited for, so this
        // step just returns "still resetting" until it does.
        if (!(await ssmOnline(row.instanceId))) return { resetting: true };
        if (!(await saveResetState(userId, { ...rs, step: "running_command" }, rs.step))) return { resetting: true };
        activeStep = "running_command";
        // No key is passed in. The script already on the pod carries this
        // pod's own key, so running it syncs as itself -- and a key written
        // from out here is a key that can be the wrong one.
        const before = await loadLabState(userId).catch(() => null);
        const snapshotSince = before?.uploadedAt ?? new Date(0).toISOString();
        const sent = await ssm().send(
          new SendCommandCommand({
            InstanceIds: [row.instanceId],
            DocumentName: "AWS-RunPowerShellScript",
            Comment: "Range lab reset",
            TimeoutSeconds: 600,
            Parameters: { commands: [inPlaceResetCommand(cfg().syncUrl, row.passwordEnc ? openPassword(row.passwordEnc) : "")] },
          })
        );
        const commandId = sent.Command?.CommandId;
        if (!commandId) {
          if (await saveResetState(userId, null, activeStep)) return replaceAfterReset(userId, row);
          return { resetting: true };
        }
        // Checked like every other write above: "running_command" is a dead
        // end on its own (see that case below), so losing this write stranded
        // a reset there until RESET_MAX_MS gave up on it -- a command Range
        // had already sent to the pod, with no record left of it to confirm.
        if (!(await saveResetState(userId, { ...rs, step: "waiting_command", snapshotSince, commandId }, activeStep))) {
          if (await saveResetState(userId, null, activeStep)) return replaceAfterReset(userId, row);
        }
        return { resetting: true };
      }

      case "running_command":
        // Claimed by a waiting_ssm that is still mid-SendCommand. Nothing to
        // do but wait for that request's own write to land.
        return { resetting: true };

      case "waiting_command": {
        if (!rs.commandId) {
          if (await saveResetState(userId, null, rs.step)) return replaceAfterReset(userId, row);
          return { resetting: true };
        }
        const inv = await ssm()
          .send(new GetCommandInvocationCommand({ CommandId: rs.commandId, InstanceId: row.instanceId }))
          .catch(() => null);
        if (!inv || inv.Status === "InProgress" || inv.Status === "Pending" || inv.Status === "Delayed") return { resetting: true };
        if (inv.Status !== "Success") {
          console.error("lab reset command ended", inv.Status, (inv.StandardErrorContent ?? "").slice(0, 300));
          if (await saveResetState(userId, null, rs.step)) return replaceAfterReset(userId, row);
          return { resetting: true };
        }
        await saveResetState(userId, { ...rs, step: "confirming", commandDoneAt: new Date().toISOString() }, rs.step);
        return { resetting: true };
      }

      case "confirming": {
        // A command can succeed with half a lab behind it, so this checks the
        // lab is really whole again rather than trusting the command alone.
        const since = rs.snapshotSince ? Date.parse(rs.snapshotSince) : 0;
        if (await resetLanded(userId, since)) {
          await saveResetState(userId, null, rs.step);
          return { resetting: false };
        }
        if (rs.commandDoneAt && Date.now() - Date.parse(rs.commandDoneAt) > 90_000) {
          console.error("lab reset ran but the lab is not whole, replacing the pod", userId);
          if (await saveResetState(userId, null, rs.step)) return replaceAfterReset(userId, row);
        }
        return { resetting: true };
      }
    }
    return { resetting: true };
  } catch (err) {
    // Out of hours is the student's answer, not a reason to go and build
    // them a pod instead -- the slow path would only charge them again and
    // fail the same way.
    if (err instanceof LabHoursSpentError || err instanceof LabUsageUnreadableError) {
      await saveResetState(userId, null, activeStep).catch(() => {});
      throw err;
    }
    console.error("lab reset in place failed, replacing the pod", userId, err instanceof Error ? err.message : err);
    if (await saveResetState(userId, null, activeStep).catch(() => false)) return replaceAfterReset(userId, row);
    return { resetting: true };
  }
}

/** A clean pod from the image. The old machines and everything the student
 *  changed in them are gone. The pod slot goes back to the pool and is
 *  claimed again by the new pod, so resetting does not use slots up. */
async function replaceAfterReset(userId: string, row: HostedLabRow): Promise<{ resetting: boolean; error?: string }> {
  try {
    const length = await sessionLengthMs(userId);
    await terminatePod(row);
    await endSession(userId, row);
    await deleteHostedLab(userId);
    await launch(userId, length);
    return { resetting: false };
  } catch (err) {
    if (err instanceof LabHoursSpentError || err instanceof LabUsageUnreadableError) throw err;
    console.error("hosted lab replace-after-reset failed", userId, err instanceof Error ? err.message : err);
    return { resetting: false, error: "Could not reset the lab. Try again." };
  }
}

// ---- browser access -------------------------------------------------------

/**
 * A Guacamole encrypted-JSON link (guacamole-auth-json): HMAC-SHA256 signature
 * plus the JSON, AES-128-CBC with a zero IV, base64. Valid until the lab's stop
 * time (at most 8 hours): Guacamole drops the connection from the session once
 * the link expires, so a refresh or reconnect during a session needs it alive.
 * Guacamole refuses a link that was already used, so it cannot be replayed.
 */
/**
 * The Ubuntu box's local sign-in, for the student to read.
 *
 * Guacamole signs them in with this already, so the desktop never asks for it.
 * `sudo` does, and the domain-join lab needs sudo, so without somewhere to read
 * this a student hits a prompt for a credential that exists only sealed in the
 * database. Deliberately not part of the polled status response: that is held in
 * client state for the whole session, and this only needs to exist for the
 * moment they ask for it.
 */
export async function linuxCredentials(userId: string): Promise<{ username: string; password: string } | null> {
  const row = await loadHostedLab(userId);
  if (!row?.linuxInstanceId || !row.linuxPasswordEnc) return null;
  const linux = await describe(row.linuxInstanceId).catch(() => null);
  if (linux?.state !== "running") return null;
  return { username: "student", password: openPassword(row.linuxPasswordEnc) };
}

export async function hostedLabLink(userId: string): Promise<string | null> {
  const row = await loadHostedLab(userId);
  if (!row || row.instanceId === POD_RESERVED) return null;
  const inst = await describe(row.instanceId);
  if (inst?.state !== "running" || !inst.privateIp) return null;
  const c = cfg();
  const now = Date.now();
  const stopAt = row.stopAt ? Date.parse(row.stopAt) : now + c.sessionHours * 3600_000;
  // The Ubuntu server as a second connection in the same link, so the student
  // picks a machine in Guacamole rather than coming back here for another link.
  // Left out if it is not running yet: a connection to a machine that is still
  // booting fails in the browser with nothing useful to say.
  const linux = row.linuxInstanceId && row.linuxPasswordEnc ? await describe(row.linuxInstanceId).catch(() => null) : null;
  const linuxConnection =
    linux?.state === "running" && linux.privateIp && row.linuxPasswordEnc
      ? {
          "web01 (Ubuntu)": {
            protocol: "rdp",
            parameters: {
              hostname: linux.privateIp,
              port: "3389",
              username: "student",
              password: openPassword(row.linuxPasswordEnc),
              // xrdp presents a self-signed certificate, and the gateway is the
              // only thing that can reach the port, so there is nothing for a
              // certificate to prove here.
              security: "any",
              "ignore-cert": "true",
              "resize-method": "display-update",
              "enable-wallpaper": "true",
              // Clipboard shared both ways so a student can paste commands,
              // config and sudo password in from the host and copy output back.
              "disable-copy": "false",
              "disable-paste": "false",
            },
          },
        }
      : {};
  const payload = JSON.stringify({
    username: `lab-${userId.slice(0, 8)}`,
    expires: Math.min(now + 8 * 3600_000, Math.max(now + 15 * 60_000, stopAt)),
    connections: {
      "PurveX Financial DC": {
        protocol: "rdp",
        parameters: {
          hostname: inst.privateIp,
          port: "3389",
          username: "Administrator",
          domain: "PURVEXFINANCIAL",
          password: openPassword(row.passwordEnc),
          security: "nla",
          "ignore-cert": "true",
          "resize-method": "display-update",
          "color-depth": "24",
          "enable-wallpaper": "false",
          "enable-theming": "false",
          "enable-font-smoothing": "true",
          "disable-audio": "true",
          "enable-drive": "false",
          // Clipboard shared both ways so a student can paste commands, config
          // and the sudo password in from the host and copy output back.
          "disable-copy": "false",
          "disable-paste": "false",
          "server-layout": "en-us-qwerty",
        },
      },
      ...linuxConnection,
    },
  });
  const key = Buffer.from(c.gatewayKey, "hex");
  const signature = createHmac("sha256", key).update(payload).digest();
  const cipher = createCipheriv("aes-128-cbc", key, Buffer.alloc(16, 0));
  const data = Buffer.concat([cipher.update(Buffer.concat([signature, Buffer.from(payload, "utf8")])), cipher.final()]).toString("base64");
  return `${c.gatewayUrl}/?data=${encodeURIComponent(data)}`;
}

// ---- Shift incident injection ---------------------------------------------
// Fires one of the fixed Incident-*.ps1 scripts baked into the lab image, so a
// real incident happens in the student's own lab. The script name comes only
// from the server-side incident library and is checked against a strict pattern;
// no student input reaches here.

let ssmClient: SSMClient | null = null;
function ssm() {
  const c = cfg();
  ssmClient ??= new SSMClient({
    region: c.region,
    credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
    maxAttempts: 2,
    requestHandler: awsRequestHandler(),
  });
  return ssmClient;
}

const INCIDENT_SCRIPT = /^Incident-[A-Za-z]+\.ps1$/;

async function runningInstance(userId: string): Promise<string | null> {
  const row = await loadHostedLab(userId);
  if (!row) return null;
  const inst = await describe(row.instanceId).catch(() => null);
  return inst?.state === "running" ? row.instanceId : null;
}

/** True only when SSM can actually run a command on the instance. An instance can
 *  be "running" in EC2 while its SSM agent is still coming up after boot, and
 *  SendCommand then throws "Instances not in a valid state". Checking the ping
 *  status first lets us skip quietly and retry on the next poll instead. */
async function ssmOnline(instanceId: string): Promise<boolean> {
  try {
    const out = await ssm().send(new DescribeInstanceInformationCommand({ Filters: [{ Key: "InstanceIds", Values: [instanceId] }] }));
    return out.InstanceInformationList?.[0]?.PingStatus === "Online";
  } catch (err) {
    // Quiet by design when the agent just isn't up yet, but a thrown call
    // (vs. a plain non-online ping) is not that -- worth a trace to find.
    console.error("ssmOnline: ping threw", instanceId, err instanceof Error ? `${err.name}: ${err.message}` : err);
    return false;
  }
}

/**
 * Run a PowerShell command on the student's running domain controller and
 * return what it printed, or null if the lab is not running, its agent is not
 * online, or the command did not finish in time. The command travels over SSM
 * and its output comes back the same way, never through the student's lab
 * key, which is what lets Range check a lab's state without trusting the lab's
 * own report of it. The command text is always written by Range.
 */
async function runOnInstance(instanceId: string, documentName: string, commands: string[], timeoutMs: number): Promise<string | null> {
  if (!(await ssmOnline(instanceId))) return null;
  try {
    const out = await ssm().send(
      new SendCommandCommand({
        InstanceIds: [instanceId],
        DocumentName: documentName,
        Comment: "Range lab check",
        TimeoutSeconds: 60,
        Parameters: { commands },
      })
    );
    const commandId = out.Command?.CommandId;
    if (!commandId) return null;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 700));
      const inv = await ssm().send(new GetCommandInvocationCommand({ CommandId: commandId, InstanceId: instanceId })).catch(() => null);
      if (!inv || inv.Status === "Pending" || inv.Status === "InProgress" || inv.Status === "Delayed") continue;
      return inv.Status === "Success" ? (inv.StandardOutputContent ?? "") : null;
    }
    return null;
  } catch (err) {
    console.error("runOnInstance failed", documentName, err instanceof Error ? err.message : err);
    return null;
  }
}

export async function runOnLab(userId: string, commands: string[], timeoutMs = 25_000): Promise<string | null> {
  const id = await runningInstance(userId);
  if (!id) return null;
  return runOnInstance(id, "AWS-RunPowerShellScript", commands, timeoutMs);
}

/** Same as runOnLab, but for the Ubuntu server beside the domain controller.
 *  Built for the health check: the DC has runOnLab, and the pod's other half
 *  had no way to ask "is anything actually listening" short of opening it in
 *  the browser. */
export async function runOnLinux(userId: string, commands: string[], timeoutMs = 25_000): Promise<string | null> {
  const row = await loadHostedLab(userId);
  if (!row?.linuxInstanceId) return null;
  const inst = await describe(row.linuxInstanceId).catch(() => null);
  if (inst?.state !== "running") return null;
  return runOnInstance(row.linuxInstanceId, "AWS-RunShellScript", commands, timeoutMs);
}

/**
 * PowerShell that downloads an incident script (and its shared helper) from the
 * site and runs it. Fetching at run time means an incident fix ships by
 * deploying, with no lab image rebuild. The script name is fixed, server-side.
 */
/**
 * Render script args as safe PowerShell flags.
 *
 * Values come from our own roster, so the set stays narrow: account-name
 * characters, commas for list args, and spaces, which group names have. A space
 * used to fail the filter and the flag was dropped silently, so the script ran
 * on its default instead. That was invisible wherever the default happened to
 * match, and would have fired the wrong scenario the moment one did not.
 * Everything goes out single-quoted, which is what keeps a value from being
 * read as more of the command.
 */
function argFlags(args?: Record<string, string>): string {
  if (!args) return "";
  const ok = /^[A-Za-z0-9._, -]+$/;
  return Object.entries(args)
    .filter(([k, v]) => /^[A-Za-z]+$/.test(k) && ok.test(v))
    // A comma means a list, which is the only reason the pattern above allows
    // one. Quoting the whole value instead handed a [string[]] parameter a
    // single string with commas in it: the password spray looked up one
    // account called "priya.nair,devon.brooks", found nobody, and locked
    // nobody out, so the student was handed the incident already solved and
    // nothing anywhere said why. Each item is quoted on its own, so the shell
    // still cannot read a value as more of the command.
    .map(([k, v]) => ` -${k} ${v.split(",").map((x) => x.trim()).filter(Boolean).map((x) => `'${x}'`).join(",")}`)
    .join("");
}

function incidentCommand(script: string, undo: boolean, args?: Record<string, string>): string {
  const base = `${cfg().syncUrl}/lab-scripts/incidents`;
  const dir = "$env:TEMP\\range-inc";
  const arg = `${undo ? " -Undo" : ""}${argFlags(args)}`;
  return [
    `$d="${dir}"`,
    "New-Item -ItemType Directory -Path $d -Force | Out-Null",
    "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12",
    `Invoke-WebRequest -Uri '${base}/Incident-Common.ps1' -OutFile "$d\\Incident-Common.ps1" -UseBasicParsing`,
    // Both files, before either one runs. The incident dot-sources the helper,
    // so checking only the incident would be checking the wrong half.
    `$f="$d\\Incident-Common.ps1"`,
    verifyDownloaded("$f", "incidents/Incident-Common.ps1"),
    `Invoke-WebRequest -Uri '${base}/${script}' -OutFile "$d\\${script}" -UseBasicParsing`,
    `$f="$d\\${script}"`,
    verifyDownloaded("$f", `incidents/${script}`),
    `& "$d\\${script}"${arg}`,
    // Report straight away, so Range sees the incident land in a second or
    // two instead of waiting for the next heartbeat. -Fast skips the log read.
    ...(undo ? [] : ["$s=Join-Path $env:ProgramData 'PurveX\\Build-Environment.ps1'; if(Test-Path $s){ try { & $s -SyncOnly -Fast } catch { } }"]),
  ].join("; ");
}

async function sendIncident(userId: string, script: string, undo: boolean, args?: Record<string, string>): Promise<boolean> {
  if (!INCIDENT_SCRIPT.test(script)) return false;
  const id = await runningInstance(userId);
  if (!id) return false;
  // The instance is running but SSM may not be ready yet; skip quietly and let the
  // next poll retry, rather than firing a command that throws and logs an error.
  if (!(await ssmOnline(id))) return false;
  try {
    await ssm().send(
      new SendCommandCommand({
        InstanceIds: [id],
        DocumentName: "AWS-RunPowerShellScript",
        Comment: undo ? "Range Shift cleanup" : "Range Shift incident",
        TimeoutSeconds: 180,
        Parameters: { commands: [incidentCommand(script, undo, args)] },
      })
    );
    return true;
  } catch (err) {
    console.error("sendIncident failed", script, err instanceof Error ? err.message : err);
    return false;
  }
}

/** Fire an incident into the student's lab. False if the lab is not running or SSM is not set up. */
export function injectIncident(userId: string, script: string, args?: Record<string, string>): Promise<boolean> {
  return sendIncident(userId, script, false, args);
}

/** Undo the shift's incidents so the lab returns to baseline for missions, using
 *  the same args they were fired with so the right victims are restored. Best effort. */
export async function cleanupShiftLab(userId: string, items: { script: string; args?: Record<string, string> }[]): Promise<void> {
  for (const { script, args } of items) {
    if (INCIDENT_SCRIPT.test(script)) await sendIncident(userId, script, true, args).catch(() => false);
  }
}

// ---- Phase 2 case telemetry -----------------------------------------------
// Fires one of the fixed cases/Case-<week>.ps1 scripts, which plant the
// benign attack telemetry a Phase 2 SOC case has the student hunt. The same
// SSM + published-hash path the Shift incidents use: the script name is fixed
// and server-side, checked against a strict pattern, and the pod refuses any
// download that is not the copy this deployment published. No student input
// reaches here. -Undo removes what the case planted so the lab returns to
// baseline. (Not yet called by any route -- the live mount is Phase D.)

const CASE_SCRIPT = /^Case-[A-Za-z0-9]+\.ps1$/;

function caseCommand(script: string, undo: boolean): string {
  const base = `${cfg().syncUrl}/lab-scripts/cases`;
  const dir = "$env:TEMP\\range-case";
  return [
    `$d="${dir}"`,
    "New-Item -ItemType Directory -Path $d -Force | Out-Null",
    "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12",
    `Invoke-WebRequest -Uri '${base}/${script}' -OutFile "$d\\${script}" -UseBasicParsing`,
    `$f="$d\\${script}"`,
    verifyDownloaded("$f", `cases/${script}`),
    `& "$d\\${script}"${undo ? " -Undo" : ""}`,
    // Report straight away so the planted state lands in Range in a second or
    // two rather than waiting for the next heartbeat. -Fast skips the log read.
    ...(undo ? [] : ["$s=Join-Path $env:ProgramData 'PurveX\\Build-Environment.ps1'; if(Test-Path $s){ try { & $s -SyncOnly -Fast } catch { } }"]),
  ].join("; ");
}

async function sendCase(userId: string, script: string, undo: boolean): Promise<boolean> {
  if (!CASE_SCRIPT.test(script)) return false;
  const id = await runningInstance(userId);
  if (!id) return false;
  // Running but SSM may not be ready yet; skip quietly and let the next poll retry.
  if (!(await ssmOnline(id))) return false;
  try {
    await ssm().send(
      new SendCommandCommand({
        InstanceIds: [id],
        DocumentName: "AWS-RunPowerShellScript",
        Comment: undo ? "Range case cleanup" : "Range Phase 2 case",
        // Delivery window, not a run cap: the case script runs its own burst
        // (~1 minute) and waits on it. Generous so a slow agent still accepts it.
        TimeoutSeconds: 300,
        Parameters: { commands: [caseCommand(script, undo)] },
      })
    );
    return true;
  } catch (err) {
    console.error("sendCase failed", script, err instanceof Error ? err.message : err);
    return false;
  }
}

/** Plant a Phase 2 case's telemetry in the student's lab. False if the lab is
 *  not running or SSM is not set up. */
export function injectCase(userId: string, script: string): Promise<boolean> {
  return sendCase(userId, script, false);
}

/** Undo a Phase 2 case's telemetry, returning the lab to baseline. Best effort. */
export function cleanupCaseLab(userId: string, script: string): Promise<boolean> {
  return sendCase(userId, script, true);
}

// The plant writes its run record to ProgramData\PurveX\case-week<n>.json, named
// from the script: Case-Week1.ps1 -> case-week1.json.
function caseRecordFile(script: string): string {
  return script.replace(/\.ps1$/i, "").toLowerCase() + ".json";
}

// Markers wrap the record in the command's stdout so we can lift it out of the
// plant's own output cleanly.
const CASE_RECORD_BEGIN = "<<<PVX-CASE-RECORD>>>";
const CASE_RECORD_END = "<<<PVX-CASE-END>>>";

function caseReadCommand(script: string): string {
  return [
    caseCommand(script, false),
    `$rec = Join-Path $env:ProgramData ('PurveX\\' + '${caseRecordFile(script)}')`,
    `Write-Output '${CASE_RECORD_BEGIN}'`,
    "if (Test-Path $rec) { Get-Content -LiteralPath $rec -Raw }",
    `Write-Output '${CASE_RECORD_END}'`,
  ].join("; ");
}

/** Why a plant did not return a usable run record. Surfaced to the console so a
 *  student (and we) see the actual cause rather than one generic message. */
export type PlantFailReason =
  | "lab-not-running" // no running pod for this student
  | "ssm-warming" // pod running, but its SSM agent is not online yet
  | "lab-unavailable" // our AWS credentials/permissions are rejected -- on us, not the student
  | "timeout" // command sent but did not finish in the window
  | "no-output" // command finished but printed no record markers
  | "no-record" // ran, but wrote no record file (the script likely threw)
  | "bad-record"; // a record came back that did not parse or validate

export type PlantResult = { record: CaseRunRecord } | { record: null; reason: PlantFailReason };

/** Is this student's pod ready to take an SSM command right now? Used to turn a
 *  null plant into a specific reason. Unlike runningInstance/ssmOnline, this does
 *  not swallow a credentials/permissions error as "not running" or "warming":
 *  that is our outage, not the lab warming up, so it gets its own reason. */
async function caseLabReadiness(
  userId: string,
): Promise<"ready" | "lab-not-running" | "ssm-warming" | "lab-unavailable"> {
  const row = await loadHostedLab(userId);
  if (!row) return "lab-not-running";
  let inst: Awaited<ReturnType<typeof describe>>;
  try {
    inst = await describe(row.instanceId);
  } catch (err) {
    // Swallowed into one of two bland reasons below, so the actual AWS error
    // never reached a log anywhere -- "lab-unavailable" was unfalsifiable.
    console.error("caseLabReadiness: describe failed", userId, err instanceof Error ? `${err.name}: ${err.message}` : err);
    return isAwsConfigError(err) ? "lab-unavailable" : "lab-not-running";
  }
  if (inst?.state !== "running") return "lab-not-running";
  try {
    const out = await ssm().send(
      new DescribeInstanceInformationCommand({ Filters: [{ Key: "InstanceIds", Values: [row.instanceId] }] }),
    );
    return out.InstanceInformationList?.[0]?.PingStatus === "Online" ? "ready" : "ssm-warming";
  } catch (err) {
    console.error("caseLabReadiness: ssm ping failed", userId, err instanceof Error ? `${err.name}: ${err.message}` : err);
    return isAwsConfigError(err) ? "lab-unavailable" : "ssm-warming";
  }
}

/** Plant a Phase 2 case AND read back the run record it writes, so the console
 *  can grade the hunt against ground truth. Runs synchronously over SSM (the
 *  burst takes ~40s). Returns the record, or a reason it could not. */
export async function plantCaseAndRead(userId: string, script: string): Promise<PlantResult> {
  if (!CASE_SCRIPT.test(script)) return { record: null, reason: "lab-not-running" };
  const out = await runOnLab(userId, [caseReadCommand(script)], 120_000);
  if (!out) {
    // runOnLab hides why it gave up, so ask the pod directly: off, agent not up,
    // or it was reachable and the command simply ran past the window.
    const r = await caseLabReadiness(userId);
    return { record: null, reason: r === "ready" ? "timeout" : r };
  }
  const b = out.indexOf(CASE_RECORD_BEGIN);
  const e = out.indexOf(CASE_RECORD_END);
  if (b < 0 || e < 0 || e <= b) return { record: null, reason: "no-output" };
  // Windows PowerShell 5.1 can prepend a UTF-8 byte order mark to the file read.
  const json = out.slice(b + CASE_RECORD_BEGIN.length, e).replace(/^\uFEFF/, "").trim();
  if (!json) return { record: null, reason: "no-record" };
  try {
    const record = JSON.parse(json) as unknown;
    return isCaseRunRecord(record) ? { record } : { record: null, reason: "bad-record" };
  } catch {
    return { record: null, reason: "bad-record" };
  }
}

// ---- on-demand lab sync ---------------------------------------------------
// The installed script syncs on a loop, but a change outside the watched OUs
// waits for the ~1-minute heartbeat. When a student asks us to grade, we push a
// snapshot immediately over SSM so the fresh state lands in seconds. Throttled
// so repeated polls do not queue a burst of commands.

const lastSyncAt = new Map<string, number>();
const SYNC_THROTTLE_MS = 2500;

/**
 * Tell the student's hosted lab to send a fresh snapshot now. Returns true if a
 * command was sent. Best effort: false when there is no running hosted lab, SSM
 * is not set up, or a sync was just requested.
 */
export async function requestLabSync(userId: string, force = false, withEvidence = false): Promise<boolean> {
  if (!force) {
    const last = lastSyncAt.get(userId) ?? 0;
    if (Date.now() - last < SYNC_THROTTLE_MS) return false;
  }
  const id = await runningInstance(userId);
  if (!id) return false;
  // Skip quietly when SSM is not ready yet, so a boot-window sync does not throw.
  if (!(await ssmOnline(id))) return false;
  lastSyncAt.set(userId, Date.now());
  // -Fast: AD and infra only, no 30-day Security log read, and the digest left
  // out so the server keeps what it has. The nudge lands in about a second and
  // does not compete with the sync loop for the domain controller's CPU. A pod
  // still on an older script has no -Fast parameter, so fall back to a plain
  // -SyncOnly there rather than letting the nudge error out.
  // Except when the answer depends on the Security log. An incident that
  // proves itself from the log can only be closed once a fresh digest
  // lands, and -Fast never carries one. Grading on it told a student who
  // had fixed the problem correctly that the incident had not landed, for
  // up to a minute, until the heartbeat came round. Grading asks for the
  // whole thing and waits the extra second. The older-script fallback is
  // a plain -SyncOnly, which is the heavy one anyway.
  const mode = withEvidence ? "-SyncOnly" : "-SyncOnly -Fast";
  const command =
    `$ProgressPreference='SilentlyContinue'; $s=Join-Path $env:ProgramData 'PurveX\\Build-Environment.ps1'; if(Test-Path $s){ try { & $s ${mode} } catch { & $s -SyncOnly } }`;
  try {
    await ssm().send(
      new SendCommandCommand({
        InstanceIds: [id],
        DocumentName: "AWS-RunPowerShellScript",
        Comment: "Range on-demand lab sync",
        TimeoutSeconds: 120,
        Parameters: { commands: [command] },
      })
    );
    return true;
  } catch (err) {
    console.error("requestLabSync failed", err instanceof Error ? err.message : err);
    return false;
  }
}

const lastRepairAt = new Map<string, number>();
// A repair plants missing objects against a freshly downloaded script, so it is
// heavier than a sync. Space it out: a stale lab heals on the first check and
// then stops qualifying, so this only ever fires a few times per lab.
const REPAIR_THROTTLE_MS = 120_000;

/**
 * Heal a hosted lab built before some tickets shipped by replanting only the
 * objects it is missing. Reaches the pod whatever the age of the script on its
 * disk, because it downloads the current one and runs it in -RepairOnly, which
 * creates missing objects only and never touches what the student has changed.
 * Best effort, throttled. Fired when a gate finds the ticket objects absent.
 */
export async function repairHostedLab(userId: string): Promise<boolean> {
  const last = lastRepairAt.get(userId) ?? 0;
  if (Date.now() - last < REPAIR_THROTTLE_MS) return false;
  const id = await runningInstance(userId);
  if (!id) return false;
  if (!(await ssmOnline(id))) return false;
  lastRepairAt.set(userId, Date.now());
  const url = cfg().syncUrl;
  const scriptUrl = `${url}/lab-scripts/Build-Environment.ps1`;
  // Download the current script, read this pod's key out of the linked copy so
  // pod-only tickets plant, and run the repair only if the download really is
  // the script (the marker guards against a redirect or error page).
  const command = [
    "$ErrorActionPreference='Continue'",
    "$d=Join-Path $env:TEMP 'pvx-repair'",
    "New-Item -ItemType Directory -Path $d -Force | Out-Null",
    "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12",
    "$f=Join-Path $d 'Build-Environment.ps1'",
    `Invoke-WebRequest -Uri '${scriptUrl}' -OutFile $f -UseBasicParsing -TimeoutSec 60`,
    verifyDownloaded("$f", "Build-Environment.ps1"),
    "$linked=Join-Path $env:ProgramData 'PurveX\\Build-Environment.ps1'",
    "$key=''",
    "if(Test-Path $linked){ $sel=Select-String -LiteralPath $linked -Pattern \"'(pvl_[A-Za-z0-9_-]+)'\" | Select-Object -First 1; if($sel){ $key=$sel.Matches[0].Groups[1].Value } }",
    `if((Get-Content -LiteralPath $f -Raw).Contains('Ensure-PurvexTicketObjects')){ & $f -RepairOnly -PurvexKey $key -PurvexUrl '${url}' }`,
  ].join("; ");
  try {
    await ssm().send(
      new SendCommandCommand({
        InstanceIds: [id],
        DocumentName: "AWS-RunPowerShellScript",
        Comment: "Range lab ticket repair",
        TimeoutSeconds: 180,
        Parameters: { commands: [command] },
      })
    );
    return true;
  } catch (err) {
    console.error("repairHostedLab failed", err instanceof Error ? err.message : err);
    return false;
  }
}

// ---- lab script freshness --------------------------------------------------
// The script's own self-update (inside Start-PurvexSyncLoop) checks every 6
// hours of continuous uptime. That timer resets on every restart. The default
// 20-minute idle stop and the session cap mean almost no session runs that
// long. Every pod gets stopped and resumed eventually. So the self-update
// effectively never fires.
//
// Pushing the current script over SSM sidesteps that. It trusts our own
// server-pinned hash rather than anything already on the pod. That fixes a
// pod however old its script is -- even one stuck on a copy from before this
// check existed.
//
// This does not restart the sync task. Start-PurvexSyncLoop resets the idle
// clock and the "ever connected" flag on every start (see
// Build-Environment.ps1). Forcing a restart mid-session could make an
// actively-connected student's pod look freshly booted and trip the
// idle-stop window under them. Writing the file is enough. The pod picks it
// up on its own next restart.

/**
 * Pure builder for the part that runs after the download:
 * - extracts this pod's own key from whatever is already linked
 * - substitutes it into the freshly downloaded (and by now hash-verified) script
 * - writes it over the linked copy, only if that produces something different
 *
 * Assumes the caller has already set `$f` (the downloaded file) and
 * `$linked` (the destination) as PowerShell variables. Same convention
 * verifyDownloaded uses for pathVar. Exported so check:lab-verify can run
 * the real snippet against fixture files instead of a live pod.
 */
export function applyScriptUpdateCommand(url: string): string {
  return [
    "$new=Get-Content -LiteralPath $f -Raw",
    "$key=''",
    "if(Test-Path $linked){ $sel=Select-String -LiteralPath $linked -Pattern \"'(pvl_[A-Za-z0-9_-]+)'\" | Select-Object -First 1; if($sel){ $key=$sel.Matches[0].Groups[1].Value } }",
    // No key means this pod was never linked, or the file is not there yet.
    // Writing a copy with an empty key would unlink a pod that currently
    // works. That is worse than leaving a stale one alone. So this skips
    // quietly rather than guessing.
    "if($key){",
    "$keyNeedle = '[string]$PurvexKey = ' + '\"\"'",
    "$urlNeedle = '[string]$PurvexUrl = ' + '\"\"'",
    "$keyValue = \"[string]`$PurvexKey = '$key'\"",
    `$urlValue = "[string]\`$PurvexUrl = '${url}'"`,
    "$candidate = $new.Replace($keyNeedle, $keyValue).Replace($urlNeedle, $urlValue)",
    "$current = ''",
    "try { $current = Get-Content -LiteralPath $linked -Raw } catch {}",
    // Line endings and the trailing newline normalised away. Same guard
    // Update-PurvexScript uses: Set-Content adds a trailing newline the
    // comparison would otherwise never match. A pod that is already current
    // should write nothing.
    "$sameNow = (($candidate -replace \"`r`n\",\"`n\").TrimEnd(\"`n\")) -eq (($current -replace \"`r`n\",\"`n\").TrimEnd(\"`n\"))",
    "if(-not $sameNow){",
    "$errs=$null",
    "[void][System.Management.Automation.Language.Parser]::ParseInput($candidate, [ref]$null, [ref]$errs)",
    "if(-not $errs.Count){ Set-Content -LiteralPath $linked -Value $candidate -Encoding UTF8; Write-Host 'Updated the lab script.' }",
    "}",
    "}",
  ].join("; ");
}

const lastScriptPushAt = new Map<string, number>();
// Once a session, not once a poll: hostedLabStatus is read every few seconds
// while a lab page is open, and this only needs to run once per reconnect.
const SCRIPT_PUSH_THROTTLE_MS = 30 * 60_000;

/**
 * Replace the pod's on-disk Build-Environment.ps1 over SSM with the one
 * currently published, rather than waiting on the pod's own self-update loop
 * (see the comment above). Best effort and throttled. Fired from
 * hostedLabStatus once a pod looks reachable.
 */
export async function pushLabScriptUpdate(userId: string): Promise<boolean> {
  const last = lastScriptPushAt.get(userId) ?? 0;
  if (Date.now() - last < SCRIPT_PUSH_THROTTLE_MS) return false;
  const id = await runningInstance(userId);
  if (!id) return false;
  if (!(await ssmOnline(id))) return false;
  lastScriptPushAt.set(userId, Date.now());
  const url = cfg().syncUrl;
  const scriptUrl = `${url}/lab-scripts/Build-Environment.ps1`;
  const command = [
    "$ErrorActionPreference='Continue'",
    "$d=Join-Path $env:TEMP 'pvx-script-update'",
    "New-Item -ItemType Directory -Path $d -Force | Out-Null",
    "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12",
    "$f=Join-Path $d 'Build-Environment.ps1'",
    `Invoke-WebRequest -Uri '${scriptUrl}' -OutFile $f -UseBasicParsing -TimeoutSec 60`,
    verifyDownloaded("$f", "Build-Environment.ps1"),
    "$linked=Join-Path $env:ProgramData 'PurveX\\Build-Environment.ps1'",
    applyScriptUpdateCommand(url),
  ].join("; ");
  try {
    await ssm().send(
      new SendCommandCommand({
        InstanceIds: [id],
        DocumentName: "AWS-RunPowerShellScript",
        Comment: "Range lab script update",
        TimeoutSeconds: 120,
        Parameters: { commands: [command] },
      })
    );
    return true;
  } catch (err) {
    console.error("pushLabScriptUpdate failed", err instanceof Error ? err.message : err);
    return false;
  }
}

// ---- auto-stop ------------------------------------------------------------

/**
 * Terminates labs nobody has touched in HOSTED_LAB_IDLE_DAYS and forgets them.
 * A stopped lab still bills for its disks every month, so a student who signed
 * up, opened the lab once and never came back costs us until they cancel. The
 * next Start builds them a clean one from the image, which is what a reset
 * already does -- so the loss is the state of a lab they stopped using.
 */
export async function reapIdleHostedLabs(): Promise<number> {
  const c = cfg();
  if (!c.idleDays) return 0;
  const before = new Date(Date.now() - c.idleDays * 86_400_000);
  let reaped = 0;
  for (const { userId, row } of await hostedLabsIdleSince(before)) {
    try {
      const ids = podInstanceIds(row);
      if (ids.length) await ec2().send(new TerminateInstancesCommand({ InstanceIds: ids }));
      // A lab untouched for weeks has no session open, but if one somehow is,
      // deleting the row would take the charge with it.
      await endSession(userId, row);
      // Deleting the row is what frees the pod's security group for someone else.
      await deleteHostedLab(userId);
      reaped++;
    } catch (err) {
      console.error("hosted lab reclaim failed", row.instanceId, err instanceof Error ? err.message : err);
    }
  }
  return reaped;
}

/** Stops every lab past its stop time. Run by the cron route. */
// How long a machine may be up before it needs a session to account for it.
// Long enough that a launch in progress is never mistaken for an orphan.
const ORPHAN_GRACE_MINUTES = 20;

/**
 * Stops machines that are running with nobody accountable for them.
 *
 * Every other stop keys off stopAt, the end of the session a student paid
 * for. A lab that is up without one is invisible to all of them: the idle
 * stop refuses the row, and the due sweep asks for a stop time in the past,
 * which a NULL never is. One of these ran for seven and a half hours
 * reporting itself idle the whole time, and nothing was ever going to stop
 * it, because nothing was looking.
 *
 * A row says stopped and the machine says running, so the machine is wrong.
 * No refund: there is no session to refund, and the hours were never charged.
 */
export async function stopOrphanedHostedLabs(): Promise<number> {
  let stopped = 0;
  for (const { userId, row } of await hostedLabsWithNoSession()) {
    if (row.instanceId === POD_RESERVED) continue;
    try {
      const inst = await describe(row.instanceId).catch(() => null);
      if (inst?.state !== "running") continue;
      // A launch writes the row a moment after the machine starts, so a pod
      // that has only just come up looks orphaned for a few seconds. Stopping
      // one mid-launch would be a worse bug than the one this fixes.
      const age = inst.startedAt ? Date.now() - inst.startedAt : 0;
      if (age < ORPHAN_GRACE_MINUTES * 60_000) continue;
      console.error("hosted lab running with no session, stopping it", userId, row.instanceId, `${Math.round(age / 60_000)} min old`);
      if (await stopPod(row)) stopped += 1;
    } catch (err) {
      console.error("orphan stop failed", row.instanceId, err instanceof Error ? err.message : err);
    }
  }
  return stopped;
}

/** A running pod's owner, looked up fresh since the lab row itself carries no
 *  email -- the one thing isRangePro needs beyond the user id, for the admin
 *  and comp-list checks a subscription lookup alone cannot answer. */
async function emailFor(userId: string): Promise<string | null> {
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId).catch(() => ({ data: null }));
  return data?.user?.email ?? null;
}

/** Stops one student's running lab if they are not Pro right now, through
 *  whichever of the three paths (subscription, class, admin) is checked --
 *  cancelling one does not mean losing the lab if another still grants it. */
async function stopIfNotPro(userId: string, row: HostedLabRow): Promise<boolean> {
  const pro = await isRangePro({ id: userId, email: await emailFor(userId), name: null });
  if (pro) return false;
  console.error("hosted lab running for an account that is not Pro, stopping it", userId, row.instanceId);
  const stopped = await stopPod(row);
  await endSession(userId, row);
  return stopped;
}

/** Called right after a subscription stops granting Pro (cancelled, lapsed,
 *  payment failed), so a lab is stopped within the same request instead of
 *  waiting for the next daily sweep. A no-op if nothing is running. */
export async function stopHostedLabIfLapsed(userId: string): Promise<void> {
  const row = await loadHostedLab(userId);
  if (!row || !row.stopAt) return;
  await stopIfNotPro(userId, row).catch((err) =>
    console.error("lapsed-pro stop failed", userId, err instanceof Error ? err.message : err)
  );
}

/** The daily safety net: every lab with a session running, checked against
 *  billing. Catches what stopHostedLabIfLapsed cannot -- a cohort seat
 *  running out is a clock, not an event, so nothing ever calls it for one. */
export async function stopHostedLabsForLapsedPro(): Promise<number> {
  let stopped = 0;
  for (const { userId, row } of await hostedLabsRunning()) {
    try {
      if (await stopIfNotPro(userId, row)) stopped++;
    } catch (err) {
      console.error("lapsed-pro sweep failed", row.instanceId, err instanceof Error ? err.message : err);
    }
  }
  return stopped;
}

export async function stopDueHostedLabs(): Promise<number> {
  let stopped = 0;
  for (const { userId, row } of await hostedLabsDueToStop()) {
    try {
      const wasStopped = await stopPod(row);
      if (wasStopped) stopped++;
      // The only auto-stop path that used to leave no trace. A session ending
      // on time is routine, but it needed to be routine *and visible* -- the
      // silence here is what hid a six-minute session until someone went
      // looking at AWS directly.
      console.log("hosted lab auto-stop (session ended)", userId, row.instanceId, wasStopped);
      // Through endSession, not a bare write. Clearing the stop time here and
      // billing nowhere made a session that ran to its own end -- the most
      // ordinary stop there is -- free.
      await endSession(userId, row);
    } catch (err) {
      console.error("hosted lab auto-stop failed", row.instanceId, err instanceof Error ? err.message : err);
    }
  }
  return stopped;
}
