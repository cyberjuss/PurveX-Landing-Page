import "server-only";
import type { AcademyClass } from "@/lib/academy-classes";

// Academy email templates. One voice: short, plain, no dashes, few commas, no
// hype. Each returns { subject, html }; the html is inner content that sendEmail
// wraps in the branded shell (see lib/email.ts). The first node is a hidden
// preheader (inbox preview). Student links point at /range.

type Built = { subject: string; html: string };
type Named = { name: string | null; email?: string | null };

const INK = "#0f172a";
const INK2 = "#334155";
const MUTED = "#8a94a6";
const LINE = "#edeff3";
const ACCENT = "#6a5cff";
const TONE: Record<string, string> = { good: "#0f9f6e", warn: "#c4820e", bad: "#d93a3f", none: "#8a94a6" };

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] ?? c);
const base = (o: string) => o.replace(/\/$/, "");
const first = (name: string | null) => name?.trim().split(/\s+/)[0] || "there";

const h = (text: string) => `<h1 style="margin:0 0 20px;font-size:25px;line-height:1.25;color:${INK};font-weight:700;letter-spacing:-0.02em;">${esc(text)}</h1>`;
const p = (html: string) => `<p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:${INK2};">${html}</p>`;
/** The Robinhood-style opener: a short "Hi Name," line under the headline. */
const greet = (name: string | null) => `<p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:${INK2};">Hi ${esc(first(name))},</p>`;
const note = (html: string) => `<p style="margin:20px 0 0;font-size:13px;line-height:1.55;color:${MUTED};">${html}</p>`;
const mono = (text: string) => `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:${INK2};word-break:break-all;">${esc(text)}</span>`;
const pre = (text: string) => `<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(text)}</span>`;
/** The same action as a plain link, for a client that will not draw the button
 *  or a reader who would rather copy it. */
const fallback = (href: string, lead: string) =>
  `<p style="margin:16px 0 0;font-size:12.5px;line-height:1.6;color:${MUTED};">${esc(lead)}<br>` +
  `<a href="${href}" style="color:${ACCENT};text-decoration:underline;word-break:break-all;">${esc(href)}</a></p>`;

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 4px;"><tr><td style="border-radius:11px;background:${ACCENT};box-shadow:0 2px 8px rgba(106,92,255,0.32);">` +
  `<a href="${href}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;letter-spacing:0.01em;">${esc(label)}</a>` +
  `</td></tr></table>`;
const linkRow = (label: string, value: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:4px 0 0;background:#f7f8fa;border:1px solid ${LINE};border-radius:10px;"><tr>` +
  `<td style="padding:12px 14px;font-size:12.5px;">${label ? `<span style="display:block;color:${MUTED};margin-bottom:3px;">${esc(label)}</span>` : ""}${mono(value)}</td></tr></table>`;

/** One line and a button for the Range Discord, in Discord's own colour.
 *  Empty when the invite is not set, so an email never links nowhere. */
function discordInvite(): string {
  const invite = (process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? "").trim();
  if (!/^https:\/\/(discord\.gg|discord\.com\/invite)\//.test(invite)) return "";
  return (
    `<p style="margin:26px 0 12px;padding-top:20px;border-top:1px solid ${LINE};font-size:15px;line-height:1.65;color:${INK2};">` +
    "Students help each other in the Range Discord. Ask for a hint when you're stuck and share your wins.</p>" +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 4px;"><tr><td style="border-radius:11px;background:#5865F2;">` +
    `<a href="${esc(invite)}" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">Join the Range Discord</a>` +
    `</td></tr></table>`
  );
}

/** Sent to the instructor when their class is created. */
export function instructorSetupEmail(cls: AcademyClass, o: string): Built {
  const url = base(o);
  const join = `${url}/range/join?code=${encodeURIComponent(cls.code)}`;
  const html =
    pre(`Your dashboard and the link to invite students to ${cls.name}.`) +
    h(`Your class ${cls.name} is live`) +
    p("There are two quick steps to get your class running.") +
    p("<strong>First, see your class.</strong> Open your dashboard and sign in with this email to follow every student's progress in one place.") +
    button(`${url}/range/instructor`, "Open your dashboard") +
    p('<strong style="display:block;margin-top:18px;">Second, add your students.</strong> Share the link below with them. They open it, sign in, and land straight in your class.') +
    linkRow("Student link", join) +
    note(`If a student needs to type a code instead, the passcode is <strong style="color:${INK2};">${esc(cls.code)}</strong>.`);
  return { subject: `Your class ${cls.name} is live on PurveX Range`, html };
}

/** Sent to a student the first time they join a class. */
export function studentWelcomeEmail(student: Named, cls: AcademyClass, o: string): Built {
  const url = base(o);
  const html =
    pre("Your first lab is ready.") +
    h(`Welcome to ${cls.name}`) +
    greet(student.name) +
    p(`Welcome to ${esc(cls.name)}. The training is ready, with hands-on labs graded against a live environment, so you build the skills the job actually asks for rather than test-taking ones.`) +
    button(`${url}/range`, "Start training") +
    note("You can sign in with this email any time and pick up where you left off.");
  return { subject: `Welcome to ${cls.name} on PurveX Range`, html };
}

/** Sent once to a student who signed up on their own, when they finish onboarding.
 *  A class student gets studentWelcomeEmail instead. */
export function rangeWelcomeEmail(student: Named, o: string): Built {
  const url = base(o);
  const html =
    pre("Your first lessons and tickets are ready.") +
    h("Welcome to PurveX Range") +
    greet(student.name) +
    p("Your answers are in and Coach knows where to start you. Your first lessons and tickets are ready.") +
    button(`${url}/range`, "Start training") +
    discordInvite() +
    note("You can sign in with this email any time and pick up where you left off.");
  return { subject: "Welcome to PurveX Range", html };
}

/** Retention: a student who has gone quiet. */
export function studentNudgeEmail(student: Named, o: string): Built {
  const url = base(o);
  const html =
    pre("The lab is where you left it.") +
    h("Pick up where you left off") +
    greet(student.name) +
    p("It has been about a week since your last session, and your lab is exactly where you left it. Ten minutes is enough to get moving again and keep your momentum going.") +
    button(`${url}/range`, "Jump back in") +
    note("Even a single daily drill keeps your streak alive.");
  return { subject: "The lab is waiting for you", html };
}

/** Retention: an account with no sign-in or portal activity for about a week.
 *  `started` is false for a signup who never trained, which is a different
 *  message from a student who has a lab to come back to. */
export function dormantNudgeEmail(student: Named, started: boolean, o: string): Built {
  const url = base(o);
  const html = started
    ? pre("Your training is where you left it.") +
      h("Pick up where you left off") +
      greet(student.name) +
      p("You have not signed in for about a week. Your progress and your lab are exactly where you left them, so a ten minute session is enough to get moving again.") +
      button(`${url}/range`, "Open the portal") +
      note("A single drill a day is enough to keep your streak alive.")
    : pre("Your first lesson takes about ten minutes.") +
      h("Ready when you are") +
      greet(student.name) +
      p("You made a PurveX Range account about a week ago and have not started yet. The first lesson takes about ten minutes and ends in a hands-on task, so you finish it with something real to show.") +
      button(`${url}/range`, "Start training") +
      note("You can stop and pick up any time. Nothing you finish is lost.");
  return { subject: started ? "Pick up where you left off" : "Your PurveX Range account is ready", html };
}

/** Sent as a cohort student's 12 weeks of free access runs out. `ended` is
 *  false a week before it lapses and true once it has, which changes only the
 *  framing. Either way the choice is the same: Range Pro, or stay free. */
export function cohortEndingEmail(student: Named, ended: boolean, o: string): Built {
  const url = base(o);
  const html =
    pre(ended ? "Keep your lab, or stay on the free plan." : "Your cohort access ends in a week.") +
    h(ended ? "Your cohort access has ended" : "Your cohort access ends soon") +
    greet(student.name) +
    p(
      ended
        ? "Your 12 weeks with the class are up, so your cloud lab, PurveX Coach and Proof Profile publishing are paused for now. You can turn them back on any time."
        : "You are about a week from the end of your 12 weeks with the class. After that your cloud lab, PurveX Coach and Proof Profile publishing pause unless you continue on Range Pro."
    ) +
    p("Range Pro is $79 a month and keeps all of it: your own Microsoft Sentinel workspace, your cloud lab in a browser tab, the coach that reads your lab, and a Proof Profile any employer can verify.") +
    button(`${url}/range/upgrade`, "Get Range Pro") +
    p("Prefer to stay free? You keep every lesson, every case, the Ticket Queue and the daily drill. Nothing you have finished goes away.") +
    note("Cancel in one click, any time.") +
    fallback(`${url}/range/upgrade`, "Or open this link:");
  return { subject: ended ? "Your PurveX cohort access has ended" : "Your PurveX cohort access ends in a week", html };
}

/** Sent a day before a Range Pro free trial ends, so the charge that follows
 *  it is never a surprise. The trial auto-continues into a paid subscription
 *  unless the student cancels first -- this is the one chance to say so
 *  before the card is charged, not after. */
export function trialEndingEmail(student: Named, until: Date, o: string): Built {
  const url = base(o);
  const when = until.toLocaleDateString(undefined, { dateStyle: "long" });
  const html =
    pre(`Your trial ends ${when}. $79 bills then unless you cancel.`) +
    h(`Your Range Pro trial ends ${when}`) +
    greet(student.name) +
    p(
      `Your free trial ends ${when}. After that, $79 bills to the card on file and you carry on with everything Pro: your own Microsoft Sentinel workspace, your cloud lab, PurveX Coach, and a Proof Profile you can publish.`
    ) +
    p("Want to keep it? Nothing to do. It continues on its own.") +
    button(`${url}/range/upgrade`, "Manage billing or cancel") +
    note("Cancel before the trial ends and you will not be charged.") +
    fallback(`${url}/range/upgrade`, "Or open this link:");
  return { subject: `Your Range Pro trial ends ${when}`, html };
}

export type DigestInput = {
  className: string;
  students: number;
  active: number;
  stuck: number;
  avgReadiness: number | null;
  attention: { name: string; reason: string; tone: keyof typeof TONE }[];
};

/** Retention: a weekly class digest for the instructor. */
export function instructorDigestEmail(d: DigestInput, o: string): Built {
  const url = base(o);
  const stat = (label: string, value: string, color = INK) =>
    `<td width="33%" style="padding:16px 12px;text-align:center;border-right:1px solid ${LINE};">` +
    `<div style="font-size:28px;font-weight:700;line-height:1;color:${color};">${esc(value)}</div>` +
    `<div style="margin-top:7px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};">${esc(label)}</div></td>`;
  const stats =
    `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:4px 0 22px;background:#f7f8fa;border:1px solid ${LINE};border-radius:14px;"><tr>` +
    stat("Active", String(d.active)) +
    stat("Stuck", String(d.stuck), d.stuck ? TONE.warn : INK) +
    `<td width="34%" style="padding:16px 12px;text-align:center;">` +
    `<div style="font-size:28px;font-weight:700;line-height:1;color:${INK};">${d.avgReadiness === null ? "—" : esc(String(d.avgReadiness))}</div>` +
    `<div style="margin-top:7px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};">Avg readiness</div></td>` +
    `</tr></table>`;
  const list = d.attention.length
    ? `<p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${MUTED};">Needs a look</p>` +
      d.attention
        .slice(0, 8)
        .map(
          (a) =>
            `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 2px;"><tr>` +
            `<td style="padding:9px 0;border-bottom:1px solid ${LINE};font-size:14px;color:${INK};font-weight:600;">${esc(a.name)}</td>` +
            `<td align="right" style="padding:9px 0;border-bottom:1px solid ${LINE};font-size:13px;color:${TONE[a.tone] ?? MUTED};">${esc(a.reason)}</td></tr></table>`
        )
        .join("")
    : `<p style="margin:0;font-size:14px;color:${TONE.good};font-weight:600;">Everyone is moving. Nobody is stuck or quiet.</p>`;
  const html =
    pre(`${d.className}: ${d.active} active, ${d.stuck} stuck this week.`) +
    h(`${d.className} this week`) +
    p(`Here is how your class is doing. You have ${d.students} student${d.students === 1 ? "" : "s"}, with ${d.active} active this week and ${d.attention.length} who could use a look.`) +
    stats +
    list +
    `<div style="height:20px;"></div>` +
    button(`${url}/range/instructor`, "Open your class") +
    note("You get this weekly for each class you run.");
  return { subject: `${d.className}: your weekly class digest`, html };
}

/** Retention: a student passed a lab or cleared a milestone. */
export function studentMilestoneEmail(student: Named, title: string, o: string): Built {
  const url = base(o);
  const html =
    pre(`Nice work. You cleared ${title}.`) +
    h("Nice work") +
    greet(student.name) +
    p(`You passed ${esc(title)}, which is real hands-on evidence of the skill rather than a quiz score.`) +
    button(`${url}/range`, "Keep going") +
    note("Every lab you clear adds to your proof profile.");
  return { subject: `Nice work on ${title}`, html };
}

/** Sent to the instructor when a new student joins their class. */
export function studentJoinedEmail(className: string, studentName: string, o: string): Built {
  const url = base(o);
  const html =
    pre(`${studentName} joined ${className}.`) +
    h(`${studentName} joined ${className}`) +
    p(`${esc(studentName)} just joined your class. Reaching out early to welcome them tends to help new students get started and stay engaged.`) +
    button(`${url}/range/instructor`, "Open your class") +
    note("You can follow their progress any time on your dashboard.");
  return { subject: `${studentName} joined ${className}`, html };
}

/** Sent to a Pro student once their per-student Microsoft Sentinel workspace is
 *  provisioned. Carries the Entra B2B redeem link, so Microsoft's own generic
 *  invitation email is suppressed and this branded one is the only invite the
 *  student gets. The redeem link is a credential, so it goes to the invited
 *  address only and is never logged or shown in the UI. */
export function sentinelInviteEmail(student: Named, redeemUrl: string, o: string): Built {
  const url = base(o);
  const html =
    pre("Your own Microsoft Sentinel workspace is ready to query.") +
    h("Your Sentinel workspace is ready") +
    greet(student.name) +
    p("Your Range Pro plan now includes your own Microsoft Sentinel workspace. Your lab ships its logs straight there, so you hunt real telemetry in the same console a SOC analyst uses on the job.") +
    p("One click sets up your access. After that, open Microsoft Sentinel, pick the log-purvex workspace, and run your first query.") +
    button(redeemUrl, "Set up your Sentinel access") +
    p('<strong style="display:block;margin-top:4px;">Two quick things.</strong> Accept the access on the first screen, and switch your directory to PurveX if Azure asks. Your workspace is the only one you will see.') +
    fallback(redeemUrl, "Or paste this into your browser:") +
    note(`This link is just for you, so please do not forward it. Once you are in, everything else lives at <a href="${url}/range" style="color:${ACCENT};text-decoration:underline;">your Range</a>.`);
  return { subject: "Your Microsoft Sentinel workspace is ready", html };
}

/** Standalone signup confirmation (used by /api/academy/signup). */
export function signupConfirmEmail(actionLink: string): Built {
  const html =
    pre("Confirm your email to finish setting up.") +
    h("Confirm your email") +
    p("Thanks for signing up. One click confirms this address and finishes setting up your PurveX account.") +
    button(actionLink, "Confirm email") +
    fallback(actionLink, "Or paste this into your browser:") +
    note("If you did not sign up, you can safely ignore this email and nothing will happen.");
  return { subject: "Confirm your PurveX email", html };
}

/** Standalone password reset content (used by /api/reset-password). */
export function passwordResetEmail(actionLink: string): Built {
  const html =
    pre("Reset your password. The link lasts an hour.") +
    h("Reset your password") +
    p("Someone asked to reset the password on your PurveX account. Choose a new one within the hour and this link stops working after that.") +
    button(actionLink, "Reset your password") +
    fallback(actionLink, "Or paste this into your browser:") +
    note("If that was not you then ignore this email and your password stays as it is.");
  return { subject: "Reset your PurveX password", html };
}

/** Sent when a student asks to hear about a phase that is still coming soon. */
export function phaseInterestEmail(student: Named, phase: { label: string; title: string; points: string[] }, o: string): Built {
  const url = base(o);
  const list = phase.points.map((pt) => `&bull; ${esc(pt)}`).join("<br>");
  const html =
    pre(`We'll email you the day ${phase.label} opens.`) +
    h(`You're on the list for ${phase.label}`) +
    greet(student.name) +
    p(`Thanks. We'll email you when ${esc(phase.label)}, ${esc(phase.title)}, opens.`) +
    p(list) +
    button(`${url}/range`, "Keep going in Phase 1") +
    note("One more email when it opens. Nothing else.");
  return { subject: `You're on the list for ${phase.label}`, html };
}

/** Sent once, to everyone on the list, when a phase opens. */
export function phaseOpenEmail(student: Named, phase: { slug: string; label: string; title: string; points: string[] }, o: string): Built {
  const url = base(o);
  const list = phase.points.map((pt) => `&bull; ${esc(pt)}`).join("<br>");
  const html =
    pre(`${phase.label} is open in your Range.`) +
    h(`${phase.label} is open`) +
    greet(student.name) +
    p(`You asked us to let you know. ${esc(phase.label)}, ${esc(phase.title)}, is now open in your Range.`) +
    p(list) +
    button(`${url}/range/${phase.slug}`, `Start ${phase.label}`) +
    fallback(`${url}/range/${phase.slug}`, "Or copy this link:") +
    note("This is the one email you asked for.");
  return { subject: `${phase.label} is open: ${phase.title}`, html };
}
