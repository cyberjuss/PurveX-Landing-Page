import type { ReactNode } from "react";
import { FLAG_IDS, flagList, isFlagMap, type CaseRunRecord } from "@/lib/soc-case-record";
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
  host: string;
  workspace: string;
  person: { name: string; role: string; initial: string };
  brief: ReactNode[];
  /** Optional: the lead's asks, shown as bullets under the brief. */
  briefTasks?: ReactNode[];
  /** Optional: a three-beat opening scene (what happened, how it was caught) shown above the brief. */
  scene?: { signal: string; by: string };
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
  /** Per step: an optional line above the panel, and the Ask Coach prompts.
   *  A step with no nudge draws no bar. Coach is still a click away in the
   *  top bar, and a bar that only says to ask Coach is not worth the room. */
  coach: Record<CaseStepId, { nudge?: string; prompts: string[]; replies: string[] }>;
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
  host: "DC01",
  workspace: "ws-soc-4821",
  person: { name: "Noor", role: "Tier 2 lead", initial: "N" },
  brief: [
    <>A finance account ran a burst of domain lookups from DC01 late this morning, the kind that maps accounts, groups and trusts in under two minutes. Defender flagged it, but only as a summary.</>,
    <>Finance has no reason to enumerate the domain. This is either someone poking around or someone drawing a map before they move, and I need to know which before they come back with a plan.</>,
    <>Replay the session in your lab first. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Find out who did it and what they ran</>,
    <>Build a rule so we catch the next one ourselves</>,
    <>Send me your report before you hand off</>,
  ],
  scene: { signal: "Finance account ran domain discovery", by: "Defender flagged the burst" },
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
      answers: { f1: ["tokafor", "purvextokafor"], f2: ["6", "six"], f3: ["whoamiall", "whoami"], f4: ["domain"], f5: ["dc01", "DC01"], f6: ["1"], f7: ["discovery", "ta0007"], f8: ["Domain Admins", "domainadmins"], f9: ["2", "two"], f10: ["nltest", "nltestdomaintrusts"] },
      answerHint: "t.okafor · 6 · whoami /all · /domain · DC01 · 1 · Discovery · Domain Admins · 2 · nltest",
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
      answers: { f1: ["mreyes", "purvexmreyes"], f2: ["5", "five"], f3: ["whoamigroups", "whoami"], f4: ["domain"], f5: ["dc01", "DC01"], f6: ["1"], f7: ["discovery", "ta0007"], f8: ["Enterprise Admins", "enterpriseadmins"], f9: ["2", "two"], f10: ["nltest", "nltestdclist"] },
      answerHint: "m.reyes · 5 · whoami /groups · /domain · DC01 · 1 · Discovery · Enterprise Admins · 2 · nltest",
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
      answers: { f1: ["alindqvist", "purvexalindqvist"], f2: ["7", "seven"], f3: ["hostname"], f4: ["domain"], f5: ["dc01", "DC01"], f6: ["1"], f7: ["discovery", "ta0007"], f8: ["Domain Admins", "domainadmins"], f9: ["2", "two"], f10: ["nltest", "nltestdomaintrusts"] },
      answerHint: "a.lindqvist · 7 · hostname · /domain · DC01 · 1 · Discovery · Domain Admins · 2 · nltest",
    },
  ],
  flags: [
    { id: "f1", name: "Actor", q: "Which account ran the discovery commands?", hint: "Filter Sysmon process events (Event ID 1) to the last hour and look at the user on each one.", coach: "Start with every process event from the last hour. Which column tells you who started each process? If one name keeps showing up next to commands like whoami and net group, ask yourself whether that account has any reason to run them.", log: (v) => <>Actor identified: <b>{v.account}</b></> },
    { id: "f2", name: "Activity volume", q: "How many distinct discovery commands did that account run during the burst?", hint: "Use summarize with dcount() on the command line, grouped by account, within a short time bin.", coach: "The account is found. Now, does the question ask for all of its events, or only the different commands? Which KQL function counts unique values? Try it on that account in a short time window and check the number against what you see in the rows.", log: (v) => <>{v.commands.length} distinct commands in one burst</> },
    { id: "f3", name: "First command", q: "Which command ran first?", hint: "Sort that account's events by TimeGenerated ascending and take the first one.", coach: "First means earliest. Which column holds the time of each event, and which direction do you need to sort it so the oldest one comes to the top?", log: (v) => <>First command: <b>{v.commands[0]}</b></> },
    { id: "f4", name: "Command scope", q: "In the net group command line, which switch directs the query to a domain controller?", hint: "Read the full CommandLine field of the net group event. The switch appears at the end.", coach: "Open the net group event and read the whole command line, not just the command name. Which part tells Windows to ask a domain controller instead of the local machine?", log: () => <>Queries sent to the domain controller</> },
    { id: "f5", name: "Host", q: "Which host did the account run the commands on?", hint: "Read the Computer field on the process events.", coach: "Every process event names the machine it ran on. Which host do all these discovery commands share? It is the one you would least want a finance account poking at.", log: () => <>All run on <b>DC01</b>, a domain controller</> },
    { id: "f6", name: "Audit event", q: "Which Sysmon event ID records each process starting?", hint: "It is the process-creation event you filtered on to open the hunt.", coach: "Sysmon logs every new process under one event ID, and you have been filtering on it since the first query. What is its number?", log: () => <>Processes recorded as Sysmon event 1</> },
    { id: "f7", name: "Tactic", q: "Which MITRE ATT&CK tactic do these commands map to?", hint: "Asking the machine and the domain to describe themselves is one named tactic.", coach: "Step back from the single commands and name the goal. Learning the environment before making a move is one tactic in the framework. Which one?", log: () => <>Mapped to the Discovery tactic</> },
    { id: "f8", name: "Privileged target", q: "Which privileged domain group did the account read the membership of?", hint: "Read the net group command line. The group name is in quotes.", coach: "One command asks the domain for a group's members. Which of the groups it queried would hand an attacker control of the domain?", log: (v) => <>Read the membership of <b>{v.answers.f8[0]}</b></> },
    { id: "f9", name: "Speed", q: "The whole sweep ran in under how many minutes?", hint: "Compare the time on the first and last process events.", coach: "Read the clock on the first and last commands. A person exploring takes their time. This ran start to finish in how long?", log: () => <>All of it in under <b>2</b> minutes</> },
    { id: "f10", name: "Trust query", q: "Which built-in command did the account use to query the domain's trusts and controllers?", hint: "One command in the burst is neither net nor whoami. It asks about domain trust relationships.", coach: "Most of the commands start with net or whoami. One does not. Which program did they use to ask about the domain's trusts and its controllers?", log: () => <>Used <b>nltest</b> to map the trusts</> },
  ],
  queries: [
    { t: "14:02", q: 'Event | where Source == "Microsoft-Windows-Sysmon" and EventID == 1 | where TimeGenerated > ago(1h)' },
    { t: "14:04", q: 'Event | where Source == "Microsoft-Windows-Sysmon" and EventID == 1 | extend User = extract(@\'User">([^<]+)\', 1, EventData) | summarize count() by User' },
    { t: "14:07", q: 'Event | where Source == "Microsoft-Windows-Sysmon" and EventID == 1 and EventData has "{last}" | sort by TimeGenerated asc' },
  ],
  rule: {
    name: "Discovery burst by one account",
    kql: `Event
| where Source == "Microsoft-Windows-Sysmon" and EventID == 1
| extend Cmd = extract(@'CommandLine">([^<]+)', 1, EventData)
| extend User = extract(@'User">([^<]+)', 1, EventData)
| where Cmd has_any ("whoami", "systeminfo", "hostname", "ipconfig", "net user", "net group", "net localgroup", "net view", "net share", "nltest", "dsquery", "arp")
| summarize Commands = dcount(Cmd) by User, Computer, bin(TimeGenerated, 5m)
| where Commands >= 4`,
  },
  replayAccount: "r.alvarez",
  replayMsg: "Running a new discovery variant on DC01 as r.alvarez…",
  lookalike: "IT admin j.chen running net user under approved change CHG-2210",
  lookalikeSub: "Approved admin change",
  triageIncident: "INC-1207",
  severity: "Medium",
  msgs: {
    replay: <p>Range has the session from the alert. Replay it on DC01 so every event lands in Sentinel. The account and the commands are off this screen, because finding them is the work, not the setup.</p>,
    hunt: <><p>Everything is in Sentinel. Ten answers in all, from who ran it through to the command they used to map the domain&apos;s trusts. Start broad and then narrow:</p><ul className="sm-msg__asks"><li>pull every process event from the last hour</li><li>filter by account</li></ul></>,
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
        "Before you look at any logs: what would a curious finance clerk run on a domain controller, and what would someone mapping the network run? Write down two or three differences. Step 3 tests them against your own telemetry.",
        "Discovery is an attacker asking the network to describe itself: who the users are, which groups have power, which domains trust each other. When you find the commands in step 3, ask which of those questions each one answers.",
      ],
    },
    2: {
      nudge: "The account and the commands stay hidden here, just as an attacker's screen would. Your logs are the only witness, and you'll question them in step 3.",
      prompts: ["My events aren't appearing", "Why are the details hidden?"],
      replies: [
        "Did every command finish without an error in PowerShell? Then trace the path the event takes: Sysmon on DC01, the monitoring agent, then your workspace. Which can you check from the Defender portal?",
        "Nobody watches the attacker type. The logs show only what Sysmon recorded and Sentinel kept, and the account and commands are sealed. Which field do you check first to find who ran them?",
      ],
    },
    3: {
      prompts: ["Which table should I query?", "How do I count distinct commands?", "I'm stuck on a flag"],
      replies: [
        "Sysmon process creation is Event ID 1. Which table does your workspace send Windows events to? Run a query for the last hour, look at the columns you get back, and tell me which one holds the user.",
        "Grouping rows by account is familiar by now. What happens if you count unique command lines instead of all rows? Try it inside a short time bin and see whether one account stands out.",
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
        "Go back to Noor's question: exploring, or mapping the domain? Two accounts are now running the same pattern. Which decision follows from that, and what did you check to rule out an approved change?",
      ],
    },
  },
  close: {
    contain: "Thank you. I've disabled both accounts and passed your report to incident response. They'll work from your timeline.",
    escalate: "Thank you. I've taken the escalation, disabled both accounts and passed your note to incident response.",
    close: "Thank you for the report. With two accounts showing the same pattern, I've reopened it as a true positive and disabled both. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on in production, so next time we'll know within five minutes.",
};

// ---- Week 1 · Reconnaissance: The Map Before the Move --------------------------
// A realistic internal-recon case: a single account reads thousands of directory
// objects from one workstation in minutes -- users, groups, computers, trusts
// and the membership of the most privileged groups. This is what a BloodHound /
// SharpHound collection leaves in the logs (4662 directory-service access, SAMR
// session enumeration), the shape a real SOC sees before an attacker moves.

export const CASE_WEEK1: SocCaseDef = {
  incident: "INC-1073",
  title: "The Map Before the Move",
  kicker: "Phase 2 · SOC Center · Week 1 · Reconnaissance",
  eyebrow: "Week 1 · Reconnaissance · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: { name: "Riley Grant", role: "Tier 2 lead", initial: "R" },
  brief: [
    <>Defender flagged a single account reading an unusual amount of the directory from one workstation this morning. Before the directory team&apos;s stand-up I need to know what it is. Someone with a legitimate reason, or someone mapping the domain to plan their next move.</>,
    <>The enumeration runs in your own lab first, so that there is real telemetry to work from.</>,
  ],
  briefTasks: [
    <>Find who ran it, from where, and how much of the directory they read</>,
    <>Pin down which privileged groups they went after</>,
    <>Build a rule so we catch the next sweep ourselves</>,
    <>Send me a ticket I can file without a single follow-up question</>,
  ],
  scene: { signal: "Thousands of directory objects read", by: "Defender flagged the volume" },
  chain: { stages: KILL_CHAIN, at: 0 },
  tactic: { name: "Discovery", id: "TA0007" },
  eventLabel: "Security 4662",
  linePrompt: "read  ",
  columnLabel: "Directory operation",
  whoLabel: "Account",
  sealTitle: "account and host sealed",
  investigation: "Identify the account, the workstation, the volume and the groups it targeted, from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to find who enumerated the directory, from where, and what they were after.",
  variants: [
    {
      code: "R-1073-A",
      account: "p.okafor",
      summary: "Reads the whole directory from a finance workstation: every user, group and computer, the trusts, then the membership of Domain Admins.",
      techniques: [
        { id: "T1087.002", name: "Account discovery: domain" },
        { id: "T1069.002", name: "Group discovery: domain" },
        { id: "T1018", name: "Remote system discovery" },
        { id: "T1482", name: "Domain trust discovery" },
      ],
      commands: [
        "LDAP (objectClass=user) — all attributes",
        "LDAP (objectClass=group)",
        "LDAP (objectClass=computer)",
        "SAMR NetSessionEnum → DC01",
        "LDAP (objectClass=trustedDomain)",
        "LDAP tokenGroups → Domain Admins",
      ],
      answers: { f1: ["p.okafor", "pokafor", "purvexpokafor"], f2: ["1842"], f3: ["WS-FIN-07", "wsfin07"], f4: ["Domain Admins", "domainadmins"], f5: ["user"], f6: ["DC01", "dc01"], f7: ["4662"], f8: ["4624"], f9: ["08:47", "0847"], f10: ["Discovery", "TA0007"] },
      answerHint: "p.okafor · 1842 · WS-FIN-07 · Domain Admins · user · DC01 · 4662 · 4624 · 08:47 · Discovery",
    },
    {
      code: "R-1073-B",
      account: "d.meyer",
      summary: "Enumerates from a wealth-management workstation and goes one group higher: the membership of Enterprise Admins.",
      techniques: [
        { id: "T1087.002", name: "Account discovery: domain" },
        { id: "T1069.002", name: "Group discovery: domain" },
        { id: "T1018", name: "Remote system discovery" },
        { id: "T1482", name: "Domain trust discovery" },
      ],
      commands: [
        "LDAP (objectCategory=person)",
        "LDAP (objectClass=group)",
        "LDAP (samAccountType=805306369)",
        "SAMR NetSessionEnum → DC01",
        "LDAP (objectClass=trustedDomain)",
        "LDAP tokenGroups → Enterprise Admins",
      ],
      answers: { f1: ["d.meyer", "dmeyer", "purvexdmeyer"], f2: ["2104"], f3: ["WS-WM-03", "wswm03"], f4: ["Enterprise Admins", "enterpriseadmins"], f5: ["person"], f6: ["DC01", "dc01"], f7: ["4662"], f8: ["4624"], f9: ["08:47", "0847"], f10: ["Discovery", "TA0007"] },
      answerHint: "d.meyer · 2104 · WS-WM-03 · Enterprise Admins · person · DC01 · 4662 · 4624 · 08:47 · Discovery",
    },
    {
      code: "R-1073-C",
      account: "l.novak",
      summary: "Sweeps the directory from an operations workstation, including every account with a service name, then Domain Admins.",
      techniques: [
        { id: "T1087.002", name: "Account discovery: domain" },
        { id: "T1069.002", name: "Group discovery: domain" },
        { id: "T1018", name: "Remote system discovery" },
        { id: "T1135", name: "Network share discovery" },
      ],
      commands: [
        "LDAP (objectClass=user)",
        "LDAP (objectClass=group)",
        "LDAP (objectClass=computer)",
        "LDAP (servicePrincipalName=*)",
        "SAMR NetSessionEnum → DC01",
        "LDAP tokenGroups → Domain Admins",
      ],
      answers: { f1: ["l.novak", "lnovak", "purvexlnovak"], f2: ["1566"], f3: ["WS-OPS-11", "wsops11"], f4: ["Domain Admins", "domainadmins"], f5: ["user"], f6: ["DC01", "dc01"], f7: ["4662"], f8: ["4624"], f9: ["08:47", "0847"], f10: ["Discovery", "TA0007"] },
      answerHint: "l.novak · 1566 · WS-OPS-11 · Domain Admins · user · DC01 · 4662 · 4624 · 08:47 · Discovery",
    },
  ],
  flags: [
    { id: "f1", name: "Actor", q: "Which account did the enumeration?", hint: "Filter directory-service access (Event ID 4662) to the last hour and look at the account on each read.", coach: "Start with every directory read in the last hour. Which column names the account behind each one? If one account is reading thousands of objects it has no day-to-day reason to touch, that is your actor.", log: (v) => <>Actor identified: <b>{v.account}</b></> },
    { id: "f2", name: "Volume", q: "How many distinct directory objects did that account read during the burst?", hint: "Use summarize with dcount() on the object name, grouped by account, within a short time bin.", coach: "A normal user reads a handful of objects. Count the distinct objects this account read, not the rows, inside a short window. The number itself is the tell.", log: (v) => <>{v.answers.f2[0]} directory objects read in one burst</> },
    { id: "f3", name: "Source", q: "Which workstation did the enumeration come from?", hint: "Correlate the 4662 reads with the account's sign-in (4624) for the same logon and read the workstation name.", coach: "The 4662 tells you who. The sign-in behind it tells you where. Find the account's 4624 for that session and read the workstation. Is it a machine that account should be running tools from?", log: (v) => <>Enumeration came from <b>{v.answers.f3[0]}</b></> },
    { id: "f4", name: "Target", q: "Which privileged group's full membership did it enumerate?", hint: "Read the object name on the group-membership reads. The high-value group stands out.", coach: "Mapping tools read every group, but one matters more than the rest. Which of the groups it read would hand an attacker the keys to the domain?", log: (v) => <>Went after the membership of <b>{v.answers.f4[0]}</b></> },
    { id: "f5", name: "First read", q: "Which type of object did the account read first?", hint: "Sort that account's 4662 reads by TimeGenerated ascending and read the object class on the earliest one.", coach: "Earliest means first. Sort the account's reads oldest to newest and look at what the top one went after. A mapping tool usually opens with the broadest sweep it can run.", log: (v) => <>Opened by reading every <b>{v.answers.f5[0]}</b></> },
    { id: "f6", name: "Session target", q: "Which host did the account query for its logged-on sessions?", hint: "Find the SAMR session-enumeration read and note the host it was aimed at.", coach: "One read is not an LDAP query at all. It asks a host who is signed in right now, so an attacker learns where the admins are. Which machine did it ask?", log: (v) => <>Asked <b>{v.answers.f6[0]}</b> who was logged on</> },
    { id: "f7", name: "Audit event", q: "Which Windows Security event ID records each directory-object read?", hint: "It is the directory-service access event you filtered on at the start of the hunt.", coach: "Every read of a directory object is audited on the domain controller under one event ID, and you have been filtering on it since the first query. What is its number?", log: () => <>Directory reads audited as event 4662</> },
    { id: "f8", name: "Sign-in event", q: "Which event ID ties the reads back to a sign-in so you can find the workstation?", hint: "It is the successful-logon event you joined to the reads to recover the source host.", coach: "The reads name the account but not the machine. To get the workstation you lean on the successful-logon event. Which event ID records a successful sign-in?", log: () => <>Reads tied to sign-in event 4624</> },
    { id: "f9", name: "Burst start", q: "At what time did the enumeration begin? Give it as hh:mm.", hint: "Sort the account's reads ascending and read the clock time on the first one.", coach: "The reads are already sorted to find the first object, so read the clock on that same earliest row. That is when the sweep began.", log: (v) => <>Burst began at <b>{v.answers.f9[0]}</b></> },
    { id: "f10", name: "Tactic", q: "Which MITRE ATT&CK tactic does this activity map to?", hint: "Reading users, groups, computers and trusts to learn the environment is one named tactic.", coach: "Step back from the single reads and name the goal. Learning the shape of the environment before making a move is one tactic in the framework. Which one?", log: () => <>Mapped to the Discovery tactic</> },
  ],
  queries: [
    { t: "09:02", q: "SecurityEvent | where EventID == 4662 | where TimeGenerated > ago(1h)" },
    { t: "09:05", q: "SecurityEvent | where EventID == 4662 | summarize Objects = dcount(ObjectName) by SubjectUserName" },
    { t: "09:08", q: 'SecurityEvent | where EventID == 4624 and TargetUserName has "{last}" | project TimeGenerated, WorkstationName' },
  ],
  rule: {
    name: "Mass directory enumeration by a user",
    kql: `SecurityEvent
| where EventID == 4662 and ObjectServer == "DS"
| where SubjectUserName !endswith "$"
| summarize Objects = dcount(ObjectName) by SubjectUserName, Computer, bin(TimeGenerated, 10m)
| where Objects >= 500`,
  },
  replayAccount: "s.bauer",
  replayMsg: "Running a new directory enumeration from WS-ENG-02 as s.bauer…",
  lookalike: "the Azure AD Connect sync account reading the directory on its normal schedule",
  lookalikeSub: "A directory sync service",
  triageIncident: "INC-1098",
  severity: "Medium",
  msgs: {
    replay: <><p>All Defender gave us is a volume spike. It tells us that a lot of the directory was read, but not who read it, not from which machine, and not which objects they touched. That detail lives only in the raw events, so we need those events somewhere you can query them.</p><p>Run the session on DC01 and every read will land in your own logs. From there, take it into Defender and work out who ran it and from where.</p><p>I have kept the account and the host off this screen on purpose. Those are your findings, not your setup.</p></>,
    hunt: <><p>Everything is in Sentinel. Work the reads end to end and bring me ten answers, from who ran it and from where through to the privileged group they finished on. Start broad and then narrow:</p><ul className="sm-msg__asks"><li>pull every directory read from the last hour</li><li>group them by account until one stands out</li></ul><p>It all comes from your own telemetry.</p></>,
    detect: (v) => <p>So it was <strong>{v.account}</strong> from {v.answers.f3[0]}: {v.answers.f2[0]} directory objects read in minutes, down to the membership of {v.answers.f4[0]}. We only caught it because Defender flagged the volume. Build me a rule that catches mass enumeration on its own, without paging us every time the directory sync account does its rounds.</p>,
    triage: <><p>Your rule has its first catch: <strong>s.bauer</strong>, running the same enumeration from WS-ENG-02. Treat it as real from here on. Two accounts mapping the domain in one morning is someone working a foothold, not curiosity.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. This goes to the AD team, so the ticket has to stand on its own. Give me both accounts, the workstations, what they read, your decision and what you checked to rule out a legitimate directory sync.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new enumeration from a different account, and against the directory sync service reading objects on its normal schedule.",
  triageChecks: [
    ["Assigned to you", "Owner"],
    ["Closed, or escalated with a note", "Status"],
    ["Classified as true positive", "Range ran the enumeration"],
    ["Comment links the enumeration to the first account", "Comments"],
  ],
  timelineSeed: (v) => ({ t: "08:47:12", e: `${v.account} began enumerating the directory from ${v.answers.f3[0]}` }),
  burstAt: "08:47",
  clock: ["09:00", "09:01", "09:03", "09:12", "09:22", "09:27", "09:34"],
  checks: (text, v) => [
    { label: "Both accounts identified", ok: text.includes(v.account.split(".")[1]) && text.includes("bauer") },
    { label: "Source workstation named", ok: text.includes(v.answers.f3[0].toLowerCase()) },
    { label: "Incident INC-1098 referenced", ok: text.includes("inc-1098") },
  ],
  summaryPlaceholder: (v) => `At 08:47, ${v.account} enumerated the directory from ${v.answers.f3[0]}, reading ${v.answers.f2[0]} objects including the full membership of ${v.answers.f4[0]}. At 09:21, s.bauer ran the same sweep…`,
  iocPlaceholder: (v) => `${v.account}, s.bauer, ${v.answers.f3[0]}, ${v.answers.f4[0]}`,
  containHelp: "Disable both accounts, isolate the two workstations and close as a true positive.",
  gradeFacts: "Both accounts, the source workstation and the target group match the activity Range generated.",
  coach: {
    1: {
      nudge: "Riley's question is whether this is someone with a reason or someone mapping the domain. Keep it in mind at every step.",
      prompts: ["What should I look for first?", "Why would anyone read the whole directory?"],
      replies: [
        "Before you open any logs, establish what normal looks like: how much of the directory does an ordinary user read in a day? That volume is what flagged this.",
        "The directory is a map. Who the admins are, which computers exist, which domains are trusted, who is logged in where. An attacker with one foothold reads all of it to plan the next step without touching anything loud. Which of those would you expect to see in the logs?",
      ],
    },
    2: {
      nudge: "The tool stays hidden here, just as the attacker's screen would. The directory's own access log is the only witness, and you'll question it in step 3.",
      prompts: ["My events aren't appearing", "Why are the details hidden?"],
      replies: [
        "Every read of a directory object is audited on the domain controller as event 4662, then the agent sends it to your workspace. Which of those two places can you check first?",
        "Nobody watches the tool run. The log shows only what the domain controller recorded, and the account and host are sealed. Which field do you read first?",
      ],
    },
    3: {
      prompts: ["Which event ID is a directory read?", "How do I count objects, not rows?", "I'm stuck on a flag"],
      replies: [
        "Directory-service access is event 4662 in the Security log. Query the last hour, look at the columns, and tell me which one holds the account and which one holds the object that was read.",
        "Counting rows gives you the number of reads. Counting the distinct object names gives you how much of the directory they saw. Which KQL function counts distinct values? Try it grouped by account.",
        "Tell me what you've run so far and what came back. What did you expect to see that wasn't there?",
      ],
    },
    4: {
      nudge: "Your rule should catch the pattern, not this one account. What reads the directory legitimately?",
      prompts: ["What should my threshold be?", "How do I avoid false alerts?"],
      replies: [
        "Look back at the burst you found: how many objects, in how many minutes? Now take a normal user's day. Where would you set the threshold so the sweep trips the rule and ordinary work does not?",
        "Range will replay a directory sync account reading objects on its schedule. What is different about it: the account, the volume, or the timing? And whose names end with a dollar sign that you might want to exclude?",
      ],
    },
    5: {
      nudge: "Classify on the evidence. Your comment should give Tier 2 everything they need to act.",
      prompts: ["True positive or benign?", "Are the two accounts connected?", "What goes in my comment?"],
      replies: [
        "What caused this incident? If the enumeration really happened and matches what your rule looks for, which classification fits? What evidence backs that up?",
        "Compare the two sweeps. Same objects read? The same privileged groups at the end? A similar window? What would two unrelated users exploring on their own look like, and does this match it?",
        "Imagine Tier 2 reading it with no context. Which accounts, which workstations, what they read, and when? What did you already rule out?",
      ],
    },
    6: {
      nudge: "Write for the analyst who picks this up next: both accounts, the workstations, what they read, how confident you are and what you decided.",
      prompts: ["Is my summary clear enough?", "Which decision fits?"],
      replies: [
        "Read your summary as if you'd just come on shift. In two lines, can you tell who read what, from which workstation, and when? What would you still need to ask?",
        "Go back to Riley's question: a reason, or mapping the domain? Two accounts ran the same sweep down to the admin groups. Which decision follows from that, and what did you check to rule out a directory sync?",
      ],
    },
  },
  close: {
    contain: "Thank you. I have disabled both accounts, isolated the two workstations and filed your ticket for the stand-up.",
    escalate: "Thank you. I have taken the escalation, disabled both accounts and passed your note to incident response.",
    close: "Thank you for the ticket. With two accounts mapping the domain down to the admin groups, I have reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next enumeration pages us within ten minutes.",
};

/** The case each week opens, keyed by the week entry slug. */
const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
// No accepted answers at all beats one accepted answer of "undefined", which
// is what String() returns for a field the record does not carry. Must stay in
// step with numAnswers in academy-case-runs.ts.
const numAnswers = (n: number) => (Number.isFinite(n) ? [String(n), COUNT_WORDS[n]].filter(Boolean) : []);

/** Build a week's live case variant from the real run record the plant wrote,
 *  reusing a static variant for the prose-only fields (summary, techniques).
 *  The ten flag answers come straight from the record, so the hunt is graded
 *  against what Range actually planted. Must stay in step with the server-side
 *  acceptedFlagAnswers in academy-case-runs.ts. */
export function buildLiveVariant(record: CaseRunRecord, template: CaseVariant): CaseVariant {
  // Every week after the first carries its own answers, because no two weeks
  // ask about the same ten things. The template still supplies the prose: the
  // summary and the technique list describe the case, not the run.
  if (isFlagMap(record.flags)) {
    const flags = record.flags;
    const answers: Record<string, string[]> = {};
    for (const id of FLAG_IDS) {
      const given = flagList(flags[id]);
      answers[id] = given.some((a) => a.toLowerCase() === record.host.toLowerCase())
        ? [...given, "dc01"]
        : given;
    }
    return {
      code: record.variant || template.code,
      account: record.actor,
      summary: template.summary,
      techniques: template.techniques,
      commands: record.commands,
      answers,
      // The plant's own hint line where it wrote one, otherwise the first
      // accepted answer per flag, which is the value it observed.
      answerHint: (record.hint?.length ? record.hint : FLAG_IDS.map((id) => answers[id][0])).join(" \u00b7 "),
    };
  }
  // The real pod host (its Computer field in the student's own telemetry), and
  // "DC01" too, the name the brief uses for it until the two are unified. On a
  // single-DC pod the reads happen on the DC itself, so the source workstation
  // (f3) and the session-target host (f6) are that same host.
  const host = [record.host, "dc01"];
  return {
    code: record.variant || template.code,
    account: record.actor,
    summary: template.summary,
    techniques: template.techniques,
    commands: record.commands,
    answers: {
      f1: [record.actor, `purvex${record.actor}`],
      f2: numAnswers(record.objectCount ?? NaN),
      f3: host,
      f4: record.targetGroup ? [record.targetGroup] : [],
      f5: record.firstObjectClass ? [record.firstObjectClass] : [],
      f6: host,
      f7: numAnswers(record.auditEventId ?? NaN),
      f8: numAnswers(record.signInEventId ?? NaN),
      f9: [record.burstStart],
      f10: [record.tactic, record.tacticId],
    },
    answerHint: [
      record.actor,
      record.objectCount,
      record.host,
      record.targetGroup,
      record.firstObjectClass,
      record.host,
      record.auditEventId,
      record.signInEventId,
      record.burstStart,
      record.tactic,
    ].join(" · "),
  };
}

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
