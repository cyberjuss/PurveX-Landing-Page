import type { CaseFlag, CaseStepId, CaseVariant, SocCaseDef } from "./soc-cases";

// Phase 2's week cases, one per week, each the console version of the week's
// briefing: the same story, people and incident numbers, with the hunt done in
// Sentinel on sample data. Week 1 lives in soc-cases.tsx.

const KILL_CHAIN = ["Reconnaissance", "Weaponization", "Delivery", "Exploitation", "Installation", "Command and Control", "Actions on Objectives"];
const RILEY = { name: "Riley Grant", role: "Tier 2 lead", initial: "R" };
const MARCUS = { name: "Marcus Lee", role: "Threat Intel", initial: "M" };

type Coach = Record<CaseStepId, { nudge: string; prompts: string[]; replies: string[] }>;

/** Coach for one case: the lead's question runs through every step; steps 3 and 4 are the case's own. */
function coachFor(o: {
  lead: string;
  question: string;
  first: string;
  why: string;
  whyReply: string;
  where: string;
  huntNudge: string;
  table: string;
  tableReply: string;
  countReply: string;
  ruleReply: string;
  quietReply: string;
  actors: string;
}): Coach {
  return {
    1: {
      nudge: `${o.lead}'s question is ${o.question}. Keep it in mind at every step.`,
      prompts: ["What should I look for first?", o.why],
      replies: [o.first, o.whyReply],
    },
    2: {
      nudge: "You won't see the details here, just as you wouldn't see the attacker's screen. Your logs are the only witness, and you'll question them in step 3.",
      prompts: ["My events aren't appearing", "Why are the details hidden?"],
      replies: [
        `Let's work through it. Think about the path each event takes: ${o.where}, the monitoring agent, then your workspace. Which of those can you check first?`,
        "In a real SOC you only see what the logs recorded. Range keeps the details sealed so the hunt is yours to solve. Which field would you read first?",
      ],
    },
    3: {
      nudge: o.huntNudge,
      prompts: [o.table, "How do I count the right thing?", "I'm stuck on a flag"],
      replies: [o.tableReply, o.countReply, "Tell me what you've run so far and what came back. What did you expect to see that wasn't there?"],
    },
    4: {
      nudge: "Your rule should catch the pattern, not this one case. Think about the honest activity that looks most like it.",
      prompts: ["What should my threshold be?", "How do I avoid false alerts?"],
      replies: [o.ruleReply, o.quietReply],
    },
    5: {
      nudge: "Classify on the evidence. Your comment should give Tier 2 everything they need to act.",
      prompts: ["True positive or benign?", "Are the two connected?", "What goes in my comment?"],
      replies: [
        "What caused this incident? If the activity really happened and matches what your rule looks for, which classification fits? What evidence backs that up?",
        `Compare the two: ${o.actors}. The same pattern, the same host, a similar time? What would two unrelated events look like, and does this match it?`,
        "Imagine Tier 2 reading it with no context. Who, what, where and when? What did you already rule out?",
      ],
    },
    6: {
      nudge: "Write for the analyst who picks this up next: what happened, the timeline, how confident you are and what you decided.",
      prompts: ["Is my summary clear enough?", "Which decision fits?"],
      replies: [
        "Read your summary as if you'd just come on shift. In two lines, can you tell who did what, where, and when? What would you still need to ask?",
        `Go back to ${o.lead}'s question: ${o.question}. Which decision follows from what you found, and what did you check to rule out an honest explanation?`,
      ],
    },
  };
}

const flag = (id: string, name: string, q: string, hint: string, coach: string, log: CaseFlag["log"]): CaseFlag => ({ id, name, q, hint, coach, log });
const one = (v: CaseVariant) => [v];
const triage = (link: string): [string, string][] => [
  ["Assigned to you", "Owner"],
  ["Closed, or escalated with a note", "Status"],
  ["Classified as true positive", "Range ran the activity"],
  [link, "Comments"],
];

// ---- Week 0 · The SOC Analyst: The First Alert ----------------------------------

const W0: CaseVariant = {
  code: "R-1096-A",
  account: "nadia.farouk",
  summary: "Three files written to the Finance share just before midnight, one of them named like a vendor notice.",
  techniques: [{ id: "T1105", name: "Ingress tool transfer" }, { id: "T1036", name: "Masquerading" }],
  commands: ["Finance\\Q3_close_checklist.xlsx", "Finance\\Vendor_contacts_2026.csv", "Finance\\LedgerLine_Remittance_Update.txt"],
  answers: { f1: ["ledgerlineremittanceupdatetxt", "ledgerlineremittanceupdate"], f2: ["23:52", "2352"], f3: ["nadiafarouk", "purvexnadiafarouk"], f4: ["3", "three"] },
  answerHint: "LedgerLine_Remittance_Update.txt · 23:52 · nadia.farouk · 3",
};

export const CASE_WEEK0: SocCaseDef = {
  incident: "INC-1096",
  title: "The First Alert",
  kicker: "Phase 2 · SOC Center · Week 0 · The SOC Analyst",
  eyebrow: "Week 0 · The SOC Analyst · about 45 minutes",
  lead: "At 6:10 AM Defender flagged a file written overnight to the Finance share, and the SOC Assistant has already summarized it. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Defender flagged a file written to the Finance share overnight. The SOC Assistant has summarized it already, but I want it worked properly before Accounts Payable starts the day.</>,
    <>Replay the overnight activity in your lab, then tell me what the file is, when it was written and which account wrote it. Check the AI summary against the evidence, not the other way round. Build a rule so we see the next one ourselves, and send me a ticket I can file without asking you anything.</>,
  ],
  chain: null,
  tactic: { name: "Command and Control", id: "TA0011" },
  eventLabel: "Sysmon 11",
  linePrompt: "write  ",
  columnLabel: "File written",
  whoLabel: "Account",
  sealTitle: "account and files sealed",
  investigation: "Identify the file, when it was written and which account wrote it, from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to find what was written to the Finance share, when, and by whom.",
  variants: one(W0),
  flags: [
    flag("f1", "The file", "Which file did Defender flag on the Finance share?", "Filter Sysmon file creation (Event ID 11) to the Finance share and read each file name.", "Every file written to the share is an Event ID 11. Which one has a name that reads like a message from a vendor, rather than work the team does?", (v) => <>File identified: <b>{v.commands[v.commands.length - 1].split("\\").pop()}</b></>),
    flag("f2", "When", "At what time (hh:mm) was it written?", "Read TimeGenerated on that file's event.", "Which column holds the time of the event? Read it on the flagged file's row, to the minute.", () => <>Written at <b>23:52</b>, outside working hours</>),
    flag("f3", "Who", "Which account wrote it?", "Read the User field on the same event.", "The same event that names the file names who wrote it. Which column is that?", (v) => <>Written by <b>{v.account}</b></>),
    flag("f4", "Scope", "How many files did that account write to the share in the same minute?", "Count that account's Event ID 11 rows around 23:52.", "One file or several? Count that account's file writes in the same minute, not the whole night.", (v) => <>{v.commands.length} files written in one minute</>),
  ],
  queries: [
    { t: "06:12", q: "Event | where EventID == 11 | where TimeGenerated > ago(12h)" },
    { t: "06:14", q: 'Event | where EventID == 11 and RenderedDescription has "Shares\\\\Finance"' },
    { t: "06:16", q: 'Event | where EventID == 11 and UserName has "{last}" | sort by TimeGenerated asc' },
  ],
  rule: {
    name: "Files written to Finance out of hours",
    kql: `Event
| where Source == "Microsoft-Windows-Sysmon" and EventID == 11
| where RenderedDescription has @"Shares\\Finance"
| where hourofday(TimeGenerated) !between (7 .. 19)
| summarize Files = count() by UserName, Computer, bin(TimeGenerated, 10m)`,
  },
  replayAccount: "omar.haddad",
  replayMsg: "Writing a new file to the Finance share on DC01 as omar.haddad at 01:14…",
  lookalike: "an Accounts Payable clerk saving an invoice to the Finance share at 09:05",
  lookalikeSub: "Normal working hours",
  triageIncident: "INC-1097",
  severity: "Medium",
  msgs: {
    replay: <p>Range has the overnight activity from the alert. Replay it on DC01 and confirm every event lands in Sentinel. I&apos;ve kept the account and the files out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Four questions: which file, when, who wrote it, and how many files they wrote. Check each answer against the AI summary as you go.</p>,
    detect: (v) => <p>So it was <strong>{v.account}</strong>, writing {v.commands.length} files to Finance at 23:52. We only saw it because Defender happened to flag it. Build me a rule that catches out-of-hours writes on its own, without paging us when Accounts Payable saves an invoice at nine.</p>,
    triage: <><p>Your rule has its first catch: <strong>omar.haddad</strong>, writing to Finance at 01:14. Treat it as real from here on. Two accounts writing to Finance overnight is no longer one late worker.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. This goes to Accounts Payable before they open, so the ticket has to stand on its own. Give me the file, both accounts, the timeline, your decision, and which facts in the AI summary were wrong.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new out-of-hours write from a different account, and against a normal write during working hours.",
  triageChecks: triage("Comment links the write to the first account"),
  timelineSeed: (v) => ({ t: "23:52:12", e: `${v.account} wrote ${v.commands[0].split("\\").pop()} to the Finance share` }),
  burstAt: "23:52",
  clock: ["06:10", "06:11", "06:12", "06:20", "06:30", "06:35", "06:42"],
  checks: (text, v) => [
    { label: "Both accounts identified", ok: text.includes(v.account.split(".")[1]) && text.includes("haddad") },
    { label: "The file named", ok: text.includes("ledgerline") },
    { label: "Incident INC-1097 referenced", ok: text.includes("inc-1097") },
  ],
  summaryPlaceholder: (v) => `At 23:52, ${v.account} wrote ${v.commands.length} files to the Finance share on DC01, including LedgerLine_Remittance_Update.txt. At 01:14, omar.haddad…`,
  iocPlaceholder: (v) => `${v.account}, omar.haddad, LedgerLine_Remittance_Update.txt, DC01`,
  containHelp: "Disable both accounts, quarantine the file and close as a true positive.",
  gradeFacts: "The file, both accounts and the host match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "whether this file is routine work or something that should not be there",
    first: "Before you open any logs, think about what normal looks like on a Finance share: who writes there, and when. What about this alert already looks different from that?",
    why: "Why check the AI summary at all?",
    whyReply: "Because a summary is a claim, not evidence. Pick one fact it states, say the time or the account, and ask where in your logs you would prove it. What do you find?",
    where: "Sysmon on DC01",
    huntNudge: "Start broad, then narrow. Retrieve every file write from the night, then filter to the Finance share.",
    table: "Which event is a file being written?",
    tableReply: "Sysmon records a new file as Event ID 11. Query the last twelve hours, look at the columns, and tell me which one holds the file path and which one holds the user.",
    countReply: "The question is about one account in one minute. Filter to that account, then look at the time column. How many rows fall in the same minute?",
    ruleReply: "What makes the 23:52 write stand out: the folder, the hour, or the account? A clerk saving at nine touches the same folder. Which of those can your query check so only one of them trips the rule?",
    quietReply: "Range will replay an invoice saved at 09:05. What is different about it? If your rule looks at the hour of the write, does the invoice still trigger it?",
    actors: "the two accounts and the two nights' writes",
  }),
  close: {
    contain: "Thank you. I've disabled both accounts, quarantined the file and sent your ticket to Accounts Payable before they open.",
    escalate: "Thank you. I've taken the escalation, disabled both accounts and passed your note to incident response.",
    close: "Thank you for the ticket. With two accounts writing to Finance overnight, I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next out-of-hours write pages us within ten minutes.",
};

// ---- Week 2 · Weaponization: What They Built ------------------------------------

const W2: CaseVariant = {
  code: "R-1074-A",
  account: "MailGateway.exe",
  summary: "The gateway saves three attachments from the morning run. One is named like a PDF but carries an executable's hash.",
  techniques: [{ id: "T1588.005", name: "Obtain capabilities: exploits" }, { id: "T1036.007", name: "Double file extension" }],
  commands: ["WealthManagement\\Client_letter_Oct.docx", "WealthManagement\\Fee_schedule_2027.pdf", "WealthManagement\\Q3_Rebalance_Summary.pdf · SHA256 275A021B…"],
  answers: { f1: ["q3rebalancesummarypdf", "q3rebalancesummary"], f2: ["275a021b"], f3: ["mailgatewayexe", "mailgateway"], f4: ["3", "three"] },
  answerHint: "Q3_Rebalance_Summary.pdf · 275A021B · MailGateway.exe · 3",
};

export const CASE_WEEK2: SocCaseDef = {
  incident: "INC-1074",
  title: "What They Built",
  kicker: "Phase 2 · SOC Center · Week 2 · Weaponization",
  eyebrow: "Week 2 · Weaponization · about 45 minutes",
  lead: "The mail gateway stopped an attachment on its way to Wealth Management and saved a copy for analysis. Nobody has opened it. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: MARCUS,
  brief: [
    <>The gateway caught an attachment heading for Wealth Management and saved a copy to the share. I want it examined before anyone touches it, and nobody runs it.</>,
    <>Replay the gateway&apos;s saves in your lab, then find which file it is, the fingerprint we can block on, and what wrote it. Build a rule so the next one is flagged the moment it lands, and give me indicators I can hand to the mail and endpoint teams today.</>,
  ],
  chain: { stages: KILL_CHAIN, at: 1 },
  tactic: { name: "Resource Development", id: "TA0042" },
  eventLabel: "Sysmon 11",
  linePrompt: "save  ",
  columnLabel: "File saved",
  whoLabel: "Process",
  sealTitle: "files and hashes sealed",
  investigation: "Identify the file, its hash and the process that saved it, from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to find which saved file is the weapon and the fingerprint to block it on.",
  variants: one(W2),
  flags: [
    flag("f1", "The file", "Which saved file is the attachment the gateway stopped?", "Filter Sysmon file creation (Event ID 11) to the Wealth Management share and compare each file's hash with its name.", "Three files were saved. Two are what their names say. Which one has a name that says document while its hash says something else?", () => <>Attachment identified: <b>Q3_Rebalance_Summary.pdf</b></>),
    flag("f2", "Fingerprint", "What are the first eight characters of its SHA256 hash?", "Read the Hashes field on that file's event and take the SHA256 value.", "The hash is in the event already. Which field holds it, and which of the hash types in it is SHA256?", () => <>SHA256 begins <b>275A021B</b>, ready to block</>),
    flag("f3", "Writer", "Which process saved it?", "Read the Image field on the same event.", "Every file write records the process that made it. Which column is that, and is it the process you would expect to save mail attachments?", (v) => <>Saved by <b>{v.account}</b></>),
    flag("f4", "Batch", "How many files did that process save in the same run?", "Count that process's Event ID 11 rows in the same minute.", "Count the rows for that process in the run, not the whole morning. Does one bad file mean the others are bad too?", (v) => <>{v.commands.length} files saved in one run</>),
  ],
  queries: [
    { t: "08:42", q: "Event | where EventID == 11 | where TimeGenerated > ago(4h)" },
    { t: "08:44", q: 'Event | where EventID == 11 and RenderedDescription has "WealthManagement"' },
    { t: "08:47", q: 'Event | where EventID == 11 | extend Hash = extract(@"SHA256=(\\w+)", 1, RenderedDescription) | project TimeGenerated, Hash' },
  ],
  rule: {
    name: "Executable saved under a document name",
    kql: `Event
| where Source == "Microsoft-Windows-Sysmon" and EventID == 11
| extend File = extract(@"TargetFilename: (.*)", 1, RenderedDescription)
| where File matches regex @"\\.(pdf|docx|xlsx)$"
| join kind=inner (KnownExecutableHashes) on $left.Hash == $right.Sha256`,
  },
  replayAccount: "MailGateway.exe",
  replayMsg: "Saving a new disguised attachment to the Wealth Management share…",
  lookalike: "IT saving a signed installer to the Software share under its real name",
  lookalikeSub: "An honest executable",
  triageIncident: "INC-1081",
  severity: "High",
  msgs: {
    replay: <p>Range has the gateway&apos;s saves from this morning. Replay them on DC01 and confirm every event lands in Sentinel. I&apos;ve kept the names and hashes out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Four questions: which file is the attachment, its fingerprint, what saved it, and how many files came in the same run.</p>,
    detect: () => <p>So the &quot;PDF&quot; hashes as an executable: <span className="sm-mono">275A021B…</span>. We only caught it because the gateway happened to hold it. Build me a rule that flags the next disguised file the moment it lands, without paging us every time IT saves an installer.</p>,
    triage: <><p>Your rule has its first catch: another disguised file saved by <strong>MailGateway.exe</strong>, different name, same trick. Treat it as real from here on. Two in one week is a campaign.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. The mail and endpoint teams act on this today, so the indicators have to be exact. Give me both files, the hash, the timeline, your decision and what you checked to rule out a legitimate file.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new disguised attachment, and against a real installer saved under its own name.",
  triageChecks: triage("Comment links the file to the first attachment"),
  timelineSeed: () => ({ t: "08:31:12", e: "MailGateway.exe saved the first attachment to the Wealth Management share" }),
  burstAt: "08:31",
  clock: ["08:38", "08:39", "08:41", "08:50", "09:00", "09:05", "09:12"],
  checks: (text) => [
    { label: "The file named", ok: text.includes("q3_rebalance") || text.includes("rebalance") },
    { label: "Hash listed", ok: text.includes("275a021b") },
    { label: "Incident INC-1081 referenced", ok: text.includes("inc-1081") },
  ],
  summaryPlaceholder: () => "At 08:31, MailGateway.exe saved Q3_Rebalance_Summary.pdf to the Wealth Management share. Its SHA256 (275A021B…) is an executable's, not a PDF's…",
  iocPlaceholder: () => "Q3_Rebalance_Summary.pdf, 275A021BBFB6489E…, MailGateway.exe, DC01",
  containHelp: "Block the hash on mail and endpoints, delete the copies and close as a true positive.",
  gradeFacts: "The file, its hash and the process match the activity Range generated.",
  coach: coachFor({
    lead: "Marcus",
    question: "what this file really is, whatever its name says",
    first: "Before you look at any logs, ask what a name can and cannot prove. If you could only trust one thing about a file without opening it, what would it be?",
    why: "Why not just open the file?",
    whyReply: "Because opening it is exactly what the sender wants. Everything you need is already recorded: the name, the hash and the process that saved it. Which of those can't be faked by renaming?",
    where: "Sysmon on DC01",
    huntNudge: "Start broad, then narrow. Retrieve every file the gateway saved this morning, then compare each name with its hash.",
    table: "Which event records a file being saved?",
    tableReply: "Sysmon records a new file as Event ID 11, and with hashing on it records the file's hashes too. Query the morning, and tell me which column holds the path and which holds the hashes.",
    countReply: "The question is about one process in one run. Filter to that process and look at the times. How many rows share the same minute?",
    ruleReply: "What gives the file away: its name, its extension, or its hash? An installer is an executable too. Which combination is only true of a disguised file?",
    quietReply: "Range will replay a signed installer saved as setup.exe. It is an executable with an executable's name. Does your rule care about that, or only about a mismatch?",
    actors: "the two attachments and the names they hid behind",
  }),
  close: {
    contain: "Thank you. The hash is blocked on mail and endpoints, the copies are gone, and the indicators went out with your report.",
    escalate: "Thank you. I've taken the escalation, blocked the hash and passed your note to the mail team.",
    close: "Thank you for the report. An executable dressed as a PDF is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next disguised file is flagged within minutes of landing.",
};

// ---- Week 3 · Delivery: The Rebalance Summary -----------------------------------

const W3: CaseVariant = {
  code: "R-1074-B",
  account: "sam.whitfield",
  summary: "The attachment lands from a lookalike domain, carrying the internet's mark, with a second copy saved a minute later.",
  techniques: [{ id: "T1566.001", name: "Spearphishing attachment" }, { id: "T1036.007", name: "Double file extension" }],
  commands: [
    "Q3 rebalance summary.pdf.exe · ZoneId=3 · purvexflnancial.com",
    "Q3 rebalance summary.pdf.exe:Zone.Identifier",
    "Downloads\\Q3 rebalance summary.pdf.exe · ZoneId=3",
  ],
  answers: { f1: ["exe"], f2: ["20261018", "2026-10-18"], f3: ["purvexflnancialcom", "purvexflnancial"], f4: ["2", "two"] },
  answerHint: "exe · 2026-10-18 · purvexflnancial.com · 2",
};

export const CASE_WEEK3: SocCaseDef = {
  incident: "INC-1074",
  title: "The Rebalance Summary",
  kicker: "Phase 2 · SOC Center · Week 3 · Delivery",
  eyebrow: "Week 3 · Delivery · about 45 minutes",
  lead: "Sam Whitfield in Wealth Management reported an email with a \"Q3 rebalance summary\" attached. You already know what the file is. Now you investigate how it arrived. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Sam reported the rebalance email this morning. We know what the file is; what I need now is the delivery itself: what landed, when, how many copies, and who really sent it.</>,
    <>Replay the delivery in your lab and find it in Sentinel. Then build a rule that catches the next lookalike attachment, and give me a delivery finding that tells the mail team exactly what to change.</>,
  ],
  chain: { stages: KILL_CHAIN, at: 2 },
  tactic: { name: "Initial Access", id: "TA0001" },
  eventLabel: "Sysmon 11/15",
  linePrompt: "land  ",
  columnLabel: "File · mark of the web",
  whoLabel: "Recipient",
  sealTitle: "file and sender sealed",
  investigation: "Identify the real file type, when it landed, where it came from and how many copies exist, from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to trace the attachment from the sender to every copy on disk.",
  variants: one(W3),
  flags: [
    flag("f1", "Real type", "What is the file's real extension?", "Read the full file name on the Event ID 11 row. Windows hides the last extension by default.", "Read the whole name, right to the end. Which extension does Windows actually use to decide what the file does?", () => <>Real type: <b>.exe</b> behind a .pdf</>),
    flag("f2", "Landed", "On what date (yyyy-mm-dd) did it land?", "Read TimeGenerated on the first file creation.", "Which column holds the time? Take the date from the first time the file appears.", () => <>Landed <b>2026-10-18</b></>),
    flag("f3", "Sender", "Which domain did the file come from?", "Sysmon 15 records the Zone.Identifier stream. Read its HostUrl or the domain on the first row.", "The mark of the web remembers where a file came from. Read that domain slowly, letter by letter. Is it the firm's?", () => <>Sent from <b>purvexflnancial.com</b>, a lookalike</>),
    flag("f4", "Scope", "How many copies of the executable are on disk?", "Count the Event ID 11 rows for the .exe, not the Zone.Identifier stream.", "A stream is not a copy. Count only the rows that create the file itself.", () => <>2 copies on disk</>),
  ],
  queries: [
    { t: "09:22", q: 'Event | where EventID in (11, 15) | where RenderedDescription has "rebalance"' },
    { t: "09:25", q: 'Event | where EventID == 15 | extend Url = extract(@"HostUrl=(\\S+)", 1, RenderedDescription)' },
    { t: "09:28", q: 'Event | where EventID == 11 and RenderedDescription has ".pdf.exe" | summarize count() by Computer' },
  ],
  rule: {
    name: "Internet file with a double extension",
    kql: `Event
| where Source == "Microsoft-Windows-Sysmon" and EventID == 15
| where RenderedDescription has "ZoneId=3"
| extend File = extract(@"TargetFilename: (.*)", 1, RenderedDescription)
| where File matches regex @"\\.(pdf|docx|xlsx)\\.(exe|scr|js)"`,
  },
  replayAccount: "lena.ortiz",
  replayMsg: "Delivering a new lookalike attachment to lena.ortiz…",
  lookalike: "a staff member downloading the firm's real fee schedule PDF from the intranet",
  lookalikeSub: "An honest download",
  triageIncident: "INC-1082",
  severity: "High",
  msgs: {
    replay: <p>Range has the delivery from Sam&apos;s mailbox. Replay it on DC01 and confirm every event lands in Sentinel. I&apos;ve kept the file and the sender out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Four questions: what the file really is, when it landed, who really sent it, and how many copies there are.</p>,
    detect: () => <p>So it came from <strong>purvexflnancial.com</strong>, one letter off ours, as a .pdf.exe. We only caught it because Sam reported it. Build me a rule that catches the next one when it lands, without paging us for every PDF someone downloads.</p>,
    triage: <><p>Your rule has its first catch: the same trick delivered to <strong>lena.ortiz</strong>. Treat it as real from here on. Two recipients is a campaign against the team.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. The mail team acts on this, so tell them exactly what to change. Give me both recipients, the sender domain, the timeline, your decision and what you checked to rule out a real download.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new lookalike attachment, and against an honest PDF downloaded from the intranet.",
  triageChecks: triage("Comment links the delivery to Sam's message"),
  timelineSeed: (v) => ({ t: "09:04:12", e: `The attachment landed for ${v.account} from purvexflnancial.com` }),
  burstAt: "09:04",
  clock: ["09:18", "09:19", "09:21", "09:30", "09:40", "09:45", "09:52"],
  checks: (text) => [
    { label: "Both recipients identified", ok: text.includes("whitfield") && text.includes("ortiz") },
    { label: "Sender domain named", ok: text.includes("purvexflnancial") },
    { label: "Incident INC-1082 referenced", ok: text.includes("inc-1082") },
  ],
  summaryPlaceholder: (v) => `At 09:04 on 2026-10-18, an executable disguised as "Q3 rebalance summary.pdf" landed for ${v.account} from purvexflnancial.com…`,
  iocPlaceholder: (v) => `purvexflnancial.com, Q3 rebalance summary.pdf.exe, ${v.account}, lena.ortiz`,
  containHelp: "Block the sender domain, remove every copy and close as a true positive.",
  gradeFacts: "Both recipients, the sender domain and the copies match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "how the attachment reached the firm, and what would have stopped it",
    first: "Before you query anything, list what a delivery leaves behind on disk: the file, when it arrived, and where Windows thinks it came from. Which of those would you trust most?",
    why: "What is the mark of the web?",
    whyReply: "When a file arrives from the internet, Windows writes a small Zone.Identifier stream beside it saying so, often with the address it came from. Sysmon can record that stream. What would ZoneId=3 tell you?",
    where: "Sysmon on DC01",
    huntNudge: "Start with the file name, then follow it: its creation, its mark of the web, and every copy.",
    table: "Which events show the file and its mark?",
    tableReply: "Event ID 11 is the file being created; Event ID 15 is a stream being written, such as Zone.Identifier. Query both for the file name and tell me what each row adds.",
    countReply: "A copy is a file, not a stream. Which event ID creates files? Count those rows for the .exe.",
    ruleReply: "What is true of the bad file and false of a real PDF download? Both come from the internet. Look at the name itself.",
    quietReply: "Range will replay the real fee schedule PDF downloaded from the intranet. It has a mark of the web too. What does it not have?",
    actors: "the two recipients and the two deliveries",
  }),
  close: {
    contain: "Thank you. The domain is blocked, every copy is gone and the mail team has your change list.",
    escalate: "Thank you. I've taken the escalation, blocked the domain and passed your note to the mail team.",
    close: "Thank you for the finding. A lookalike domain delivering an executable is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next lookalike attachment is flagged when it lands.",
};

// ---- Week 4 · Exploitation: The Password That Worked ----------------------------

const W4: CaseVariant = {
  code: "R-1072-A",
  account: "10.20.4.57",
  summary: "One password tried across six accounts, one lockout, then a success on a service account.",
  techniques: [{ id: "T1110.003", name: "Password spraying" }, { id: "T1078.002", name: "Valid accounts: domain" }],
  commands: [
    "4625 · omar.haddad", "4625 · zoe.martin", "4625 · liam.donnelly", "4625 · petra.lindqvist",
    "4740 · petra.lindqvist locked out", "4625 · sam.whitfield", "4625 · lena.ortiz", "4624 · svc-night-index · type 3",
  ],
  answers: { f1: ["6", "six"], f2: ["petralindqvist"], f3: ["svcnightindex"], f4: ["3", "three"] },
  answerHint: "6 · petra.lindqvist · svc-night-index · 3",
};

export const CASE_WEEK4: SocCaseDef = {
  incident: "INC-1072",
  title: "The Password That Worked",
  kicker: "Phase 2 · SOC Center · Week 4 · Exploitation",
  eyebrow: "Week 4 · Exploitation · about 45 minutes",
  lead: "Overnight the domain controller logged failures across several accounts, one lockout and a handful of successes. One of those successes matters. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>DC01 logged a night of failed sign-ins across several accounts, a lockout, and some successes. I want the pattern named and the one success that fits it found before anyone uses it again.</>,
    <>Replay the night in your lab and work it in Sentinel. Then build a rule that catches the next spray, and send me an exploitation finding with the account to verify and the weakness closed.</>,
  ],
  chain: { stages: KILL_CHAIN, at: 3 },
  tactic: { name: "Credential Access", id: "TA0006" },
  eventLabel: "Security",
  linePrompt: "event  ",
  columnLabel: "Event · account",
  whoLabel: "Source",
  sealTitle: "source and accounts sealed",
  investigation: "Identify how many accounts were sprayed, which one locked out, which sign-in worked and how, from your own logs.",
  huntGoal: "Use your own Security log to name the spray, its reach, and the one sign-in that worked.",
  variants: one(W4),
  flags: [
    flag("f1", "Reach", "How many different accounts did the source try?", "Count the distinct TargetUserName values on Event ID 4625 from that address.", "Count accounts, not attempts. Which KQL function counts distinct values?", (v) => <>{v.commands.filter((c) => c.startsWith("4625")).length} accounts sprayed from one source</>),
    flag("f2", "Lockout", "Which account was locked out?", "Event ID 4740 records a lockout. Read its target account.", "A lockout has its own event ID. Which one, and whose name is on it?", () => <>Locked out: <b>petra.lindqvist</b></>),
    flag("f3", "The success", "Which account signed in successfully from the same source?", "Look for Event ID 4624 from the spraying address after the failures.", "Failures are 4625. A success is a different ID. Filter to the spray's source: which account got in?", () => <>Signed in: <b>svc-night-index</b></>),
    flag("f4", "How", "What logon type was that success?", "Read the LogonType field on that 4624.", "Logon type says how the sign-in happened: at the keyboard, over the network, as a service. Which number is on the success?", () => <>Logon type <b>3</b>: over the network</>),
  ],
  queries: [
    { t: "06:05", q: "SecurityEvent | where EventID in (4625, 4624, 4740) | where TimeGenerated > ago(8h)" },
    { t: "06:08", q: "SecurityEvent | where EventID == 4625 | summarize Accounts = dcount(TargetUserName) by IpAddress" },
    { t: "06:11", q: 'SecurityEvent | where EventID == 4624 and IpAddress == "{last}"' },
  ],
  rule: {
    name: "Spray followed by a success",
    kql: `let sprays = SecurityEvent
| where EventID == 4625
| summarize Accounts = dcount(TargetUserName) by IpAddress, bin(TimeGenerated, 30m)
| where Accounts >= 4;
SecurityEvent
| where EventID == 4624
| join kind=inner sprays on IpAddress`,
  },
  replayAccount: "10.20.4.91",
  replayMsg: "Running a new spray against DC01 from 10.20.4.91…",
  lookalike: "a user who forgot their new password and locked their own account",
  lookalikeSub: "One honest lockout",
  triageIncident: "INC-1083",
  severity: "High",
  msgs: {
    replay: <p>Range has the night from DC01. Replay it and confirm every event lands in Sentinel. I&apos;ve kept the source and the accounts out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Four questions: how many accounts were tried, which one locked, which one got in, and how.</p>,
    detect: () => <p>So one source sprayed six accounts and got into <strong>svc-night-index</strong> over the network. We only caught it because someone looked at the lockout. Build me a rule that catches a spray that ends in a success, without paging us every time someone forgets their password.</p>,
    triage: <><p>Your rule has its first catch: a new spray from <strong>10.20.4.91</strong>, ending in a success. Treat it as real from here on. Two sources, one playbook.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. IT needs one account to verify and one weakness closed. Give me both sources, the accounts reached, the success, your decision and what you checked to rule out an honest lockout.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new spray that ends in a success, and against one user locking their own account.",
  triageChecks: triage("Comment links the spray to the first source"),
  timelineSeed: (v) => ({ t: "02:40:12", e: `First failed sign-in from ${v.account}` }),
  burstAt: "02:40",
  clock: ["06:00", "06:01", "06:03", "06:14", "06:24", "06:29", "06:36"],
  checks: (text, v) => [
    { label: "Both sources identified", ok: text.includes(v.account) && text.includes("10.20.4.91") },
    { label: "The account that got in named", ok: text.includes("svc-night-index") },
    { label: "Incident INC-1083 referenced", ok: text.includes("inc-1083") },
  ],
  summaryPlaceholder: (v) => `From 02:40, ${v.account} tried one password across six accounts on DC01, locked petra.lindqvist, then signed in as svc-night-index (logon type 3)…`,
  iocPlaceholder: (v) => `${v.account}, 10.20.4.91, svc-night-index, DC01`,
  containHelp: "Block both sources, reset svc-night-index and close as a true positive.",
  gradeFacts: "Both sources, the accounts reached and the success match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "which pattern this is and which success matters",
    first: "Before you query anything, sketch the two shapes. Brute force is many passwords against one account. A spray is one password against many accounts. What would each look like as rows in the Security log?",
    why: "Why does one success matter so much?",
    whyReply: "Because a failure costs the attacker nothing and a success gives them a foothold. Out of all the night's successes, which one came from the same source as the failures?",
    where: "the Security log on DC01",
    huntNudge: "Start with every failure, group by source, then follow that source into the successes.",
    table: "Which event IDs do I need?",
    tableReply: "4625 is a failed sign-in, 4740 a lockout, 4624 a success. Query all three for the night and tell me which column holds the source address.",
    countReply: "Grouping by source gives you attempts. What happens if you count distinct target names for that source instead?",
    ruleReply: "How many different accounts from one source would a real user ever fail on? Start there, then ask whether a success from the same source makes it worse.",
    quietReply: "Range will replay a user locking their own account. How many accounts does that touch, and from how many sources?",
    actors: "the two sources and the accounts each reached",
  }),
  close: {
    contain: "Thank you. Both sources are blocked, svc-night-index is reset and IT has your finding.",
    escalate: "Thank you. I've taken the escalation, blocked both sources and passed your note to IT.",
    close: "Thank you for the finding. A spray that ends in a success is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next spray that gets in pages us within half an hour.",
};

// ---- Week 5 · Installation: Still There Tomorrow --------------------------------

const W5: CaseVariant = {
  code: "R-1075-A",
  account: "svc-night-index",
  summary: "A scheduled task that runs every fifteen minutes with the highest rights, and an account quietly added to Domain Admins.",
  techniques: [{ id: "T1053.005", name: "Scheduled task" }, { id: "T1098", name: "Account manipulation" }],
  commands: [
    "4698 · task OfficeTelemetryAgent created",
    "4698 · trigger every 15 min · RunLevel Highest",
    "4728 · ezra.lund added to Domain Admins",
  ],
  answers: { f1: ["officetelemetryagent"], f2: ["15", "fifteen"], f3: ["highest", "highestavailable"], f4: ["ezralund", "purvexezralund"] },
  answerHint: "OfficeTelemetryAgent · 15 · Highest · ezra.lund",
};

export const CASE_WEEK5: SocCaseDef = {
  incident: "INC-1075",
  title: "Still There Tomorrow",
  kicker: "Phase 2 · SOC Center · Week 5 · Installation",
  eyebrow: "Week 5 · Installation · about 45 minutes",
  lead: "Last week's sign-in proved someone had a working password. The assumption now is that they used it to set up a way back. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Someone had a working password, so assume they used it to make sure they can come back. I want DC01 checked for anything that runs on its own or holds rights it should not.</>,
    <>Replay what that account did in your lab and work it in Sentinel. Build a rule that catches the next one, and send me an Installation finding with the privilege removed. Keep the task running: Marcus needs it next week.</>,
  ],
  chain: { stages: KILL_CHAIN, at: 4 },
  tactic: { name: "Persistence", id: "TA0003" },
  eventLabel: "Security",
  linePrompt: "event  ",
  columnLabel: "Event · detail",
  whoLabel: "Account",
  sealTitle: "account and changes sealed",
  investigation: "Identify the task, how often it runs, with what rights, and the privilege granted, from your own logs.",
  huntGoal: "Use your own Security log to find what the account left behind and the rights it granted.",
  variants: one(W5),
  flags: [
    flag("f1", "The task", "What is the scheduled task called?", "Event ID 4698 records a scheduled task being created. Read its TaskName.", "A new task has its own event ID. Which one, and what name did it get? Does it sound like something that belongs on a domain controller?", () => <>Task found: <b>OfficeTelemetryAgent</b></>),
    flag("f2", "How often", "Every how many minutes does it run?", "Read the trigger in the task's XML on the 4698 event.", "The task's definition is in the event. Find its trigger: how long is the repetition interval?", () => <>Runs every <b>15</b> minutes</>),
    flag("f3", "Rights", "What run level does it use?", "Read RunLevel in the task's XML.", "Tasks can run with ordinary or the highest rights. Which does this one ask for?", () => <>Runs with <b>Highest</b> rights</>),
    flag("f4", "The privilege", "Which account was added to a privileged group?", "Event ID 4728 records a member added to a global security group. Read MemberName.", "Adding someone to a group has its own event ID. Which account was added, and to which group?", () => <>Added to Domain Admins: <b>ezra.lund</b></>),
  ],
  queries: [
    { t: "10:04", q: "SecurityEvent | where EventID in (4698, 4728) | where TimeGenerated > ago(7d)" },
    { t: "10:07", q: 'SecurityEvent | where EventID == 4698 | extend Task = extract(@"<URI>(.*)</URI>", 1, EventData)' },
    { t: "10:10", q: 'SecurityEvent | where SubjectUserName == "{last}" | sort by TimeGenerated asc' },
  ],
  rule: {
    name: "Task or admin change by a service account",
    kql: `SecurityEvent
| where EventID in (4698, 4728, 4732, 4756)
| where SubjectUserName startswith "svc-"
| project TimeGenerated, EventID, SubjectUserName, TargetUserName, Computer`,
  },
  replayAccount: "svc-reports",
  replayMsg: "Creating a new task on DC01 as svc-reports…",
  lookalike: "IT deploying an approved update task under change CHG-2290",
  lookalikeSub: "Approved change",
  triageIncident: "INC-1070",
  severity: "Critical",
  msgs: {
    replay: <p>Range has what the account did after it got in. Replay it on DC01 and confirm every event lands in Sentinel. I&apos;ve kept the details out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Four questions: what the task is called, how often it runs, with what rights, and who was given admin.</p>,
    detect: (v) => <p>So <strong>{v.account}</strong> made a task that runs every fifteen minutes as the highest user, and put <strong>ezra.lund</strong> in Domain Admins. Build me a rule that catches a service account doing either, without paging us when IT ships an approved update.</p>,
    triage: <><p>Your rule has its first catch: <strong>svc-reports</strong>, creating a task on DC01. Treat it as real from here on. A second service account doing the same thing is the same intruder.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. Pull the privilege now, keep the task. Give me both accounts, the task, the group change, the timeline, your decision and what you checked to rule out an approved change.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new task from another service account, and against an approved update task from IT.",
  triageChecks: triage("Comment links the change to the first account"),
  timelineSeed: (v) => ({ t: "03:15:12", e: `${v.account} created the task OfficeTelemetryAgent on DC01` }),
  burstAt: "03:15",
  clock: ["10:00", "10:01", "10:03", "10:14", "10:24", "10:29", "10:36"],
  checks: (text, v) => [
    { label: "Both accounts identified", ok: text.includes(v.account) && text.includes("svc-reports") },
    { label: "Task and new admin named", ok: text.includes("officetelemetryagent") && text.includes("ezra") },
    { label: "Incident INC-1070 referenced", ok: text.includes("inc-1070") },
  ],
  summaryPlaceholder: (v) => `At 03:15, ${v.account} created OfficeTelemetryAgent on DC01, running every 15 minutes with the highest rights, and added ezra.lund to Domain Admins…`,
  iocPlaceholder: (v) => `${v.account}, svc-reports, OfficeTelemetryAgent, ezra.lund`,
  containHelp: "Remove ezra.lund from Domain Admins, keep the task for analysis and close as a true positive.",
  gradeFacts: "Both accounts, the task and the group change match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "what was left behind so they could come back",
    first: "Before you query anything, list the ways something keeps running without anyone signing in: a task, a service, a startup entry. And the ways someone keeps power: a group they were added to. Which of those leave an event on a domain controller?",
    why: "Why keep the task running?",
    whyReply: "Because a task that calls home tells you where home is. Remove it now and you lose that. Removing the admin right is different: what can the attacker do with it while you watch?",
    where: "the Security log on DC01",
    huntNudge: "Start with what the account did after it signed in, then read each change in full.",
    table: "Which event IDs record these changes?",
    tableReply: "4698 is a scheduled task created; 4728 is a member added to a global security group. Query both and tell me which field holds who made the change.",
    countReply: "The task's schedule and rights are inside its XML on the 4698 event. Read the trigger and the RunLevel, rather than counting rows.",
    ruleReply: "What makes this change suspicious: that it happened, or who made it? IT makes tasks too. Which field separates an approved change from this one?",
    quietReply: "Range will replay an approved update task from IT's deployment account. What is different about the account that made it?",
    actors: "the two service accounts and the changes each made",
  }),
  close: {
    contain: "Thank you. ezra.lund is out of Domain Admins, the task is kept for Marcus, and your finding is filed.",
    escalate: "Thank you. I've taken the escalation, pulled the privilege and passed your note to incident response.",
    close: "Thank you for the finding. A service account granting Domain Admin is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next task or admin grant from a service account pages us.",
};

// ---- Week 6 · Command and Control: Every Fifteen Minutes ------------------------

const W6: CaseVariant = {
  code: "R-1075-B",
  account: "OfficeTelemetryAgent",
  summary: "The same small connection to one outside address, every fifteen minutes, on an unusual port.",
  techniques: [{ id: "T1571", name: "Non-standard port" }, { id: "T1071.001", name: "Web protocols" }],
  commands: ["→ 203.0.113.91:9443 · 03:30", "→ 203.0.113.91:9443 · 03:45", "→ 203.0.113.91:9443 · 04:00", "→ 203.0.113.91:9443 · 04:15", "→ 203.0.113.91:9443 · 04:30"],
  answers: { f1: ["203011391"], f2: ["9443"], f3: ["15", "fifteen"], f4: ["96"] },
  answerHint: "203.0.113.91 · 9443 · 15 · 96",
};

export const CASE_WEEK6: SocCaseDef = {
  incident: "INC-1075",
  title: "Every Fifteen Minutes",
  kicker: "Phase 2 · SOC Center · Week 6 · Command and Control",
  eyebrow: "Week 6 · Command and Control · about 45 minutes",
  lead: "Last week you left OfficeTelemetryAgent running so Threat Intel could see where it calls. They have seen enough. Now the channel gets measured and closed. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Marcus has what he needs from the task. Now I want the channel measured and cut: where it calls, on what port, how often, and how loud it is over a day.</>,
    <>Replay its check-ins in your lab and work them in Sentinel. Build a rule that catches the next beacon, and send me a Command and Control finding with the line cut and the evidence kept.</>,
  ],
  chain: { stages: KILL_CHAIN, at: 5 },
  tactic: { name: "Command and Control", id: "TA0011" },
  eventLabel: "Sysmon 3",
  linePrompt: "conn  ",
  columnLabel: "Destination",
  whoLabel: "Task",
  sealTitle: "destination sealed",
  investigation: "Identify where the task calls, on what port, how often, and how many times a day, from your own logs.",
  huntGoal: "Use your own Sentinel logs to measure the channel: destination, port and rhythm.",
  variants: one(W6),
  flags: [
    flag("f1", "Destination", "Which address does it call?", "Filter Sysmon network connections (Event ID 3) to the task's process and read DestinationIp.", "Every outbound connection is an Event ID 3. Filter to the task's process. Is the address inside the firm or outside it?", () => <>Calls <b>203.0.113.91</b>, outside the firm</>),
    flag("f2", "Port", "On which port?", "Read DestinationPort on the same events.", "Which column holds the port? Is it one web traffic normally uses?", () => <>Port <b>9443</b>, not a standard web port</>),
    flag("f3", "Rhythm", "Every how many minutes does it connect?", "Compare TimeGenerated on consecutive connections.", "Put the connections in time order and look at the gaps between them. Are they the same every time?", () => <>Every <b>15</b> minutes, like clockwork</>),
    flag("f4", "Volume", "How many times a day does it connect?", "Minutes in a day divided by the interval.", "There are 1,440 minutes in a day. How many fifteen-minute gaps fit in it?", () => <><b>96</b> check-ins a day</>),
  ],
  queries: [
    { t: "11:04", q: "Event | where EventID == 3 | where TimeGenerated > ago(24h)" },
    { t: "11:07", q: "Event | where EventID == 3 | summarize count() by DestinationIp, DestinationPort" },
    { t: "11:10", q: 'Event | where EventID == 3 and DestinationIp == "203.0.113.91" | sort by TimeGenerated asc' },
  ],
  rule: {
    name: "Regular beacon to one outside address",
    kql: `Event
| where Source == "Microsoft-Windows-Sysmon" and EventID == 3
| where not(ipv4_is_private(DestinationIp))
| summarize Calls = count(), Gaps = make_list(TimeGenerated) by DestinationIp, DestinationPort, bin(TimeGenerated, 6h)
| where Calls >= 20 and DestinationPort !in (80, 443)`,
  },
  replayAccount: "PrintQueueHelper",
  replayMsg: "Starting a new beacon from PrintQueueHelper to an outside address…",
  lookalike: "Windows Update checking in to Microsoft on port 443",
  lookalikeSub: "Normal check-ins",
  triageIncident: "INC-1084",
  severity: "High",
  msgs: {
    replay: <p>Range has a day of the task&apos;s check-ins. Replay them on DC01 and confirm every event lands in Sentinel. I&apos;ve kept the destination out of this view: finding it is your job.</p>,
    hunt: <p>Everything is in Sentinel. Four questions: where it calls, on what port, how often, and how many times a day.</p>,
    detect: () => <p>So it calls <strong>203.0.113.91</strong> on 9443 every fifteen minutes, ninety-six times a day. We only knew because we kept the task alive. Build me a rule that finds the next beacon on its own, without paging us every time Windows Update checks in.</p>,
    triage: <><p>Your rule has its first catch: a new process, <strong>PrintQueueHelper</strong>, beaconing out. Treat it as real from here on. A second channel means they planned for losing the first.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. Cut the line but keep the evidence. Give me both processes, the destination, the rhythm, your decision and what you checked to rule out normal software checking in.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new beacon from another process, and against Windows Update checking in.",
  triageChecks: triage("Comment links the beacon to the first channel"),
  timelineSeed: (v) => ({ t: "03:30:12", e: `${v.account} connected to the outside address` }),
  burstAt: "03:30",
  clock: ["11:00", "11:01", "11:03", "11:14", "11:24", "11:29", "11:36"],
  checks: (text, v) => [
    { label: "Both processes identified", ok: text.includes(v.account.toLowerCase()) && text.includes("printqueuehelper") },
    { label: "Destination and port listed", ok: text.includes("203.0.113.91") && text.includes("9443") },
    { label: "Incident INC-1084 referenced", ok: text.includes("inc-1084") },
  ],
  summaryPlaceholder: (v) => `${v.account} on DC01 connects to 203.0.113.91 on port 9443 every 15 minutes, 96 times a day. At 11:21, PrintQueueHelper…`,
  iocPlaceholder: (v) => `203.0.113.91, 9443, ${v.account}, PrintQueueHelper`,
  containHelp: "Block the address at the firewall, disable both tasks without deleting them, and close as a true positive.",
  gradeFacts: "Both processes, the destination and the rhythm match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "where it calls and how to cut it without losing the evidence",
    first: "Before you query anything, think about what makes a machine's traffic look like a heartbeat rather than a person. What would regular check-ins look like as rows?",
    why: "Why does the rhythm matter?",
    whyReply: "Because people are irregular and programs are not. A connection at exactly the same interval, all day and all night, is a program calling home. What would you compare to measure it?",
    where: "Sysmon on DC01",
    huntNudge: "Start with every outbound connection, group by destination, then look at the times.",
    table: "Which event is a network connection?",
    tableReply: "Sysmon records an outbound connection as Event ID 3. Query the last day and tell me which columns hold the destination address and port.",
    countReply: "Sort the connections by time and subtract each one from the next. Are the gaps the same? Then fit that gap into a day.",
    ruleReply: "What separates a beacon from ordinary traffic: how many calls, how regular, the port, or where it goes? Pick two your query can check together.",
    quietReply: "Range will replay Windows Update checking in. It is regular too. What is different about its destination and its port?",
    actors: "the two processes and where each calls",
  }),
  close: {
    contain: "Thank you. The address is blocked, both tasks are disabled and kept, and your finding is filed.",
    escalate: "Thank you. I've taken the escalation, blocked the address and passed your note to incident response.",
    close: "Thank you for the finding. A program calling an outside address on a non-standard port is not benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next beacon shows up within six hours.",
};

// ---- Week 7 · Actions on Objectives: The Export Nobody Asked For ----------------

const W7: CaseVariant = {
  code: "R-1076-A",
  account: "ezra.lund",
  summary: "Client files gathered into one archive in a staging folder, then a replication request no workstation should make.",
  techniques: [{ id: "T1074.001", name: "Local data staging" }, { id: "T1003.006", name: "DCSync" }],
  commands: [
    "Sysmon 11 · C:\\PurveX\\Staging\\client-ledger.csv",
    "Sysmon 11 · C:\\PurveX\\Staging\\staged-export.zip",
    "4662 · Replicating Directory Changes All · from WS-FIN-07",
  ],
  answers: { f1: ["stagedexportzip", "stagedexport"], f2: ["staging", "purvexstaging"], f3: ["4662"], f4: ["wsfin07"] },
  answerHint: "staged-export.zip · Staging · 4662 · WS-FIN-07",
};

export const CASE_WEEK7: SocCaseDef = {
  incident: "INC-1076",
  title: "The Export Nobody Asked For",
  kicker: "Phase 2 · SOC Center · Week 7 · Actions on Objectives",
  eyebrow: "Week 7 · Actions on Objectives · about 45 minutes",
  lead: "The channel is cut, but the attacker had weeks inside. Now the question is what they were reaching for. You are the Tier 1 analyst on shift, and the case is yours.",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>The line is cut, but they had weeks. I want to know what they were reaching for: data gathered somewhere it should not be, and any sign they went after the domain&apos;s own passwords.</>,
    <>Replay the activity in your lab and work it in Sentinel. Build a rule that catches the next DCSync, and send me an Actions on Objectives finding the full kill chain report can stand on.</>,
  ],
  chain: { stages: KILL_CHAIN, at: 6 },
  tactic: { name: "Collection", id: "TA0009" },
  eventLabel: "Sysmon / Security",
  linePrompt: "event  ",
  columnLabel: "Event · detail",
  whoLabel: "Account",
  sealTitle: "account and files sealed",
  investigation: "Identify the staged data, where it was gathered, the replication request and where it came from, from your own logs.",
  huntGoal: "Use your own Sentinel logs to find what was staged for theft and the request for the domain's passwords.",
  variants: one(W7),
  flags: [
    flag("f1", "Staged", "Which archive was staged for theft?", "Filter Sysmon file creation (Event ID 11) for archives and read the file name.", "Data is gathered before it leaves. Look for a file type that packs many files into one. What is it called?", () => <>Staged: <b>staged-export.zip</b></>),
    flag("f2", "Where", "Which folder was used for staging?", "Read the folder in the TargetFilename of those events.", "Every staged file sits in the same place. Which folder, and does it belong to any team?", () => <>Gathered in <b>Staging</b></>),
    flag("f3", "The request", "Which Security event ID records the directory replication request?", "Directory service access is audited as one event ID with the replication right's GUID in it.", "A DCSync asks the domain controller for replication. Which event records access to a directory object?", () => <>Replication request in event <b>4662</b></>),
    flag("f4", "From where", "Which workstation made the replication request?", "Correlate the 4662 with the sign-in (4624) for the same logon ID and read the workstation name.", "Only domain controllers should replicate. Follow the request to the sign-in behind it: which machine was that?", () => <>Requested from <b>WS-FIN-07</b>, not a domain controller</>),
  ],
  queries: [
    { t: "13:04", q: 'Event | where EventID == 11 and RenderedDescription has_any (".zip", ".7z", ".rar")' },
    { t: "13:08", q: 'SecurityEvent | where EventID == 4662 and Properties has "1131f6ad"' },
    { t: "13:12", q: 'SecurityEvent | where EventID == 4624 and TargetUserName == "{last}" | project TimeGenerated, WorkstationName' },
  ],
  rule: {
    name: "Replication request from a non-DC account",
    kql: `SecurityEvent
| where EventID == 4662
| where Properties has_any ("1131f6aa-9c07-11d1-f79f-00c04fc2dcd2", "1131f6ad-9c07-11d1-f79f-00c04fc2dcd2")
| where SubjectUserName !endswith "$"
| project TimeGenerated, SubjectUserName, Computer`,
  },
  replayAccount: "svc-reports",
  replayMsg: "Running a new replication request against DC01 as svc-reports…",
  lookalike: "the second domain controller, DC02, replicating with DC01 as normal",
  lookalikeSub: "Normal replication",
  triageIncident: "INC-1080",
  severity: "Critical",
  msgs: {
    replay: <p>Range has the activity from the last of their access. Replay it on DC01 and confirm every event lands in Sentinel. I&apos;ve kept the details out of this view: finding them is your job.</p>,
    hunt: <p>Everything is in Sentinel. Four questions: what was staged, where, which event records the replication request, and which machine made it.</p>,
    detect: (v) => <p>So <strong>{v.account}</strong> packed client data into <span className="sm-mono">staged-export.zip</span> and asked DC01 for every password hash from a finance workstation. Build me a rule that catches the next DCSync on its own, without paging us every time DC02 replicates.</p>,
    triage: <><p>Your rule has its first catch: <strong>svc-reports</strong>, asking for replication. Treat it as real from here on. That is the second account they own.</p><p>Work the incident and tell me whether the two are connected.</p></>,
    report: <p>Good triage. This one goes to leadership with the whole kill chain behind it. Give me both accounts, the archive, the replication request, the timeline, your decision and what you checked to rule out normal replication.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new replication request from a user account, and against DC02 replicating as normal.",
  triageChecks: triage("Comment links the request to the first account"),
  timelineSeed: (v) => ({ t: "01:20:12", e: `${v.account} wrote client data into C:\\PurveX\\Staging` }),
  burstAt: "01:20",
  clock: ["13:00", "13:01", "13:03", "13:14", "13:24", "13:29", "13:36"],
  checks: (text, v) => [
    { label: "Both accounts identified", ok: text.includes(v.account.split(".")[1]) && text.includes("svc-reports") },
    { label: "Archive and workstation named", ok: text.includes("staged-export") && text.includes("ws-fin-07") },
    { label: "Incident INC-1080 referenced", ok: text.includes("inc-1080") },
  ],
  summaryPlaceholder: (v) => `At 01:20, ${v.account} staged client data as staged-export.zip in C:\\PurveX\\Staging, then requested directory replication from WS-FIN-07 (event 4662)…`,
  iocPlaceholder: (v) => `${v.account}, svc-reports, staged-export.zip, WS-FIN-07`,
  containHelp: "Disable both accounts, quarantine the archive, reset krbtgt twice and close as a true positive.",
  gradeFacts: "Both accounts, the archive and the workstation match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "what the attacker was here to take",
    first: "Before you query anything, think about the last two things an intruder does: gather what they came for, and grab the keys to come back. What would each leave on a domain controller?",
    why: "What is a DCSync?",
    whyReply: "It is an account pretending to be a domain controller and asking the real one to replicate, which hands over password hashes. Only domain controllers should ever ask. Which event would show the request?",
    where: "Sysmon and the Security log on DC01",
    huntNudge: "Start with archives being written, then look for replication requests from anything that is not a domain controller.",
    table: "Which events show staging and replication?",
    tableReply: "Sysmon Event ID 11 shows files being created, so archives too. Security event 4662 records access to a directory object, with the replication right's GUID in Properties.",
    countReply: "The 4662 tells you who; the 4624 with the same logon ID tells you from where. Which field links them?",
    ruleReply: "Who is allowed to replicate? Domain controller computer accounts, whose names end with $. What does that tell you to exclude?",
    quietReply: "Range will replay DC02 replicating. It makes the same request with the same right. What is different about the account making it?",
    actors: "the two accounts and the requests each made",
  }),
  close: {
    contain: "Thank you. Both accounts are disabled, the archive is quarantined and the krbtgt resets are scheduled. Leadership has your report.",
    escalate: "Thank you. I've taken the escalation, disabled both accounts and passed your note to incident response.",
    close: "Thank you for the report. A user account asking for replication is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next DCSync pages us within minutes.",
};
