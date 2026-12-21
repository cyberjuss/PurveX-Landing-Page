import type { ReactNode } from "react";
import { CASE_WEEK0, CASE_WEEK2, CASE_WEEK3, CASE_WEEK4, CASE_WEEK5, CASE_WEEK6, CASE_WEEK7 } from "./soc-cases-weeks";

// The cases the SOC console plays. Everything the console says or shows about a
// case lives here, so the console itself is the same for every case: the
// steps, the flags, the detection test, the triage and the report. Sample data
// for now: the console says so on screen.

export type CaseStepId = 1 | 2 | 3 | 4 | 5 | 6;

/** One student's version of the attack: who, what, and the answers it produces. */
export type CaseVariant = {
  code: string;
  /** The actor the case is about: an account, or a source address. */
  account: string;
  summary: string;
  techniques: { id: string; name: string }[];
  /** The recorded activity, one line per event, sealed until the hunt. */
  commands: string[];
  /** Per event, who it names, when that differs from the actor (a name tried, say). */
  who?: string[];
  answers: Record<string, string[]>;
  answerHint: string;
};

export type CaseFlag = { id: string; name: string; q: string; hint: string; coach: string; log: (v: CaseVariant) => ReactNode };

export type SocCaseDef = {
  incident: string;
  title: string;
  /** Top bar kicker. */
  kicker: string;
  /** Step 1 eyebrow. */
  eyebrow: string;
  lead: string;
  host: string;
  workspace: string;
  person: { name: string; role: string; initial: string };
  brief: ReactNode[];
  chain: { stages: string[]; at: number } | null;
  tactic: { name: string; id: string };
  /** What a recorded line is, in the replay and the event table. */
  eventLabel: string;
  linePrompt: string;
  columnLabel: string;
  whoLabel: string;
  sealTitle: string;
  investigation: string;
  huntGoal: string;
  variants: CaseVariant[];
  flags: CaseFlag[];
  queries: { t: string; q: string }[];
  rule: { name: string; kql: string };
  replayAccount: string;
  replayMsg: string;
  lookalike: string;
  lookalikeSub: string;
  triageIncident: string;
  severity: string;
  msgs: {
    replay: ReactNode;
    hunt: ReactNode;
    detect: (v: CaseVariant) => ReactNode;
    triage: ReactNode;
    report: ReactNode;
  };
  ruleLead: string;
  triageChecks: [string, string][];
  timelineSeed: (v: CaseVariant) => { t: string; e: string };
  /** Clock time (hh:mm) the recorded activity starts at. */
  burstAt: string;
  /** When the lead speaks: the brief, each of steps 2-6, and the close. */
  clock?: [string, string, string, string, string, string, string];
  checks: (text: string, v: CaseVariant) => { label: string; ok: boolean }[];
  summaryPlaceholder: (v: CaseVariant) => string;
  iocPlaceholder: (v: CaseVariant) => string;
  containHelp: string;
  gradeFacts: string;
  coach: Record<CaseStepId, { nudge: string; prompts: string[]; replies: string[] }>;
  close: { contain: string; escalate: string; close: string };
  closeTail: string;
};

const KILL_CHAIN = ["Reconnaissance", "Weaponization", "Delivery", "Exploitation", "Installation", "Command and Control", "Actions on Objectives"];

// ---- Case 1: the design sample (dev preview) ------------------------------------

export const CASE_DEMO: SocCaseDef = {
  incident: "INC-1201",
  title: "Domain discovery from a finance account",
  kicker: "Phase 2 · SOC Center · Case 1 of 7",
  eyebrow: "Case 1 of 7 · Reconnaissance · about 45 minutes",
  lead: "Earlier today, an account with no IT responsibilities ran a series of domain discovery commands on a domain controller in under two minutes. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: { name: "Noor", role: "Tier 2 lead", initial: "N" },
  brief: [
    <>Defender flagged a finance account enumerating the domain from DC01 late this morning. I need to know whether this is a user exploring the system or someone mapping our environment.</>,
    <>The alert gave us a summary but not the full process telemetry, so we will replay the session in your lab first. Then find out who did it and what they ran, build a rule so we catch the next one ourselves, and send me your report before you hand off.</>,
  ],
  chain: { stages: ["Reconnaissance", "Credential access", "Privilege escalation", "Lateral movement", "Persistence", "Exfiltration", "Impact"], at: 0 },
  tactic: { name: "Discovery", id: "TA0007" },
  eventLabel: "Sysmon 1",
  linePrompt: "PS C:\\> ",
  columnLabel: "Command line",
  whoLabel: "Account",
  sealTitle: "account sealed",
  investigation: "Identify the account, the commands and their sequence from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to find who ran the commands and what they ran.",
  variants: [
    {
      code: "R-4821-A",
      account: "t.okafor",
      summary: "A quick sweep: who am I, what is this machine, who are the users and admins, and which domains do we trust.",
      techniques: [
        { id: "T1033", name: "Owner discovery" },
        { id: "T1082", name: "System info" },
        { id: "T1087", name: "Account discovery" },
        { id: "T1069", name: "Group discovery" },
        { id: "T1482", name: "Trust discovery" },
      ],
      commands: ["whoami /all", "systeminfo", "net user", 'net group "Domain Admins" /domain', "nltest /domain_trusts", "net view /domain"],
      answers: { f1: ["tokafor", "purvextokafor"], f2: ["6", "six"], f3: ["whoamiall", "whoami"], f4: ["domain"] },
      answerHint: "t.okafor · 6 · whoami /all · /domain",
    },
    {
      code: "R-4821-B",
      account: "m.reyes",
      summary: "Goes straight for power: local admins, the most privileged domain group, and where the domain controllers are.",
      techniques: [
        { id: "T1033", name: "Owner discovery" },
        { id: "T1069", name: "Group discovery" },
        { id: "T1018", name: "Remote system discovery" },
        { id: "T1087", name: "Account discovery" },
      ],
      commands: ["whoami /groups", "net localgroup administrators", 'net group "Enterprise Admins" /domain', "nltest /dclist:purvex.local", "dsquery user -limit 50"],
      answers: { f1: ["mreyes", "purvexmreyes"], f2: ["5", "five"], f3: ["whoamigroups", "whoami"], f4: ["domain"] },
      answerHint: "m.reyes · 5 · whoami /groups · /domain",
    },
    {
      code: "R-4821-C",
      account: "a.lindqvist",
      summary: "Starts with the network around the host, then the domain's users, admins, trusts and shares.",
      techniques: [
        { id: "T1016", name: "Network config discovery" },
        { id: "T1087", name: "Account discovery" },
        { id: "T1069", name: "Group discovery" },
        { id: "T1482", name: "Trust discovery" },
        { id: "T1135", name: "Share discovery" },
      ],
      commands: ["hostname", "ipconfig /all", "net user /domain", 'net group "Domain Admins" /domain', "nltest /domain_trusts /all_trusts", "arp -a", "net share"],
      answers: { f1: ["alindqvist", "purvexalindqvist"], f2: ["7", "seven"], f3: ["hostname"], f4: ["domain"] },
      answerHint: "a.lindqvist · 7 · hostname · /domain",
    },
  ],
  flags: [
    { id: "f1", name: "Actor", q: "Which account ran the discovery commands?", hint: "Filter Sysmon process events (Event ID 1) to the last hour and look at the user on each one.", coach: "Start with every process event from the last hour. Which column tells you who started each process? If one name keeps showing up next to commands like whoami and net group, ask yourself whether that account has any reason to run them.", log: (v) => <>Actor identified: <b>{v.account}</b></> },
    { id: "f2", name: "Activity volume", q: "How many distinct discovery commands did that account run during the burst?", hint: "Use summarize with dcount() on the command line, grouped by account, within a short time bin.", coach: "You found the account. Now, does the question ask for all of its events, or only the different commands? Which KQL function counts unique values? Try it on that account in a short time window and check the number against what you see in the rows.", log: (v) => <>{v.commands.length} distinct commands in one burst</> },
    { id: "f3", name: "First command", q: "Which command ran first?", hint: "Sort that account's events by TimeGenerated ascending and take the first one.", coach: "First means earliest. Which column holds the time of each event, and which direction do you need to sort it so the oldest one comes to the top?", log: (v) => <>First command: <b>{v.commands[0]}</b></> },
    { id: "f4", name: "Command scope", q: "In the net group command line, which switch directs the query to a domain controller?", hint: "Read the full CommandLine field of the net group event. The switch appears at the end.", coach: "Open the net group event and read the whole command line, not just the command name. Which part tells Windows to ask a domain controller instead of the local machine?", log: () => <>Queries sent to the domain controller</> },
  ],
  queries: [
    { t: "14:02", q: "Event | where EventID == 1 | where TimeGenerated > ago(1h)" },
    { t: "14:04", q: "Event | where EventID == 1 | summarize count() by UserName" },
    { t: "14:07", q: 'Event | where EventID == 1 and UserName has "{last}" | sort by TimeGenerated asc' },
  ],
  rule: {
    name: "Discovery burst by one account",
    kql: `Event
| where Source == "Microsoft-Windows-Sysmon" and EventID == 1
| extend Cmd = extract(@"CommandLine: (.*)", 1, RenderedDescription)
| where Cmd has_any ("whoami", "systeminfo", "hostname", "ipconfig", "net user", "net group", "net localgroup", "net view", "net share", "nltest", "dsquery", "arp")
| summarize Commands = dcount(Cmd) by UserName, Computer, bin(TimeGenerated, 5m)
| where Commands >= 4`,
  },
  replayAccount: "r.alvarez",
  replayMsg: "Running a new discovery variant on DC01 as r.alvarez…",
  lookalike: "IT admin j.chen running net user under approved change CHG-2210",
  lookalikeSub: "Approved admin change",
  triageIncident: "INC-1207",
  severity: "Medium",
  msgs: {
    replay: <p>Range has the session from the alert. Replay it on DC01 and confirm every event lands in Sentinel. I&apos;ve kept the account and the commands out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Answer four questions for me: who ran it, how much they ran, where they started, and whether they went after the domain itself.</p>,
    detect: (v) => <p>So it was <strong>{v.account}</strong>: {v.commands.length} commands in under two minutes, starting with <span className="sm-mono">{v.commands[0]}</span>. We only caught it because Defender happened to flag it. Build me a rule that catches the next one on its own, without paging us every time IT runs net user.</p>,
    triage: <><p>Your rule has its first catch: <strong>r.alvarez</strong>, running the same pattern on DC01. Treat it as real from here on. Two finance accounts mapping the domain on the same day is no longer one curious user.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. This leaves the SOC tonight, so whoever picks it up must be able to act without calling you. Give me both accounts, the timeline, your decision and what you checked to rule out an approved change.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new variant from a different account, and against legitimate admin activity that looks similar.",
  triageChecks: [
    ["Assigned to you", "Owner"],
    ["Closed, or escalated with a note", "Status"],
    ["Classified as true positive", "Range ran a real attack"],
    ["Comment links the activity to the first account", "Comments"],
  ],
  timelineSeed: (v) => ({ t: "14:00:12", e: `${v.account} ran ${v.commands[0]} on DC01` }),
  burstAt: "14:00",
  checks: (text, v) => [
    { label: "Both accounts identified", ok: text.includes(v.account.split(".")[1]) && text.includes("alvarez") },
    { label: "Host identified", ok: text.includes("dc01") },
    { label: "Incident INC-1207 referenced", ok: text.includes("inc-1207") },
  ],
  summaryPlaceholder: (v) => `At 14:00, the account ${v.account} ran ${v.commands.length} domain discovery commands on DC01. At 14:21, r.alvarez ran the same pattern…`,
  iocPlaceholder: (v) => `${v.account}, r.alvarez, DC01, net group /domain`,
  containHelp: "Disable both accounts and close as a true positive.",
  gradeFacts: "Both accounts and the host match the activity Range generated.",
  coach: {
    1: {
      nudge: "Noor's core question is whether this is a user exploring the system or someone mapping the environment. Keep it in mind at every step.",
      prompts: ["What should I look for first?", "What is domain discovery?"],
      replies: [
        "A good place to start. Before you look at any logs, consider this: what would a curious finance clerk run on a domain controller, and what would someone mapping the network run? Write down two or three differences. You'll test them against your own telemetry in step 3.",
        "Discovery is an attacker asking the network to describe itself: who the users are, which groups have power, which domains trust each other. When you find the commands in step 3, ask which of those questions each one answers.",
      ],
    },
    2: {
      nudge: "You won't see the account or the commands here, just as you wouldn't see an attacker's screen. Your logs are the only witness, and you'll question them in step 3.",
      prompts: ["My events aren't appearing", "Why are the details hidden?"],
      replies: [
        "Let's work through it. Did every command finish without an error in PowerShell? Then think about the path the event takes: Sysmon on DC01, the monitoring agent, then your workspace. Which of those can you check from the Defender portal?",
        "In a real SOC you never watch the attacker type. You see only what Sysmon recorded and Sentinel kept. Range hides the account and the commands so the hunt is yours to solve. Which field would you check first to find out who ran them?",
      ],
    },
    3: {
      nudge: "Start broad, then narrow. Retrieve every process event from the last hour, then filter by account.",
      prompts: ["Which table should I query?", "How do I count distinct commands?", "I'm stuck on a flag"],
      replies: [
        "Sysmon process creation is Event ID 1. Which table does your workspace send Windows events to? Run a query for the last hour, look at the columns you get back, and tell me which one holds the user.",
        "You already know how to group rows by account. What happens if you count unique command lines instead of all rows? Try it inside a short time bin and see whether one account stands out.",
        "Tell me what you've run so far and what came back. What did you expect to see that wasn't there?",
      ],
    },
    4: {
      nudge: "Your rule should detect the pattern, not this one account. Consider what legitimate admin activity might also trigger it.",
      prompts: ["What should my threshold be?", "How do I avoid false alerts?"],
      replies: [
        "Look back at the burst you found. How many discovery commands, in how many minutes? Now consider a busy morning for an IT admin. Where would you set the threshold so the first triggers the rule and the second does not?",
        "Range will replay an approved admin change that runs net user. What is different about that activity: the account, the number of commands, or the mix? Which of those can your query check?",
      ],
    },
    5: {
      nudge: "Classify based on the evidence. Your comment should give Tier 2 everything they need to act.",
      prompts: ["True positive or benign?", "Are the two accounts connected?", "What goes in my comment?"],
      replies: [
        "What caused this incident? If the activity really happened and matches what the rule is looking for, which classification fits? What evidence in the incident backs that up?",
        "Compare the two bursts. Same host? Similar commands, in a similar order? A similar time window? What would two unrelated users exploring on their own look like, and does this match it?",
        "Imagine Tier 2 reading it with no context. Which account, which host, which commands, and when? What did you already rule out?",
      ],
    },
    6: {
      nudge: "Write for the analyst who picks this up next: both accounts, what they ran and when, how confident you are and what you decided.",
      prompts: ["Is my summary clear enough?", "Which decision fits?"],
      replies: [
        "Read your summary as if you'd just come on shift. In two lines, can you tell who did what, on which host, and when? What would you still need to ask?",
        "Go back to Noor's question: exploring, or mapping the domain? You now have two accounts running the same pattern. Which decision follows from that, and what did you check to rule out an approved change?",
      ],
    },
  },
  close: {
    contain: "Thank you. I've disabled both accounts and passed your report to incident response; they'll work from your timeline.",
    escalate: "Thank you. I've taken the escalation, disabled both accounts and passed your note to incident response.",
    close: "Thank you for the report. With two accounts showing the same pattern, I've reopened it as a true positive and disabled both. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on in production, so next time we'll know within five minutes.",
};

// ---- Week 1 · Reconnaissance: Names That Don't Exist ---------------------------
// The same story as the week's briefing: overnight failed sign-ins on the
// domain controller, most for names that are not in the directory. A name that
// does not exist fails with Sub Status 0xC0000064; a real account with the
// wrong password fails with 0xC000006A. Someone guessing names is mapping the
// firm's accounts before trying passwords.

const W1_NAMES = (names: string[], real: string) => [...names.map((n) => `${n} · 0xC0000064`), `${real} · 0xC000006A`];

export const CASE_WEEK1: SocCaseDef = {
  incident: "INC-1073",
  title: "Names That Don't Exist",
  kicker: "Phase 2 · SOC Center · Week 1 · Reconnaissance",
  eyebrow: "Week 1 · Reconnaissance · about 45 minutes",
  lead: "Overnight, Defender flagged a cluster of failed sign-ins on the domain controller. Most were for account names that are not in the directory. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: { name: "Riley Grant", role: "Tier 2 lead", initial: "R" },
  brief: [
    <>Defender flagged a cluster of failed sign-ins on DC01 overnight. Before the morning stand-up I need to know what they are: someone mapping the firm&apos;s accounts, or someone guessing their passwords.</>,
    <>We will replay the overnight activity in your lab first. Then find out which names were tried, whether any of them are real, and where the attempts came from. Build a rule so we catch the next sweep ourselves, and send me a ticket I can file without asking you a single follow-up question.</>,
  ],
  chain: { stages: KILL_CHAIN, at: 0 },
  tactic: { name: "Reconnaissance", id: "TA0043" },
  eventLabel: "4625",
  linePrompt: "4625  ",
  columnLabel: "Name tried · Sub Status",
  whoLabel: "Source",
  sealTitle: "source and names sealed",
  investigation: "Identify which names were tried, which one is real, and where the attempts came from, from your own logs.",
  huntGoal: "Use your own Security log to find which names were tried, which one is real, and where the attempts came from.",
  variants: [
    {
      code: "R-1073-A",
      account: "10.20.4.57",
      summary: "A short list of likely names, then one real account tried with a wrong password.",
      techniques: [
        { id: "T1589.003", name: "Gather victim identity: employee names" },
        { id: "T1110.003", name: "Password spraying (the follow-up)" },
      ],
      commands: W1_NAMES(["b.hartley", "admin.backup", "s.mercer", "finance.svc"], "omar.haddad"),
      who: ["b.hartley", "admin.backup", "s.mercer", "finance.svc", "omar.haddad"],
      answers: { f1: ["4", "four"], f2: ["0xc0000064", "c0000064"], f3: ["omarhaddad", "purvexomarhaddad", "purvexfinancialomarhaddad"], f4: ["10.20.4.57", "1020457"] },
      answerHint: "4 · 0xC0000064 · omar.haddad · 10.20.4.57",
    },
    {
      code: "R-1073-B",
      account: "10.20.4.83",
      summary: "Names built from a guessed pattern, a service-style name, and one real account.",
      techniques: [
        { id: "T1589.003", name: "Gather victim identity: employee names" },
        { id: "T1110.003", name: "Password spraying (the follow-up)" },
      ],
      commands: W1_NAMES(["j.wexford", "svc.backup", "k.oduya", "helpdesk01", "r.pratt"], "zoe.martin"),
      who: ["j.wexford", "svc.backup", "k.oduya", "helpdesk01", "r.pratt", "zoe.martin"],
      answers: { f1: ["5", "five"], f2: ["0xc0000064", "c0000064"], f3: ["zoemartin", "purvexzoemartin", "purvexfinancialzoemartin"], f4: ["10.20.4.83", "1020483"] },
      answerHint: "5 · 0xC0000064 · zoe.martin · 10.20.4.83",
    },
    {
      code: "R-1073-C",
      account: "10.20.4.112",
      summary: "Three guesses at common names, then one real account in Wealth Management.",
      techniques: [
        { id: "T1589.003", name: "Gather victim identity: employee names" },
        { id: "T1110.003", name: "Password spraying (the follow-up)" },
      ],
      commands: W1_NAMES(["m.calloway", "test.user", "a.lindqvist"], "liam.donnelly"),
      who: ["m.calloway", "test.user", "a.lindqvist", "liam.donnelly"],
      answers: { f1: ["3", "three"], f2: ["0xc0000064", "c0000064"], f3: ["liamdonnelly", "purvexliamdonnelly", "purvexfinancialliamdonnelly"], f4: ["10.20.4.112", "10204112"] },
      answerHint: "3 · 0xC0000064 · liam.donnelly · 10.20.4.112",
    },
  ],
  flags: [
    { id: "f1", name: "Names tried", q: "How many different names that do not exist were tried?", hint: "Filter failed sign-ins (Event ID 4625) to the last hour and count the distinct target names whose Sub Status means the account does not exist.", coach: "Every failure is event 4625, but only some of them are for names that do not exist. Which field tells the two kinds apart? Count the different names with that value, not the rows.", log: (v) => <>{(v.who?.length ?? 1) - 1} names tried that are not in the directory</> },
    { id: "f2", name: "Failure code", q: "What Sub Status does Windows record when the name tried does not exist?", hint: "Open one of the failures for an unknown name and read the Sub Status field.", coach: "Compare a failure for a name that does not exist with the failure for the real account. Both say the sign-in failed. Which field differs between them, and what value does the unknown name carry?", log: () => <>Unknown names fail with <b>0xC0000064</b></> },
    { id: "f3", name: "The real one", q: "Which name that was tried is a real account?", hint: "Find the one failure whose Sub Status means the account exists but the password was wrong.", coach: "Most names failed because they do not exist. One failed for a different reason. What does 0xC000006A mean, and which name carries it?", log: (v) => <>Real account tried: <b>{v.who?.[v.who.length - 1]}</b></> },
    { id: "f4", name: "Source", q: "Which address did the attempts come from?", hint: "Read the Source Network Address in the attempts. They all share one.", coach: "A sweep like this usually comes from one place. Which field in event 4625 records where the sign-in came from, and is it the same on every attempt?", log: (v) => <>Attempts came from <b>{v.account}</b></> },
  ],
  queries: [
    { t: "06:02", q: "SecurityEvent | where EventID == 4625 | where TimeGenerated > ago(8h)" },
    { t: "06:04", q: "SecurityEvent | where EventID == 4625 | summarize count() by SubStatus" },
    { t: "06:07", q: 'SecurityEvent | where EventID == 4625 and SubStatus =~ "0xc0000064" | summarize dcount(TargetUserName) by IpAddress' },
  ],
  rule: {
    name: "Name guessing from one source",
    kql: `SecurityEvent
| where EventID == 4625 and SubStatus =~ "0xc0000064"
| summarize Names = dcount(TargetUserName) by IpAddress, Computer, bin(TimeGenerated, 10m)
| where Names >= 3`,
  },
  replayAccount: "10.20.4.91",
  replayMsg: "Running a new sweep of guessed names on DC01 from 10.20.4.91…",
  lookalike: "help desk technician priya.nair mistyping a username once while resetting a password",
  lookalikeSub: "One honest typo",
  triageIncident: "INC-1098",
  severity: "Medium",
  msgs: {
    replay: <p>Range has the overnight activity from the alert. Replay it on DC01 and confirm every failure lands in Sentinel. I&apos;ve kept the names and the source out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Answer four questions for me: how many made-up names were tried, what the failure code says, which name is real, and where it all came from.</p>,
    detect: (v) => <p>So it came from <strong>{v.account}</strong>: {(v.who?.length ?? 1) - 1} names that don&apos;t exist, then one real account. We only caught it because Defender happened to flag it. Build me a rule that catches the next sweep on its own, without paging us every time someone at the help desk mistypes a name.</p>,
    triage: <><p>Your rule has its first catch: another sweep, from <strong>10.20.4.91</strong>, guessing names on DC01. Treat it as real from here on. Two sources guessing names in one night is someone working through a list.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. This goes into the stand-up, so the ticket has to stand on its own. Give me both sources, the names that matter, the timeline, your decision and what you checked to rule out an honest mistake.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new sweep from a different source, and against an honest typo that looks similar.",
  triageChecks: [
    ["Assigned to you", "Owner"],
    ["Closed, or escalated with a note", "Status"],
    ["Classified as true positive", "Range ran a real sweep"],
    ["Comment links the sweep to the first source", "Comments"],
  ],
  timelineSeed: (v) => ({ t: "02:07:12", e: `First failed sign-in from ${v.account} for ${v.who?.[0] ?? "an unknown name"}` }),
  burstAt: "02:07",
  clock: ["06:00", "06:01", "06:03", "06:12", "06:22", "06:27", "06:34"],
  checks: (text, v) => [
    { label: "Both sources identified", ok: text.includes(v.account) && text.includes("10.20.4.91") },
    { label: "The real account named", ok: text.includes((v.who?.[v.who.length - 1] ?? "").toLowerCase()) },
    { label: "Incident INC-1098 referenced", ok: text.includes("inc-1098") },
  ],
  summaryPlaceholder: (v) => `At 02:07, ${v.account} tried ${(v.who?.length ?? 1) - 1} names that do not exist on DC01, then the real account ${v.who?.[v.who.length - 1]}. At 06:21, 10.20.4.91 ran the same kind of sweep…`,
  iocPlaceholder: (v) => `${v.account}, 10.20.4.91, ${v.who?.[v.who.length - 1]}, DC01`,
  containHelp: "Block both sources and reset the real account's password, then close as a true positive.",
  gradeFacts: "Both sources, the real account and the host match the activity Range generated.",
  coach: {
    1: {
      nudge: "Riley's question is whether someone is mapping the firm's accounts or guessing passwords. Keep it in mind at every step.",
      prompts: ["What should I look for first?", "Why would anyone try names that don't exist?"],
      replies: [
        "A good place to start. Before you open any logs, think about what each one would look like. Someone guessing passwords tries real names over and over. Someone mapping accounts tries many names to see which exist. What would you expect the failures to say in each case?",
        "Because the answer tells them something. If a name fails as 'no such user', they cross it off. If it fails as 'wrong password', they have found a real account to come back to. Which field in the failure would carry that difference?",
      ],
    },
    2: {
      nudge: "You won't see the names or the source here, just as you wouldn't see the attacker's screen. Your Security log is the only witness.",
      prompts: ["My events aren't appearing", "Why are the details hidden?"],
      replies: [
        "Let's work through it. Failed sign-ins are written to the Security log on DC01 as event 4625, then the agent sends them to your workspace. Which of those two places can you check first?",
        "In a real SOC you never watch the attacker type. You see only what the domain controller recorded. Range hides the names and the source so the hunt is yours to solve. Which field would you read first?",
      ],
    },
    3: {
      nudge: "Start broad, then narrow. Retrieve every failed sign-in from the night, then split them by why they failed.",
      prompts: ["Which event ID is a failed sign-in?", "How do I count names, not rows?", "I'm stuck on a flag"],
      replies: [
        "A failed sign-in is event 4625 in the Security log. Run a query for the last few hours, look at the columns that come back, and tell me which one holds the name that was tried and which one says why it failed.",
        "Grouping rows gives you a count of attempts. What happens if you count the distinct values of the target name instead? Try it on just the failures for names that do not exist.",
        "Tell me what you've run so far and what came back. What did you expect to see that wasn't there?",
      ],
    },
    4: {
      nudge: "Your rule should catch the pattern, not this one address. Think about what an honest mistake looks like next to a sweep.",
      prompts: ["What should my threshold be?", "How do I avoid false alerts?"],
      replies: [
        "Look back at the sweep you found. How many different made-up names, in how many minutes? Now think of someone at the help desk mistyping a name once. Where would you set the threshold so the first triggers the rule and the second does not?",
        "Range will replay an honest typo too. What is different about it: the number of names, how fast they came, or where they came from? Which of those can your query count?",
      ],
    },
    5: {
      nudge: "Classify on the evidence. Your comment should give Tier 2 everything they need to act.",
      prompts: ["True positive or benign?", "Are the two sources connected?", "What goes in my comment?"],
      replies: [
        "What caused this incident? If the sweep really happened and matches what your rule looks for, which classification fits? What evidence backs that up?",
        "Compare the two sweeps. Same kind of names? The same failure codes? A real account at the end? What would two unrelated typos look like, and does this match it?",
        "Imagine Tier 2 reading it with no context. Which sources, which names, which real account, and when? What did you already rule out?",
      ],
    },
    6: {
      nudge: "Write for the analyst who picks this up next: both sources, the real account, the timeline, how confident you are and what you decided.",
      prompts: ["Is my summary clear enough?", "Which decision fits?"],
      replies: [
        "Read your summary as if you'd just come on shift. In two lines, can you tell what was tried, from where, against which real account, and when? What would you still need to ask?",
        "Go back to Riley's question: mapping accounts, or guessing passwords? You found a real account at the end of each sweep. Which decision follows from that, and what did you check to rule out an honest mistake?",
      ],
    },
  },
  close: {
    contain: "Thank you. I've blocked both sources, reset the real account's password and filed your ticket for the stand-up.",
    escalate: "Thank you. I've taken the escalation, blocked both sources and passed your note to incident response.",
    close: "Thank you for the ticket. With two sources guessing names and a real account at the end of each, I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next sweep pages us within ten minutes.",
};

/** The case each week opens, keyed by the week entry slug. */
export const WEEK_CASES: Record<string, SocCaseDef> = {
  "week-0": CASE_WEEK0,
  "week-1": CASE_WEEK1,
  "week-2": CASE_WEEK2,
  "week-3": CASE_WEEK3,
  "week-4": CASE_WEEK4,
  "week-5": CASE_WEEK5,
  "week-6": CASE_WEEK6,
  "week-7": CASE_WEEK7,
};
