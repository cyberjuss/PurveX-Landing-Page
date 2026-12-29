import type { CaseFlag, CaseVariant, SocCaseDef } from "./soc-cases";

// Phase 2's week cases, one per week, each the console version of the week's
// briefing: the same story, people and incident numbers, with the hunt done in
// Sentinel on sample data. Week 1 lives in soc-cases.tsx.

const KILL_CHAIN = ["Reconnaissance", "Weaponization", "Delivery", "Exploitation", "Installation", "Command and Control", "Actions on Objectives"];
const RILEY = { name: "Riley Grant", role: "Tier 2 lead", initial: "R" };
const MARCUS = { name: "Marcus Lee", role: "Threat Intel", initial: "M" };

// Taken from the case type rather than restated, so a change there cannot
// leave this copy behind: it is how the optional nudge first failed to build.
type Coach = SocCaseDef["coach"];

/** Coach for one case: the lead's question runs through every step; steps 3 and 4 are the case's own. */
function coachFor(o: {
  lead: string;
  question: string;
  first: string;
  why: string;
  whyReply: string;
  where: string;
  huntNudge?: string;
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
      nudge: "You won't watch the attack happen here, any more than you'd see the attacker's screen. The logs are your only witness, and you put them on the stand in step 3.",
      prompts: ["My events aren't appearing", "Why are the details hidden?"],
      replies: [
        `An event travels before you ever see it: ${o.where}, then the agent, then your workspace. Which end of that can you check first?`,
        "The details are sealed, so work from what the log recorded, not from what anyone told you. Which field do you read first?",
      ],
    },
    3: {
      nudge: o.huntNudge,
      prompts: [o.table, "How do I count the right thing?", "I'm stuck on a flag"],
      replies: [o.tableReply, o.countReply, "Tell me what you've run so far and what came back. What did you expect to see that wasn't there?"],
    },
    4: {
      nudge: "Your rule should catch the pattern, not this one case. What honest activity looks most like it?",
      prompts: ["What should my threshold be?", "How do I avoid false alerts?"],
      replies: [o.ruleReply, o.quietReply],
    },
    5: {
      nudge: "Classify on evidence, not instinct. Your comment is what Tier 2 acts on, so it has to carry the why, not just the verdict.",
      prompts: ["True positive or benign?", "Are the two connected?", "What goes in my comment?"],
      replies: [
        "Start from cause. If the activity genuinely happened and matches what your rule hunts, which classification can you defend, and what evidence sits under it?",
        `Compare the two: ${o.actors}. The same pattern, the same host, a similar time? What would two unrelated events look like, and does this match it?`,
        "Tier 2 opens this cold. Who, what, where, when, and the one honest explanation you ruled out. Is all of that in the comment?",
      ],
    },
    6: {
      nudge: "Write for whoever picks this up next, not for yourself: what happened, the timeline, how sure you are and the call you made.",
      prompts: ["Is my summary clear enough?", "Which decision fits?"],
      replies: [
        "Read it back as though you came on shift to it. In two lines, can a stranger see who did what, where, and when? What would they still have to ask you?",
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
  techniques: [{ id: "T1036", name: "Masquerading" }, { id: "T1105", name: "Ingress tool transfer" }],
  commands: ["Finance\\Q3_close_checklist.xlsx", "Finance\\Vendor_contacts_2026.csv", "Finance\\LedgerLine_Remittance_Update.txt"],
  answers: { f1: ["ledgerlineremittanceupdatetxt", "ledgerlineremittanceupdate"], f2: ["23:52", "2352"], f3: ["nadiafarouk", "purvexnadiafarouk"], f4: ["3", "three"], f5: ["dc01", "DC01"], f6: ["finance", "financeshare"], f7: ["txt", ".txt"], f8: ["11"], f9: ["outside", "out of hours", "outofhours"], f10: ["masquerading", "t1036"] },
  answerHint: "LedgerLine_Remittance_Update.txt · 23:52 · nadia.farouk · 3 · DC01 · Finance · txt · 11 · outside · Masquerading",
};

export const CASE_WEEK0: SocCaseDef = {
  incident: "INC-1096",
  title: "The First Alert",
  kicker: "Phase 2 · SOC Center · Week 0 · The SOC Analyst",
  eyebrow: "Week 0 · The SOC Analyst · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>This is your first shift on the desk, so I will walk you in gently. Defender raised a single alert overnight. A file was written to the Finance share at an hour when no one in Accounts Payable is working, and the name on it reads like a remittance notice from a vendor. A name that familiar is exactly why it is worth a proper look rather than a glance.</>,
    <>The SOC Assistant has already written up what it thinks happened, and that is where most of the risk sits. An AI summary is a starting point, not a verdict. Your job is to open the raw logs and check its claims against the evidence, one fact at a time, so that what we file is what the telemetry actually shows and not what a model guessed.</>,
    <>If this turns out to be someone planting a file on the finance server, the people upstairs will want it in plain language. What the file is, who put it there, and whether it has any business being there. Accounts Payable starts the day soon, so I want it worked and filed before they do.</>,
    <>Replay the overnight activity in your lab first. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Tell me what the file is, when it was written and which account wrote it</>,
    <>Check the AI summary against the evidence, not the other way round</>,
    <>Build a rule so we see the next one ourselves</>,
    <>Send me a ticket I can file without asking you anything</>,
  ],
  scene: { signal: "A file hit the Finance share overnight", by: "Defender flagged it at 06:10" },
  chain: null,
  tactic: { name: "Defense Evasion", id: "TA0005" },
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
    flag("f2", "When", "At what time (hh:mm) was it written?", "Read TimeGenerated on that file's event.", "Which column holds the time of the event? Read it on the flagged file's row, to the minute.", (v) => <>Written at <b>{v.answers.f2[0]}</b></>),
    flag("f3", "Who", "Which account wrote it?", "Read the User field on the same event.", "The same event that names the file names who wrote it. Which column is that?", (v) => <>Written by <b>{v.account}</b></>),
    flag("f4", "Scope", "How many files did that account write to the share in the same minute?", "Count that account's Event ID 11 rows around 23:52.", "One file or several? Count that account's file writes in the same minute, not the whole night.", (v) => <>{v.commands.length} files written in one minute</>),
    flag("f5", "Host", "Which host were the files written on?", "Read the Computer field on the file-creation events.", "The share lives on one server. Which host do these overnight writes name? It is where the firm's finance data sits.", () => <>Written on <b>DC01</b></>),
    flag("f6", "The share", "Which network share were the files written to?", "Read the folder path on the Event ID 11 rows.", "Read the path on the write, not just the file name. Which of the firm's shares is it, the one Accounts Payable lives in?", () => <>Dropped into the <b>Finance</b> share</>),
    flag("f7", "File type", "What is the file extension of the flagged file?", "Read the end of the file name on its event.", "A remittance from a real vendor would be a document. Read the end of this file's name. What type is it actually?", () => <>A plain <b>.txt</b>, not the document it poses as</>),
    flag("f8", "Audit event", "Which Sysmon event ID records a file being written?", "It is the file-creation event you filtered on to open the hunt.", "Sysmon logs every new file under one event ID, and you filtered on it from the first query. What is its number?", () => <>File writes recorded as Sysmon event 11</>),
    flag("f9", "Timing", "Were the writes inside or outside the firm's working hours?", "Compare the write time with a normal 7am to 7pm working day.", "Accounts Payable works in the daytime. Compare the write time with a normal working day: inside working hours, or outside them?", (v) => <>Written <b>{v.answers.f9[0]}</b> working hours</>),
    flag("f10", "Technique", "A file named like a vendor notice but saved as plain text: which MITRE ATT&CK technique is that?", "Giving a file a name that makes it look like legitimate work is one named technique.", "The name is doing the lying: it reads like a vendor remittance, but it is a plain text file. Disguising something to look like ordinary work is one named technique. Which one?", () => <>Maps to Masquerading, under Defense Evasion</>),
  ],
  queries: [
    { t: "06:12", q: "SecurityEvent | where EventID == 11 | where TimeGenerated > ago(12h)" },
    { t: "06:14", q: 'SecurityEvent | where EventID == 11 and EventData has "Shares\\\\Finance"' },
    { t: "06:16", q: 'SecurityEvent | where EventID == 11 and EventData has "{last}" | sort by TimeGenerated asc' },
  ],
  rule: {
    name: "Files written to Finance out of hours",
    kql: `SecurityEvent
| where EventID == 11
| where EventData has @"Shares\Finance"
| where hourofday(TimeGenerated) !between (7 .. 19)
| extend User = extract(@'User">([^<]+)', 1, EventData)
| summarize Files = count() by User, Computer, bin(TimeGenerated, 10m)`,
  },
  replayAccount: "omar.haddad",
  replayMsg: "Writing a new file to the Finance share on DC01 as omar.haddad at 01:14…",
  lookalike: "an Accounts Payable clerk saving an invoice to the Finance share at 09:05",
  lookalikeSub: "Normal working hours",
  triageIncident: "INC-1097",
  severity: "Medium",
  msgs: {
    replay: <p>Range has the overnight activity the alert fired on. Replay it on DC01 so every event lands in Sentinel, where you can read it for yourself. The account and the files are off this screen. The SOC Assistant has already told you what it thinks happened, so your job is to prove or break that against the evidence, not to take its word twice.</p>,
    hunt: <p>Everything is in Sentinel. Ten answers in all, from which file and when through to the tactic it serves. Start broad and then narrow: pull every file write from the night, then filter down to the Finance share. Check each answer against the AI summary as you go, not the other way round.</p>,
    detect: (v) => <p>So it was <strong>{v.account}</strong>, writing {v.commands.length} files to Finance at {v.answers.f2[0]}. We only saw it because Defender happened to flag it. Build me a rule that catches out-of-hours writes on its own, without paging us when Accounts Payable saves an invoice at nine.</p>,
    triage: <><p>Your rule already has a second catch: <strong>omar.haddad</strong>, writing to Finance at 01:14. One late worker is a shrug. Two accounts touching that share overnight is a pattern, and patterns get worked.</p><p>Treat it as real, then tell me whether the two are connected.</p></>,
    report: <p>Good triage. This lands on Accounts Payable before they open, so it has to stand on its own. Give me the file, both accounts, the timeline, your call on it, and which lines of the AI summary did not hold up.</p>,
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
    first: "Before you open any logs, establish what normal looks like on a Finance share: who writes there, and when. What about this alert is already different?",
    why: "Why check the AI summary at all?",
    whyReply: "Because a summary is a claim, not evidence. Pick one fact it states, say the time or the account, and ask where in your logs you would prove it. What do you find?",
    where: "Sysmon on DC01",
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
// A current loader, not a 2015 renamed .exe: the caught attachment is an ISO
// named like a document. Mounting it bypasses the mark of the web; inside is a
// shortcut whose target quietly runs rundll32 against a hidden DLL, with a decoy
// PDF to open in front of the victim. The student analyses it without running it.

const W2: CaseVariant = {
  code: "R-1074-A",
  account: "MailGateway.exe",
  summary: "The gateway saves a container named like a document. Mounted, it holds a shortcut that runs rundll32 against a hidden DLL, plus a decoy PDF.",
  techniques: [
    { id: "T1587.001", name: "Develop capabilities: malware" },
    { id: "T1608.001", name: "Stage capabilities: upload malware" },
    { id: "T1608.005", name: "Stage capabilities: link target" },
  ],
  commands: [
    "WealthManagement\\Q3_Rebalance_Summary.iso",
    "↳ Q3_Rebalance_Summary.lnk → rundll32.exe update.dll,Start",
    "↳ update.dll  (hidden · SHA256 9F2C4A7D…)",
    "↳ Q3_Rebalance_Summary.pdf  (decoy)",
  ],
  answers: { f1: ["iso"], f2: ["rundll32.exe", "rundll32exe", "rundll32"], f3: ["9F2C4A7D", "9f2c4a7d"], f4: ["3", "three"], f5: ["pdf", ".pdf"], f6: ["update.dll", "updatedll"], f7: ["mark of the web", "motw", "markoftheweb"], f8: ["11"], f9: ["start"], f10: ["resource development", "ta0042"] },
  answerHint: "ISO · rundll32.exe · 9F2C4A7D · 3 · PDF · update.dll · mark of the web · 11 · Start · Resource Development",
};

export const CASE_WEEK2: SocCaseDef = {
  incident: "INC-1074",
  title: "What They Built",
  kicker: "Phase 2 · SOC Center · Week 2 · Weaponization",
  eyebrow: "Week 2 · Weaponization · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: MARCUS,
  brief: [
    <>Riley&apos;s sweep last week was the reconnaissance, the attacker quietly learning the shape of our domain. This is the next thing they do with that map. They build the weapon to move on it. The mail gateway stopped an attachment bound for Wealth Management and kept a copy before anyone opened it, dressed up as a quarterly rebalance summary.</>,
    <>On the surface it is a document a client adviser would expect to receive. Underneath, it is a disk image a victim double-clicks to mount, and inside that image is a shortcut that quietly launches a signed Windows tool against a hidden file. Nothing about it looks like a program, which is the whole design. I want it taken apart in a lab, never on someone&apos;s desk, so we learn what it would do without giving it the chance to do it.</>,
    <>If one copy reached the gateway, more are on the way, and the endpoint and mail teams can only block what we can describe to them. So I need this in terms they can act on today. What the file really is, what the shortcut inside it runs, and the fingerprint of the thing it hides.</>,
    <>Replay the saved container in your lab first. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Tell me what it really is, what the shortcut inside it runs, and the fingerprint of the file it hides</>,
    <>Build a rule so the next one is flagged the moment it lands</>,
    <>Give me indicators I can hand to the mail and endpoint teams today</>,
  ],
  scene: { signal: "A rogue attachment, named like a doc", by: "The mail gateway held it" },
  chain: { stages: KILL_CHAIN, at: 1 },
  tactic: { name: "Resource Development", id: "TA0042" },
  eventLabel: "Sysmon 11",
  linePrompt: "file  ",
  columnLabel: "File / shortcut target",
  whoLabel: "Process",
  sealTitle: "contents sealed",
  investigation: "Identify the container, the program its shortcut runs, and the hidden file's hash, from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to take the container apart: what it is, what the shortcut launches, and the file it hides.",
  variants: one(W2),
  flags: [
    flag("f1", "The container", "The attachment is named like a document. What kind of file is it really?", "Read the real extension on the saved file's Event ID 11, and remember what a disk image is.", "A document does not need to be mounted. This one is a disk image a victim double-clicks to open, which is how it slips past the mark of the web. What is that file type?", () => <>Container identified: an <b>ISO</b> image, not a document</>),
    flag("f2", "The launcher", "Inside, the shortcut's target runs which Windows program?", "Read the LNK's target command line in the file event. It names a built-in Windows binary.", "The shortcut looks like the PDF, but its target is a command. Which trusted, signed Windows program is it quietly calling to run the DLL?", () => <>Shortcut launches <b>rundll32.exe</b>, a trusted Windows binary</>),
    flag("f3", "Fingerprint", "What are the first eight characters of the hidden DLL's SHA256 hash?", "Hash the extracted update.dll yourself with Get-FileHash -Algorithm SHA256, then take the first eight characters.", "The decoy PDF is harmless; the payload is the hidden DLL. File-creation events do not carry a hash, so hash the extracted DLL yourself and read the first eight characters of its SHA256. That is the fingerprint mail and endpoints block.", (v) => <>Payload SHA256 begins <b>{v.answers.f3[0]}</b>, ready to block</>),
    flag("f4", "Contents", "How many files does the container hold?", "Count the Event ID 11 rows extracted from the mounted image.", "Count what came out of the image: the shortcut, the hidden payload and what the victim is meant to see. How many is that?", (v) => <>{v.commands.length - 1} files inside: the shortcut, the hidden DLL and the decoy</>),
    flag("f5", "The decoy", "What harmless file is included to open in front of the victim?", "Read the file types extracted from the image. One is meant to be seen.", "Three files come out of the image. Two are the attack. One exists only so the victim sees something expected when they double-click. What type is that decoy?", () => <>A decoy <b>PDF</b> to open in front of the victim</>),
    flag("f6", "The DLL", "What is the name of the hidden DLL the shortcut runs?", "Read the shortcut's target command line, or the hidden file's own event.", "The shortcut's target names the file it runs. Set the decoy aside. Which hidden file does rundll32 actually load?", () => <>Loads the hidden <b>update.dll</b></>),
    flag("f7", "The trick", "Packaging the payload in a disk image defeats which Windows protection?", "What does a mounted image do that a downloaded file does not?", "A file downloaded from the internet carries a warning flag. Files mounted from an image do not inherit it. What is that protection called?", () => <>Mounting bypasses the <b>mark of the web</b></>),
    flag("f8", "Audit event", "Which Sysmon event ID records each extracted file?", "It is the file-creation event you filtered on to open the hunt.", "Sysmon logs every new file under one event ID, the same one you have queried since the start. What is its number?", () => <>Extracted files recorded as Sysmon event 11</>),
    flag("f9", "The function", "The shortcut runs rundll32 against the DLL. Which export does it call?", "Read the end of the shortcut's target command line, after the DLL name.", "rundll32 needs to be told which function in the DLL to run. Read the command line after the comma. What is the export named?", () => <>Calls the DLL&apos;s <b>Start</b> export</>),
    flag("f10", "Tactic", "Which MITRE ATT&CK tactic does building a weapon like this map to?", "Preparing tooling before an attack is one named tactic.", "The attacker has not run anything on a victim yet. They have built the weapon. Assembling tooling and infrastructure sits under one tactic. Which one?", () => <>Maps to Resource Development</>),
  ],
  queries: [
    { t: "08:42", q: "SecurityEvent | where EventID == 11 | where TimeGenerated > ago(4h)" },
    { t: "08:44", q: 'SecurityEvent | where EventID == 11 and EventData has "WealthManagement"' },
    { t: "08:47", q: 'SecurityEvent | where EventID == 11 and EventData has ".lnk" | extend Target = extract(@\'CommandLine">([^<]+)\', 1, EventData) | project TimeGenerated, Target' },
  ],
  rule: {
    name: "Shortcut in a mounted image launching a LOLBin",
    kql: `SecurityEvent
| where EventID == 11
| extend File = extract(@'TargetFilename">([^<]+)', 1, EventData)
| where File endswith ".lnk"
| where EventData has_any ("rundll32", "regsvr32", "mshta", "powershell")
| where EventData has_any (".iso", ".img", ".vhd")`,
  },
  replayAccount: "MailGateway.exe",
  replayMsg: "Saving a new container attachment to the Wealth Management share…",
  lookalike: "IT saving a signed software ISO to the Software share, with no shortcut inside",
  lookalikeSub: "An honest disk image",
  triageIncident: "INC-1081",
  severity: "High",
  msgs: {
    replay: <p>Range has the container the gateway held. Replay it on DC01 so every file it unpacks lands in Sentinel, where you can read it without running it. The contents are sealed on this screen on purpose. What it is and what it would launch are yours to prove.</p>,
    hunt: <p>Everything is in Sentinel. Ten answers in all, from what the attachment really is through to the tactic behind it. Take the container apart one file at a time: pull every file extracted from the image, then read the shortcut&apos;s target and the hidden file&apos;s hash.</p>,
    detect: () => <p>So it is an ISO whose shortcut runs <span className="sm-mono">rundll32.exe update.dll,Start</span>, with a decoy PDF over the top. We only caught it because the gateway held it. Build me a rule that flags the next container-plus-shortcut the moment it lands, without paging us when IT saves a real software image.</p>,
    triage: <><p>Your rule earned its place overnight: a second container, new name, the same shortcut and the same DLL inside, saved again by <strong>MailGateway.exe</strong>. One was a sample. Two, still arriving, is a campaign.</p><p>Work the incident and tell me whether it is the same build.</p></>,
    report: <p>Good work. Mail and endpoints move on this today, so the indicators cannot be close enough. Give me both containers, the DLL hash, the shortcut target, your call on it and how you ruled out an honest software image.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new container with a shortcut inside, and against a real software ISO saved without one.",
  triageChecks: triage("Comment links the container to the first attachment"),
  timelineSeed: () => ({ t: "08:31:12", e: "MailGateway.exe saved Q3_Rebalance_Summary.iso to the Wealth Management share" }),
  burstAt: "08:31",
  clock: ["08:38", "08:39", "08:41", "08:50", "09:00", "09:05", "09:12"],
  checks: (text) => [
    { label: "The container named", ok: text.includes(".iso") || text.includes("rebalance") },
    { label: "DLL hash listed", ok: text.includes("9f2c4a7d") },
    { label: "Incident INC-1081 referenced", ok: text.includes("inc-1081") },
  ],
  summaryPlaceholder: () => "At 08:31, MailGateway.exe saved Q3_Rebalance_Summary.iso to the Wealth Management share. Mounted, it holds a shortcut that runs rundll32 against a hidden DLL (SHA256 9F2C4A7D…)…",
  iocPlaceholder: () => "Q3_Rebalance_Summary.iso, update.dll, 9F2C4A7D…, rundll32.exe",
  containHelp: "Block the DLL hash on mail and endpoints, delete the copies and close as a true positive.",
  gradeFacts: "The container, the shortcut target and the DLL hash match the activity Range generated.",
  coach: coachFor({
    lead: "Marcus",
    question: "what this attachment really is and what it would run, whatever its name says",
    first: "Before you look at any logs, ask what a name can and cannot prove. A document does not need to be mounted. What does it tell you that this one is an image a victim has to open first?",
    why: "Why not just open the file?",
    whyReply: "Because opening it is exactly what the sender wants. Everything you need is in the caught files: what it is, what its shortcut points at, and the payload you fingerprint by hashing it. Which of those can't be changed by renaming?",
    where: "Sysmon on DC01",
    table: "Which event records the extracted files?",
    tableReply: "Sysmon records each new file as Event ID 11, with its path and, for a shortcut, its target in the command line. Query the morning and tell me which fields hold the path and the LNK's target. Event 11 carries no hash, so hash the extracted DLL yourself.",
    countReply: "Count what came out of the mounted image, not every file on the share. The shortcut, the payload and the decoy: how many rows is that?",
    ruleReply: "What is only ever true of this weapon: a shortcut, inside a disk image, whose target is a trusted binary like rundll32? A real software image has none of that.",
    quietReply: "Range will replay a signed software ISO with no shortcut inside. It is a disk image too. Does your rule fire on the image, or only on the shortcut-and-LOLBin combination?",
    actors: "the two containers and the shortcuts inside them",
  }),
  close: {
    contain: "Thank you. The DLL hash is blocked on mail and endpoints, the copies are gone, and the indicators went out with your report.",
    escalate: "Thank you. I've taken the escalation, blocked the hash and passed your note to the mail team.",
    close: "Thank you for the report. A shortcut hidden in a disk image to launch rundll32 is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next container with a shortcut inside is flagged within minutes of landing.",
};

// ---- Week 3 · Delivery: The Rebalance Summary -----------------------------------
// How the Week 2 container reached a desk: HTML smuggling. The victim followed a
// link to a lookalike page that reassembled the ISO in the browser, so the file
// was born on disk from the browser itself rather than downloaded as an
// attachment a filter could stop. The student traces the delivery from the logs.

const w3v = (code: string, account: string, browser: string, domain: string, date: string, hosts: number): CaseVariant => ({
  code,
  account,
  summary: `A link to ${domain} reassembles the container in ${browser}, so it lands on disk without ever being a flagged attachment.`,
  techniques: [
    { id: "T1566.002", name: "Spearphishing link" },
    { id: "T1027.006", name: "HTML smuggling" },
    { id: "T1553.005", name: "Mark-of-the-Web bypass" },
  ],
  commands: [
    `${browser} → ${domain}`,
    "Blob write: Downloads\\Q3_Rebalance_Summary.iso",
    `Zone.Identifier ZoneId=3 · ${domain}`,
    "Mounted: Q3_Rebalance_Summary.iso",
  ],
  answers: {
    f1: [browser, browser.replace(".exe", "")],
    f2: [domain, domain.replace(/[.\-]/g, "")],
    f3: [date, date.replace(/-/g, "")],
    f4: [String(hosts), ["", "one", "two", "three", "four"][hosts] ?? String(hosts)],
    f5: ["iso"],
    f6: ["3", "zoneid3"],
    f7: ["html smuggling", "htmlsmuggling", "smuggling"],
    f8: ["15"],
    f9: ["downloads"],
    f10: ["initial access", "ta0001"],
  },
  answerHint: `${browser} · ${domain} · ${date} · ${hosts} · ISO · 3 · HTML smuggling · 15 · Downloads · Initial Access`,
});

export const CASE_WEEK3: SocCaseDef = {
  incident: "INC-1074",
  title: "The Rebalance Summary",
  kicker: "Phase 2 · SOC Center · Week 3 · Delivery",
  eyebrow: "Week 3 · Delivery · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Marcus took the weapon apart last week, so we already know what the file is. What that leaves open is how it reached anyone, and this morning we got the answer. Sam Whitfield reported a rebalance link that felt off, and the same container Marcus analysed is now sitting in his Downloads.</>,
    <>Here is the part that should bother us. It did not arrive as an email attachment, so the mail filter never saw it. Sam opened a web page, and the page&apos;s own code assembled the file directly in his browser and wrote it to disk. That is how a file we would have blocked on sight walks straight past the one control we trust most.</>,
    <>I cannot tell the web and mail teams what to change until the delivery is nailed down. Where it came from, what wrote it, when it landed, and whether Sam is the only one who got the link or just the first.</>,
    <>Replay the delivery in your lab and find it in Sentinel. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Work out how it got onto disk without the mail filter ever seeing it, from where, and who else got the link</>,
    <>Build a rule that catches the next smuggled file</>,
    <>Give me a delivery finding that tells the web and mail teams exactly what to block</>,
  ],
  scene: { signal: "A file appeared in Sam's Downloads", by: "Sam reported the link" },
  chain: { stages: KILL_CHAIN, at: 2 },
  tactic: { name: "Initial Access", id: "TA0001" },
  eventLabel: "Sysmon 11/15",
  linePrompt: "web   ",
  columnLabel: "Delivery step",
  whoLabel: "Recipient",
  sealTitle: "source and recipient sealed",
  investigation: "Identify the browser that wrote the file, the page that served it, when it landed and how many workstations got it, from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to trace the delivery: what wrote the file, where it came from, and how far it spread.",
  variants: [
    w3v("R-1074-D1", "sam.whitfield", "msedge.exe", "secure-purvex-docs.com", "2026-11-03", 2),
    w3v("R-1074-D2", "d.meyer", "chrome.exe", "purvex-wealth-portal.com", "2026-11-04", 3),
    w3v("R-1074-D3", "l.novak", "firefox.exe", "rebalance-reports.net", "2026-11-05", 2),
  ],
  flags: [
    flag("f1", "The writer", "Which process wrote the container to disk?", "Filter Sysmon file creation (Event ID 11) for the .iso and read the Image that created it.", "A mailed attachment is written by the mail client. This file was built in the browser from the page's own script, which is what makes smuggling slip past filters. Which process created it?", (v) => <>Written by <b>{v.answers.f1[0]}</b>, the browser itself</>),
    flag("f2", "The source", "Which domain served the page that built the file?", "Sysmon 15 records the Zone.Identifier stream, with the host the file came from.", "The mark of the web remembers where a file came from. Read that domain slowly, letter by letter. Is it the firm's, or one dressed up to look like it?", (v) => <>Served from <b>{v.answers.f2[0]}</b>, a lookalike</>),
    flag("f3", "Landed", "On what date (yyyy-mm-dd) did it land?", "Read TimeGenerated on the file's first creation event.", "Which column holds the time? Take the date from the first time the container appears on disk.", (v) => <>Landed <b>{v.answers.f3[0]}</b></>),
    flag("f4", "Scope", "How many workstations had the file written?", "Count the distinct Computer values on the .iso's Event ID 11 across the fleet.", "One report, or a campaign? Count the different machines the container was written to, not the number of events.", (v) => <>Written on {v.answers.f4[0]} {Number(v.answers.f4[0]) === 1 ? "workstation" : "workstations"} so far</>),
    flag("f5", "The file", "What kind of file did the page build on disk?", "Read the extension on the file the browser wrote.", "A rebalance summary sounds like a document, but the page assembled something you have met before: a disk image a victim mounts. What file type is it?", () => <>Built an <b>ISO</b> image on disk</>),
    flag("f6", "Mark of the web", "What ZoneId does the Zone.Identifier stream record for a file from the internet?", "Read the ZoneId value on the Sysmon 15 stream.", "The mark of the web stores a zone number. Internet files get one particular value. Read it on the stream. What number is it?", () => <>Tagged <b>ZoneId=3</b>, straight from the internet</>),
    flag("f7", "The technique", "What is this delivery technique, where the page's own script rebuilds the file in the browser, called?", "The file arrived with no attachment for the filter to scan. How?", "There was no attachment. The page carried the file as data and the browser's script wrote it out. That named technique is how it dodged the mail filter. What is it called?", () => <>Delivered by <b>HTML smuggling</b></>),
    flag("f8", "Zone event", "Which Sysmon event ID records the Zone.Identifier stream?", "It is the second event you queried alongside file creation.", "File creation is one event. The mark-of-the-web stream is recorded under its own event ID, the other one in your opening query. What is its number?", () => <>Source recorded in Sysmon event 15</>),
    flag("f9", "Where it landed", "Into which folder did the browser write the file?", "Read the folder on the file-creation event's path.", "Read the path the browser wrote to. It is the ordinary place a browser saves things. Which folder?", () => <>Written to <b>Downloads</b></>),
    flag("f10", "Tactic", "Which MITRE ATT&CK tactic does getting a file onto a victim's machine map to?", "The first foothold on a target is one named tactic.", "This is the attacker's way in, the first file to land on a real victim. Getting that foothold sits under one tactic. Which one?", () => <>Maps to Initial Access</>),
  ],
  queries: [
    { t: "09:22", q: 'SecurityEvent | where EventID in (11, 15) | where EventData has ".iso"' },
    { t: "09:25", q: 'SecurityEvent | where EventID == 15 | extend Url = extract(@"HostUrl=(\\S+)", 1, EventData)' },
    { t: "09:28", q: 'SecurityEvent | where EventID == 11 and EventData has ".iso" | summarize dcount(Computer)' },
  ],
  rule: {
    name: "Disk image written by a browser",
    kql: `SecurityEvent
| where EventID == 11
| extend File = extract(@'TargetFilename">([^<]+)', 1, EventData)
| extend Writer = extract(@'Image">([^<]+)', 1, EventData)
| where File matches regex @"\\.(iso|img|vhd)$"
| where Writer has_any ("msedge.exe", "chrome.exe", "firefox.exe")`,
  },
  replayAccount: "k.obrien",
  replayMsg: "Delivering a new smuggled container to k.obrien…",
  lookalike: "a staff member downloading the firm's real fee-schedule PDF from the intranet, carrying the intranet zone",
  lookalikeSub: "An honest intranet download",
  triageIncident: "INC-1082",
  severity: "High",
  msgs: {
    replay: <p>Range has the delivery as Sam&apos;s machine saw it. Replay it on DC01 so every step lands in Sentinel. The source and the recipient are sealed. A delivery finding lives or dies on those two, so you find them rather than read them off me.</p>,
    hunt: <p>Everything is in Sentinel. Ten answers in all, from what wrote the file through to the tactic it opens. Trace the delivery from the disk back to the page.</p>,
    detect: (v) => <p>So the browser built it from a page on <strong>{v.answers.f2[0]}</strong>, one dressed to look like ours, with no attachment for the filter to catch. Build me a rule that flags a disk image written straight by a browser, without paging us when someone downloads a real PDF from the intranet.</p>,
    triage: <><p>Your rule already caught the next one: the same smuggled container, this time dropped on <strong>k.obrien</strong>. One link was a test. Two is the team being worked through an inbox at a time.</p><p>Work the incident and tell me whether the same page served both.</p></>,
    report: <p>Good triage. The web and mail teams block on your word here, so be exact about what. Give me both recipients, the page that served it, when each one landed, your decision and how you ruled out an ordinary intranet download.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new smuggled container from a different page, and against an honest PDF downloaded from the intranet.",
  triageChecks: triage("Comment links the delivery to Sam's report"),
  timelineSeed: (v) => ({ t: "09:04:12", e: `The container was written to ${v.account}'s Downloads by the browser` }),
  burstAt: "09:04",
  clock: ["09:18", "09:19", "09:21", "09:30", "09:40", "09:45", "09:52"],
  checks: (text, v) => [
    { label: "Both recipients identified", ok: text.includes(v.account.split(".")[1]) && text.includes("obrien") },
    { label: "Source domain named", ok: text.includes(v.answers.f2[0].toLowerCase()) },
    { label: "Incident INC-1082 referenced", ok: text.includes("inc-1082") },
  ],
  summaryPlaceholder: (v) => `On ${v.answers.f3[0]}, ${v.account} followed a link to ${v.answers.f2[0]}, and the browser wrote Q3_Rebalance_Summary.iso straight to disk with no attachment for the filter to see…`,
  iocPlaceholder: (v) => `${v.answers.f2[0]}, Q3_Rebalance_Summary.iso, ${v.account}, k.obrien`,
  containHelp: "Block the source domain, remove every copy and close as a true positive.",
  gradeFacts: "Both recipients, the source domain and the delivery match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "how the container reached the firm without the filter seeing it",
    first: "Before you query anything, map where a delivered file leaves a trace: what wrote it, where Windows thinks it came from, and how many places it landed. Which do you trust most?",
    why: "What is HTML smuggling?",
    whyReply: "Instead of attaching the file, the attacker sends a link to a page whose own script rebuilds the file in the browser and saves it. There is no attachment to scan, and the browser is what writes it to disk. What process, then, would you expect on the file's creation event?",
    where: "Sysmon on DC01",
    huntNudge: "Start with the container on disk, then follow it: what created it, its mark of the web, and every machine that has it.",
    table: "Which events show the file and its source?",
    tableReply: "Event ID 11 is the file being created, with the process that made it; Event ID 15 is the Zone.Identifier stream, with the host it came from. Query both for the .iso and tell me what each adds.",
    countReply: "Scope is about machines, not events. Count the distinct computers the container was written to.",
    ruleReply: "What is only true of smuggling: a disk image, written straight to disk, by a browser? A real download of a PDF is none of those together.",
    quietReply: "Range will replay a real PDF downloaded from the intranet. It has a mark of the web too, but which zone, and is it an image written by a browser?",
    actors: "the two recipients and the two deliveries",
  }),
  close: {
    contain: "Thank you. The domain is blocked, every copy is gone and the web team has your change list.",
    escalate: "Thank you. I've taken the escalation, blocked the domain and passed your note to the web team.",
    close: "Thank you for the finding. A disk image smuggled in through the browser is never an honest download, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next smuggled container is flagged when the browser writes it.",
};

// ---- Week 4 · Exploitation: When the Shortcut Ran -------------------------------
// The victim opened the container and double-clicked the shortcut. rundll32 ran
// the hidden DLL, which launched an encoded PowerShell command that pulled the
// next stage from the internet. The whole chain is in process-creation telemetry:
// explorer -> rundll32 -> powershell -enc -> a download. The student reads it.

const w4v = (code: string, account: string, ip: string, stage: string): CaseVariant => ({
  code,
  account,
  summary: `${account} opens the shortcut: rundll32 runs the DLL, which starts an encoded PowerShell that downloads ${stage} from ${ip}.`,
  techniques: [
    { id: "T1204.002", name: "User execution: malicious file" },
    { id: "T1218.011", name: "Rundll32" },
    { id: "T1059.001", name: "PowerShell" },
    { id: "T1105", name: "Ingress tool transfer" },
  ],
  commands: [
    "explorer.exe → rundll32.exe update.dll,Start",
    "rundll32.exe → powershell.exe -enc <base64>",
    `powershell.exe → GET http://${ip}/${stage}`,
    `${stage} written to %TEMP%`,
  ],
  answers: {
    f1: [account, account.replace(/\./g, "")],
    f2: ["powershell.exe", "powershell"],
    f3: [ip, ip.replace(/\./g, "")],
    f4: [stage, stage.replace(/\./g, "")],
    f5: ["explorer.exe", "explorer"],
    f6: ["update.dll", "updatedll"],
    f7: ["-enc", "enc", "encodedcommand", "-encodedcommand"],
    f8: ["%temp%", "temp"],
    f9: ["1"],
    f10: ["execution", "ta0002"],
  },
  answerHint: `${account} · powershell.exe · ${ip} · ${stage} · explorer.exe · update.dll · -enc · %TEMP% · 1 · Execution`,
});

export const CASE_WEEK4: SocCaseDef = {
  incident: "INC-1072",
  title: "When the Shortcut Ran",
  kicker: "Phase 2 · SOC Center · Week 4 · Exploitation",
  eyebrow: "Week 4 · Exploitation · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Remember the disk image that landed in Sam Whitfield&apos;s Downloads last week, the one dressed up as a portfolio rebalance summary and written straight to disk by the web page so the mail filter never saw it. This morning Sam double-clicked it. The image mounted like a CD, and a shortcut tucked inside it ran the moment it opened. That is the whole trick of hiding malware in a disk image. The real thing sits behind a file the user believes is a document.</>,
    <>The shortcut did not run anything that looks hostile at a glance. It called rundll32, a signed Windows tool that ships on every machine, and fed it a small DLL that quietly started an encoded PowerShell command. That command reached out to the internet and pulled a second file down onto DC01. So one finance user opening one attachment has turned into unknown code running on a domain controller, with a fresh payload already sitting on disk, and I do not yet know what that payload is built to do.</>,
    <>That downloaded file is the next stage, and it has not woken up yet. I would rather we read the whole chain now than explain to the CISO later why we watched it arrive and stayed quiet. I am briefing upstairs this afternoon, so I need the plain-terms version of all of it, meaning what Sam actually opened, what ran when he opened it, where it called out, and what it left behind.</>,
    <>Replay the execution in your lab and read it back in Sentinel. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Walk me through the chain in order, from the double-click to the file it pulled down, in terms I can put in front of the CISO</>,
    <>Build a rule that catches a trusted binary launching an encoded PowerShell</>,
    <>Send me an exploitation finding with the host to block and the download to hunt for everywhere else</>,
  ],
  scene: { signal: "The shortcut inside the container ran", by: "Process telemetry caught the chain" },
  chain: { stages: KILL_CHAIN, at: 3 },
  tactic: { name: "Execution", id: "TA0002" },
  eventLabel: "Sysmon 1",
  linePrompt: "proc  ",
  columnLabel: "Process · command line",
  whoLabel: "Account",
  sealTitle: "account and chain sealed",
  investigation: "Identify who ran it, what rundll32 started, the host it downloaded from and the file it fetched, from your own Sentinel logs.",
  huntGoal: "Use your own Sentinel logs to follow the chain from the shortcut to the downloaded next stage.",
  variants: [
    w4v("R-1072-E1", "sam.whitfield", "185.244.25.17", "msupdate.exe"),
    w4v("R-1072-E2", "d.meyer", "91.223.14.9", "wuaupdate.exe"),
    w4v("R-1072-E3", "l.novak", "45.133.1.22", "officehub.exe"),
  ],
  flags: [
    flag("f1", "Actor", "Which account ran the shortcut's chain?", "Filter Sysmon process creation (Event ID 1) to the rundll32 and powershell events and read the user.", "The chain runs as whoever double-clicked. Which column names the account on those process events?", (v) => <>Ran as <b>{v.account}</b></>),
    flag("f2", "The launcher", "rundll32 started which program?", "Read the child process whose ParentImage is rundll32.exe.", "rundll32 is signed and trusted, which is the point: it launders the next step. Which scripting program did it start?", () => <>rundll32 launched <b>powershell.exe</b></>),
    flag("f3", "Reaches out", "Which host did the PowerShell download from?", "Decode the -enc command, or read the network connection (Event ID 3) from powershell.exe.", "The encoded command hides a download. Decode the base64, or follow powershell's own network connection. Which address does it reach?", (v) => <>Downloads from <b>{v.answers.f3[0]}</b></>),
    flag("f4", "The payload", "What is the downloaded next-stage file called?", "Read the URL in the decoded command, or the file written to %TEMP% just after.", "The download lands as a file. Read the end of the URL, or the file created right after the connection. What is it named?", (v) => <>Pulled down <b>{v.answers.f4[0]}</b></>),
    flag("f5", "The trigger", "Which process started rundll32 when the shortcut was opened?", "Read the ParentImage on the rundll32 process event.", "A double-click is handled by the shell. Which everyday Windows process is the parent of rundll32 here, the one a user clicks from?", () => <>Kicked off by <b>explorer.exe</b>, the double-click</>),
    flag("f6", "The DLL", "Which DLL did rundll32 load to start the chain?", "Read rundll32's own command line on its process event.", "rundll32 is harmless until you see what it loads. Read its command line. Which DLL does it run?", () => <>rundll32 loaded <b>update.dll</b></>),
    flag("f7", "Hidden command", "Which PowerShell switch was used to hide the command as base64?", "Read powershell's command line. The switch sits before the encoded blob.", "The PowerShell command is not readable because it is encoded. Which switch tells PowerShell to run a base64 command? Read it on the command line.", () => <>Run with <b>-enc</b>, a base64 command</>),
    flag("f8", "Drop location", "Into which folder was the next stage written?", "Read the path of the file created right after the download.", "The download has to land somewhere. Read the path of the file written just after the connection. Which folder is it, the one malware favours because any user can write to it?", () => <>Dropped into <b>%TEMP%</b></>),
    flag("f9", "Audit event", "Which Sysmon event ID records each process starting?", "It is the process-creation event you filtered on to open the hunt.", "Every link in this chain is a new process, each one logged under a single event ID you have queried from the start. What is its number?", () => <>Chain recorded as Sysmon event 1</>),
    flag("f10", "Tactic", "Which MITRE ATT&CK tactic does running the payload map to?", "Getting code to actually run on the host is one named tactic.", "The weapon was built and delivered in earlier cases. Here it finally runs. Code running on the host sits under one tactic. Which one?", () => <>Maps to Execution</>),
  ],
  queries: [
    { t: "11:02", q: "SecurityEvent | where EventID == 1 | where TimeGenerated > ago(1h)" },
    { t: "11:05", q: 'SecurityEvent | where EventID == 1 and EventData has "rundll32.exe"' },
    { t: "11:08", q: 'SecurityEvent | where EventID == 1 and EventData has "powershell" and EventData has "-enc"' },
  ],
  rule: {
    name: "Trusted binary launching encoded PowerShell",
    kql: `SecurityEvent
| where EventID == 1
| extend Parent = extract(@'ParentImage">([^<]+)', 1, EventData)
| extend Cmd = extract(@'CommandLine">([^<]+)', 1, EventData)
| where Parent has_any ("rundll32.exe", "regsvr32.exe", "mshta.exe")
| where Cmd has "powershell" and Cmd has_any ("-enc", "-EncodedCommand")`,
  },
  replayAccount: "k.obrien",
  replayMsg: "Replaying the shortcut chain on DC01 as k.obrien…",
  lookalike: "an administrator running a signed, named PowerShell maintenance script, started by the task scheduler",
  lookalikeSub: "An honest script",
  triageIncident: "INC-1083",
  severity: "High",
  msgs: {
    replay: <p>Range has the chain exactly as it ran when the shortcut was opened. Replay it on DC01 so every process in it lands in Sentinel. The account and the steps are off this screen. Reading a chain back from the telemetry is the whole skill here, so it is yours to do.</p>,
    hunt: <p>Everything is in Sentinel. Ten answers in all, from who ran it through to the tactic it lands on. Walk the chain from the double-click to the download.</p>,
    detect: (v) => <p>So the shortcut ran rundll32, which started an encoded PowerShell that pulled <span className="sm-mono">{v.answers.f4[0]}</span> from {v.answers.f3[0]}. A trusted binary launching encoded PowerShell is the tell. Build me a rule for that, without paging us when an admin runs a signed, named script.</p>,
    triage: <><p>Your rule caught the same chain on a second machine, run by <strong>k.obrien</strong>. The download is on two hosts now, both reaching out or about to. Treat every hit as live from here.</p><p>Work the incident and tell me whether it is one operator on both.</p></>,
    report: <p>Good triage. The next-stage file is already on disk on both machines, so there is no room to be vague. Give me both accounts, the host it reached, what it pulled down, your decision and how you ruled out an admin&apos;s own script.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new run of the chain, and against a signed admin script started by the scheduler.",
  triageChecks: triage("Comment links the execution to the opened container"),
  timelineSeed: (v) => ({ t: "11:00:12", e: `${v.account} opened the shortcut, and rundll32 started powershell` }),
  burstAt: "11:00",
  clock: ["11:00", "11:01", "11:03", "11:12", "11:22", "11:27", "11:34"],
  checks: (text, v) => [
    { label: "Both accounts identified", ok: text.includes(v.account.split(".")[1]) && text.includes("obrien") },
    { label: "Download host and payload named", ok: text.includes(v.answers.f3[0]) && text.includes(v.answers.f4[0].replace(".exe", "")) },
    { label: "Incident INC-1083 referenced", ok: text.includes("inc-1083") },
  ],
  summaryPlaceholder: (v) => `At 11:00, ${v.account} opened the shortcut: rundll32 ran update.dll, which started an encoded PowerShell that downloaded ${v.answers.f4[0]} from ${v.answers.f3[0]}…`,
  iocPlaceholder: (v) => `${v.account}, ${v.answers.f3[0]}, ${v.answers.f4[0]}, rundll32.exe`,
  containHelp: "Isolate both machines, block the download host and close as a true positive.",
  gradeFacts: "Both accounts, the download host and the next-stage file match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "what the shortcut actually ran and what it brought down",
    first: "Before you query anything, picture the chain a double-click makes: something starts the shortcut, the shortcut's target starts, and that starts the next thing. Which of those would leave a process event?",
    why: "Why would an attacker use rundll32 and PowerShell?",
    whyReply: "Both are trusted, signed Windows programs, so running through them looks less out of place than a strange new .exe. The giveaway is the combination and the encoded command. What would you search for to find that pairing?",
    where: "Sysmon on DC01",
    huntNudge: "Start with the whole process tree, then walk it: what started rundll32, what rundll32 started, and what that reached out to.",
    table: "Which event is a process starting?",
    tableReply: "Sysmon records each new process as Event ID 1, with its parent and full command line. Query the last hour and tell me which fields hold the parent, the command line and the user.",
    countReply: "Follow the chain by parent and child, not by counting. Which process has rundll32 as its parent, and what is on its command line?",
    ruleReply: "What is almost never legitimate: rundll32 or mshta starting PowerShell with an encoded command? Name the two parts your query checks together.",
    quietReply: "Range will replay a signed admin script started by the scheduler. It is PowerShell too. What is different: its parent, and whether its command is encoded or named?",
    actors: "the two accounts and the chain each ran",
  }),
  close: {
    contain: "Thank you. Both machines are isolated, the download host is blocked and your finding is filed.",
    escalate: "Thank you. I've taken the escalation, isolated both machines and passed your note to incident response.",
    close: "Thank you for the finding. A trusted binary launching encoded PowerShell to pull a file is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next run of the chain pages us within minutes.",
};

// ---- Week 5 · Installation: Still There Tomorrow --------------------------------
// The downloaded stage makes sure it survives a reboot, three ways at once: a
// registry Run key, an installed service and a scheduled task, all pointing at
// the same payload dropped under the user's profile. Redundant persistence is
// what a real intruder does; the student finds all three and the file behind them.

const w5v = (code: string, account: string, runkey: string, service: string, payload: string, folder: string): CaseVariant => ({
  code,
  account,
  summary: `${payload} is dropped under ${folder} and wired to start three ways: a Run key (${runkey}), a service (${service}) and a scheduled task.`,
  techniques: [
    { id: "T1547.001", name: "Registry Run key" },
    { id: "T1543.003", name: "Windows service" },
    { id: "T1053.005", name: "Scheduled task" },
  ],
  commands: [
    `Reg set: ...\\CurrentVersion\\Run\\${runkey}`,
    `Service installed: ${service}  (4697)`,
    `Task created: ${service}Refresh  (4698)`,
    `All three → ${folder}\\${payload}`,
  ],
  answers: {
    f1: [runkey, runkey.toLowerCase()],
    f2: ["3", "three"],
    f3: [service, service.toLowerCase()],
    f4: [payload, payload.replace(/\./g, "")],
    f5: [`${service}Refresh`, `${service}refresh`.toLowerCase()],
    f6: ["4697"],
    f7: ["4698"],
    f8: ["appdata", "%appdata%", "user profile", "profile"],
    f9: ["13"],
    f10: ["persistence", "ta0003"],
  },
  answerHint: `${runkey} · 3 · ${service} · ${payload} · ${service}Refresh · 4697 · 4698 · AppData · 13 · Persistence`,
});

export const CASE_WEEK5: SocCaseDef = {
  incident: "INC-1070",
  title: "Still There Tomorrow",
  kicker: "Phase 2 · SOC Center · Week 5 · Installation",
  eyebrow: "Week 5 · Installation · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>The file Sam&apos;s shortcut pulled down last week did not run once and disappear. It settled in. Before it did anything noisy it made sure it would survive a reboot, because an intruder who has to break in again every morning is an intruder who gets caught.</>,
    <>It has wired itself to restart in more than one place, and that is deliberate. A startup entry under the user, a service, a scheduled task, each one pointing back at the same downloaded file. The reason it matters is plain. If we find two of the three, wipe the machine and call it clean, the third quietly brings the whole thing back by morning, and all we have taught them is to hide the next one better.</>,
    <>So I do not want most of the ways back in. I want every one of them, listed together, so that when the machine is cleaned there is nothing left behind to reopen the door.</>,
    <>Replay what it did in your lab and work it in Sentinel. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Find every way it set itself to restart, and the file they all point at</>,
    <>Build a rule that catches this kind of autostart from a user profile</>,
    <>Send me an Installation finding with all of it listed so nothing gets left behind at clean-up</>,
  ],
  scene: { signal: "The stage wired itself to restart", by: "Autostart changes surfaced" },
  chain: { stages: KILL_CHAIN, at: 4 },
  tactic: { name: "Persistence", id: "TA0003" },
  eventLabel: "Security / Sysmon",
  linePrompt: "event ",
  columnLabel: "Persistence mechanism",
  whoLabel: "Account",
  sealTitle: "account and mechanisms sealed",
  investigation: "Identify the Run key, the service, the scheduled task and the file they share, from your own logs.",
  huntGoal: "Use your own Sentinel logs to find every way the stage set itself to restart, and the payload behind them.",
  variants: [
    w5v("R-1070-I1", "sam.whitfield", "OneDriveSync", "EdgeSyncSvc", "msupdate.exe", "%APPDATA%\\Microsoft\\Edge"),
    w5v("R-1070-I2", "d.meyer", "TeamsUpdater", "WinTelemetrySvc", "wuaupdate.exe", "%APPDATA%\\Microsoft\\Teams"),
    w5v("R-1070-I3", "l.novak", "AdobeARMHelper", "AdobeUpdateSvc", "officehub.exe", "%APPDATA%\\Adobe"),
  ],
  flags: [
    flag("f1", "The Run key", "What name did the attacker's Run key use to look legitimate?", "Sysmon registry events (Event ID 13) under ...\\CurrentVersion\\Run show the value name.", "The Run key is named to blend in with real updaters. Read the value name set under the Run key. Which one does not match any software actually installed?", (v) => <>Run key <b>{v.answers.f1[0]}</b> added</>),
    flag("f2", "How many", "How many separate autostart mechanisms did they plant?", "Look for a Run key (Sysmon 13), a service (Security 4697) and a scheduled task (Security 4698) that all point at the same file.", "Finding one and stopping is the mistake. How many different ways to restart point at the same payload? Count the kinds, not the events.", () => <>Three mechanisms, all redundant</>),
    flag("f3", "The service", "Which service did they install?", "Security Event ID 4697 records a service install, with its name and binary path.", "A service install has its own event. Which service name appears that you would not expect on this machine, pointing at a file under a user profile?", (v) => <>Service <b>{v.answers.f3[0]}</b> installed</>),
    flag("f4", "The payload", "All three point at the same file. What is it called?", "Read the binary path on the service, the Run key value, or the task action. They share one file.", "The three mechanisms are just ways to start one thing. Read the path each points at. What is the file at the end of it?", (v) => <>All three start <b>{v.answers.f4[0]}</b></>),
    flag("f5", "The task", "What is the name of the scheduled task they created?", "Security Event ID 4698 records a task being created, with its name.", "The third mechanism is a scheduled task, named to sit beside the service. Read the task-created event. What is it called?", (v) => <>Scheduled task <b>{v.answers.f5[0]}</b> created</>),
    flag("f6", "Service event", "Which Security event ID records a new service being installed?", "It is one of the two Security events you queried for persistence.", "A service install has its own Security event, the one you opened the hunt with alongside the task event. What is its number?", () => <>Service install recorded as event 4697</>),
    flag("f7", "Task event", "Which Security event ID records a scheduled task being created?", "It is the other Security event you queried for persistence.", "The scheduled task is logged under its own Security event, the companion to the service-install one. What is its number?", () => <>Task creation recorded as event 4698</>),
    flag("f8", "Where it lives", "Honest software starts from Program Files. Where does this payload run from instead?", "Read the folder in the path each mechanism points at.", "Read the path the mechanisms share. A real updater lives in Program Files. This one hides somewhere any user can write to, under their own profile. Which location?", () => <>Runs from the user&apos;s <b>AppData</b>, not Program Files</>),
    flag("f9", "Registry event", "Which Sysmon event ID records the Run key being set?", "It is the registry-value event you used to find the Run key.", "The Run key is a registry value, logged by Sysmon under one event ID. It is how you found the key in the first place. What is its number?", () => <>Run key set recorded as Sysmon event 13</>),
    flag("f10", "Tactic", "Which MITRE ATT&CK tactic does surviving a reboot map to?", "Making sure you keep your foothold after a restart is one named tactic.", "All three mechanisms exist for one reason: to be here after the machine restarts. Keeping a foothold across reboots sits under one tactic. Which one?", () => <>Maps to Persistence</>),
  ],
  queries: [
    { t: "10:04", q: "SecurityEvent | where EventID in (4697, 4698) | where TimeGenerated > ago(24h)" },
    { t: "10:07", q: 'SecurityEvent | where EventID == 13 and EventData has "CurrentVersion\\\\Run"' },
    { t: "10:10", q: "SecurityEvent | where EventID == 4697 | project TimeGenerated, SubjectUserName, Computer" },
  ],
  rule: {
    name: "Autostart pointing into a user profile",
    kql: `union
  (SecurityEvent | where EventID == 4697 | extend Path = extract(@'ServiceFileName">([^<]+)', 1, EventData)),
  (SecurityEvent | where EventID == 13 and EventData has @"CurrentVersion\Run" | extend Path = extract(@'Details">([^<]+)', 1, EventData))
| where Path has_any (@"\\AppData\\", @"\\Users\\Public\\", @"\\ProgramData\\")
| project TimeGenerated, EventID, Path, Computer`,
  },
  replayAccount: "k.obrien",
  replayMsg: "Replaying the persistence on DC01 under k.obrien's profile…",
  lookalike: "a real software updater that registers its own Run key and service, pointing at a signed binary in Program Files",
  lookalikeSub: "An honest updater",
  triageIncident: "INC-1085",
  severity: "Critical",
  msgs: {
    replay: <p>Range has every change the stage made to survive a restart. Replay it on DC01 so all of them land in Sentinel. The names are sealed. Finding all of them, not just the first that surfaces, is the point of this one, so I am leaving them to you.</p>,
    hunt: <p>Everything is in Sentinel. Ten answers in all, from the Run key name through to the tactic behind it. Find every way back, not just the first.</p>,
    detect: (v) => <p>So it set itself to restart three ways: a Run key, the service <strong>{v.answers.f3[0]}</strong> and a task, all starting <span className="sm-mono">{v.answers.f4[0]}</span> from a user profile. Build me a rule for autostarts that point into a profile, without paging us when a real updater registers in Program Files.</p>,
    triage: <><p>Your rule caught the same three-way persistence under <strong>k.obrien</strong>&apos;s profile. This is not one machine getting unlucky. The same stage is dug in on two the same deliberate way.</p><p>Work the incident and tell me whether one hand set up both.</p></>,
    report: <p>Good triage. Clean-up has to pull all of it at once or we do this again next week. Give me both machines, all three mechanisms, the file they point at, your decision and how you ruled out a real updater registering itself.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against the same persistence on a new machine, and against a real updater that registers in Program Files.",
  triageChecks: triage("Comment links the persistence to the downloaded stage"),
  timelineSeed: (v) => ({ t: "10:00:12", e: `${v.account}: ${v.answers.f4[0]} wired to start three ways` }),
  burstAt: "10:00",
  clock: ["10:00", "10:01", "10:03", "10:12", "10:22", "10:27", "10:34"],
  checks: (text, v) => [
    { label: "Both machines or accounts identified", ok: text.includes(v.account.split(".")[1]) && text.includes("obrien") },
    { label: "Service and payload named", ok: text.includes(v.answers.f3[0].toLowerCase()) && text.includes(v.answers.f4[0].replace(".exe", "")) },
    { label: "Incident INC-1085 referenced", ok: text.includes("inc-1085") },
  ],
  summaryPlaceholder: (v) => `Under ${v.account}'s profile, ${v.answers.f4[0]} was set to restart three ways: the Run key ${v.answers.f1[0]}, the service ${v.answers.f3[0]} and a scheduled task…`,
  iocPlaceholder: (v) => `${v.answers.f4[0]}, ${v.answers.f1[0]}, ${v.answers.f3[0]}, ${v.account}`,
  containHelp: "Remove all three mechanisms, delete the payload on both machines and close as a true positive.",
  gradeFacts: "All three mechanisms, the payload and the machine match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "every way the stage set itself to come back, not just the first",
    first: "Before you query anything, list the ways a program can start on its own: a Run key, a service, a scheduled task. A careful intruder uses more than one. How many will you go looking for?",
    why: "Why not just delete the first one I find?",
    whyReply: "Because if it has three ways back and you remove one, it returns after the next reboot and you have tipped them off for nothing. What do all the mechanisms have in common that lets you be sure you found them all?",
    where: "the Security log and Sysmon on DC01",
    huntNudge: "Start with each kind of autostart, then tie them together by the one file they share.",
    table: "Which events record these mechanisms?",
    tableReply: "4697 is a service install, 4698 a scheduled task, Sysmon 13 a registry value set. Query all three and tell me which field holds the path each one points at.",
    countReply: "Count the kinds of autostart that point at the same payload, not the number of events. How many different mechanisms share that one file?",
    ruleReply: "What does real software almost never do that this does: start itself from a file under a user profile instead of Program Files? Which field would your rule read?",
    quietReply: "Range will replay a genuine updater that registers a Run key and a service. Where does its binary live, and how is that different from this one?",
    actors: "the two machines and the mechanisms planted on each",
  }),
  close: {
    contain: "Thank you. All three mechanisms are gone on both machines, the payload is deleted and your finding is filed.",
    escalate: "Thank you. I've taken the escalation, removed the persistence and passed your note to incident response.",
    close: "Thank you for the finding. A payload wired to restart three ways from a user profile is never benign, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next profile-based autostart pages us.",
};

// ---- Week 6 · Command and Control: The Quiet Channel ----------------------------
// The persisted payload calls home, but not on a clean fixed timer: it beacons
// with jitter so no two gaps match, and when its web channel is blocked it falls
// back to tunnelling over DNS. The student measures the beacon despite the jitter
// and spots the fallback that a simple "same interval" rule would miss.

const w6v = (code: string, proc: string, domain: string, port: string, mins: string, dns: string): CaseVariant => ({
  code,
  account: proc,
  summary: `${proc} beacons to ${domain}:${port} roughly every ${mins} minutes with jitter, and tunnels over DNS to ${dns} when the web channel is blocked.`,
  techniques: [
    { id: "T1071.001", name: "Web protocols" },
    { id: "T1571", name: "Non-standard port" },
    { id: "T1071.004", name: "DNS" },
    { id: "T1008", name: "Fallback channels" },
  ],
  commands: [
    `→ ${domain}:${port}`,
    `→ ${domain}:${port}   (gap not identical)`,
    `→ ${domain}:${port}`,
    `web blocked → DNS TXT ${dns}`,
    `DNS TXT ${dns}   (repeating)`,
  ],
  answers: {
    f1: [domain, domain.replace(/[.\-]/g, "")],
    f2: [port],
    f3: [mins, ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][Number(mins)] ?? mins],
    f4: [dns, dns.replace(/[.\-]/g, "")],
    f5: [proc, proc.replace(/\./g, "")],
    f6: ["jitter"],
    f7: ["txt"],
    f8: ["3"],
    f9: ["22"],
    f10: ["command and control", "ta0011", "c2"],
  },
  answerHint: `${domain} · ${port} · ${mins} · ${dns} · ${proc} · jitter · TXT · 3 · 22 · Command and Control`,
});

export const CASE_WEEK6: SocCaseDef = {
  incident: "INC-1075",
  title: "The Quiet Channel",
  kicker: "Phase 2 · SOC Center · Week 6 · Command and Control",
  eyebrow: "Week 6 · Command and Control · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Now we know what all that persistence was protecting. The payload that dug in last week has started calling out, quietly and on a clock, waiting to be told what to do next. This is the operator reaching back in to steer it.</>,
    <>It is built not to be noticed. The calls go out on a schedule, but the gaps between them are deliberately uneven, so a simple fixed-interval rule never sees the rhythm. And if we block the obvious channel, it does not give up. It hides its traffic inside ordinary DNS lookups and keeps talking. Pull the plug too early and we close one door, learn nothing, and hand them the quiet way out.</>,
    <>So I want the channel measured before we touch it. Where it calls, on what port, how often underneath the jitter, and the fallback it runs to when the main line goes down. Then we cut both at once.</>,
    <>Replay a day of its traffic in your lab and work it in Sentinel. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Tell me where it calls, on what port, how often even though the timing wanders, and how it gets out when we block the obvious way</>,
    <>Build a rule that catches a beacon through the jitter</>,
    <>Send me a Command and Control finding with both channels named and the line cut</>,
  ],
  scene: { signal: "The payload started calling out", by: "Outbound traffic was flagged" },
  chain: { stages: KILL_CHAIN, at: 5 },
  tactic: { name: "Command and Control", id: "TA0011" },
  eventLabel: "Sysmon 3/22",
  linePrompt: "conn  ",
  columnLabel: "Destination",
  whoLabel: "Process",
  sealTitle: "destination sealed",
  investigation: "Identify the beacon's destination, its port, its rough interval and the DNS fallback, from your own logs.",
  huntGoal: "Use your own Sentinel logs to measure the channel through the jitter and find the fallback it takes when blocked.",
  variants: [
    w6v("R-1075-C1", "msupdate.exe", "cdn-sync.net", "8443", "10", "dns.cdn-sync.net"),
    w6v("R-1075-C2", "wuaupdate.exe", "azure-edge.io", "2096", "7", "t.azure-edge.io"),
    w6v("R-1075-C3", "officehub.exe", "telemetry-hub.co", "8080", "12", "q.telemetry-hub.co"),
  ],
  flags: [
    flag("f1", "Destination", "Which address does it beacon to?", "Filter Sysmon network connections (Event ID 3) to the payload process and read DestinationIp or the host.", "Every outbound connection is an Event ID 3. Filter to the payload's process. Which address outside the firm does it keep returning to?", (v) => <>Beacons to <b>{v.answers.f1[0]}</b></>),
    flag("f2", "Port", "On which port?", "Read DestinationPort on those connections.", "Which column holds the port? Is it one normal web traffic would use, or one chosen to look like it?", (v) => <>On port <b>{v.answers.f2[0]}</b></>),
    flag("f3", "Rhythm", "About how many minutes apart are the beacons, on average?", "Sort the connections by time and look at the gaps. They jitter, so take the rough average.", "The gaps are not identical: that is the jitter, meant to beat a fixed-interval rule. Put them in order and average them. Roughly how many minutes?", (v) => <>Roughly every <b>{v.answers.f3[0]}</b> minutes, jittered</>),
    flag("f4", "The fallback", "When the web channel is blocked, which domain does it tunnel out to over DNS?", "Sysmon DNS events (Event ID 22) from the same process show repeated TXT queries to one domain.", "When HTTPS stops working it does not give up. It hides traffic in DNS lookups. Which domain do the repeated TXT queries go to?", (v) => <>Falls back to DNS tunnelling to <b>{v.answers.f4[0]}</b></>),
    flag("f5", "The process", "Which process on the host is making the calls?", "Read the Image on the Sysmon 3 connections.", "Every beacon comes from one process, the one that persisted in the last case. Read the Image on the connections. What is it called?", (v) => <>Beaconing process is <b>{v.answers.f5[0]}</b></>),
    flag("f6", "The evasion", "The gaps between beacons are deliberately uneven. What is that called?", "Why do no two intervals match exactly?", "A clean fixed timer is easy to catch. Making each gap a little different defeats a same-interval rule. What is that technique called?", () => <>Gaps vary by design: <b>jitter</b></>),
    flag("f7", "The record type", "The DNS fallback hides data in which DNS record type?", "Read the query type on the repeated DNS events.", "DNS has a record type meant for free text, which is why tunnels abuse it. Read the repeated queries. Which record type do they use?", () => <>Tunnels over <b>TXT</b> records</>),
    flag("f8", "Connection event", "Which Sysmon event ID records an outbound network connection?", "It is the connection event you filtered on to find the beacon.", "Each call out is logged by Sysmon under one event ID, the one you opened the hunt with. What is its number?", () => <>Connections recorded as Sysmon event 3</>),
    flag("f9", "DNS event", "Which Sysmon event ID records a DNS query?", "It is the event you used to find the TXT-record flood.", "DNS lookups are logged by Sysmon under their own event ID, the one that showed you the tunnel. What is its number?", () => <>DNS queries recorded as Sysmon event 22</>),
    flag("f10", "Tactic", "Which MITRE ATT&CK tactic does calling home for orders map to?", "A foothold talking to its operator is one named tactic.", "Both channels exist so the operator can send orders and receive data. A payload talking to its controller sits under one tactic. Which one?", () => <>Maps to Command and Control</>),
  ],
  queries: [
    { t: "11:04", q: "SecurityEvent | where EventID == 3 | where TimeGenerated > ago(24h)" },
    { t: "11:07", q: 'SecurityEvent | where EventID == 3 | extend Dst = extract(@\'DestinationIp">([^<]+)\', 1, EventData), Port = extract(@\'DestinationPort">([^<]+)\', 1, EventData) | summarize count() by Dst, Port' },
    { t: "11:10", q: 'SecurityEvent | where EventID == 22 | extend QueryName = extract(@\'QueryName">([^<]+)\', 1, EventData) | summarize count() by QueryName | where count_ > 200' },
  ],
  rule: {
    name: "Beacon with jitter or DNS fallback",
    kql: `let web = SecurityEvent
| where EventID == 3
| extend Dst = extract(@'DestinationIp">([^<]+)', 1, EventData)
| where isnotempty(Dst) and not(ipv4_is_private(Dst))
| sort by Dst asc, TimeGenerated asc
| extend GapSec = iff(prev(Dst) == Dst, datetime_diff("second", TimeGenerated, prev(TimeGenerated)), long(null))
| summarize Calls = count(), GapSpreadSec = stdev(GapSec) by Dst, bin(TimeGenerated, 6h)
| where Calls >= 20;
let dns = SecurityEvent
| where EventID == 22
| extend QueryName = extract(@'QueryName">([^<]+)', 1, EventData)
| summarize Q = count() by QueryName, bin(TimeGenerated, 6h)
| where Q >= 200;
union web, dns`,
  },
  replayAccount: "svchost-helper.exe",
  replayMsg: "Replaying a new beacon from svchost-helper.exe to an outside address…",
  lookalike: "Windows Update checking in to Microsoft on port 443 at irregular times",
  lookalikeSub: "Normal check-ins",
  triageIncident: "INC-1084",
  severity: "High",
  msgs: {
    replay: <p>Range has a full day of the payload&apos;s traffic. Replay it on DC01 so every call it makes lands in Sentinel. The destination is sealed. A beacon hides in how ordinary it looks, so picking it out of a day of noise is yours to do.</p>,
    hunt: <p>Everything is in Sentinel. Ten answers in all, from where it calls through to the tactic it serves. Measure the beacon through the jitter and find the fallback.</p>,
    detect: (v) => <p>So it beacons to <strong>{v.answers.f1[0]}</strong> on {v.answers.f2[0]}, about every {v.answers.f3[0]} minutes with jitter, and tunnels over DNS to {v.answers.f4[0]} when blocked. Build me a rule that catches a beacon through the jitter and the DNS fallback, without paging us when Windows Update checks in.</p>,
    triage: <><p>Your rule caught a second beacon, from <strong>svchost-helper.exe</strong>, on the same channel. They built in a spare. Kill the first process and this one keeps the line open.</p><p>Work the incident and tell me whether both answer to the same server.</p></>,
    report: <p>Good triage. Cut the line, but keep the evidence, because we may choose to watch it instead. Give me both processes, both channels, the rhythm under the jitter, your decision and how you ruled out normal software checking in.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new jittered beacon from another process, and against Windows Update checking in.",
  triageChecks: triage("Comment links the beacon to the persisted payload"),
  timelineSeed: (v) => ({ t: "11:00:12", e: `${v.account} first connected to ${v.answers.f1[0]}` }),
  burstAt: "11:00",
  clock: ["11:00", "11:01", "11:03", "11:12", "11:22", "11:27", "11:34"],
  checks: (text, v) => [
    { label: "Both processes identified", ok: text.includes(v.account.replace(".exe", "")) && text.includes("svchost-helper") },
    { label: "Both channels named", ok: text.includes(v.answers.f1[0].toLowerCase()) && text.includes(v.answers.f4[0].toLowerCase()) },
    { label: "Incident INC-1084 referenced", ok: text.includes("inc-1084") },
  ],
  summaryPlaceholder: (v) => `${v.account} on DC01 beacons to ${v.answers.f1[0]}:${v.answers.f2[0]} about every ${v.answers.f3[0]} minutes with jitter, and tunnels over DNS to ${v.answers.f4[0]} when the web channel is blocked…`,
  iocPlaceholder: (v) => `${v.answers.f1[0]}, ${v.answers.f2[0]}, ${v.answers.f4[0]}, ${v.account}`,
  containHelp: "Block both the web address and the DNS domain, disable the payload on both machines and close as a true positive.",
  gradeFacts: "Both processes, both channels and the rhythm match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "where it calls and how to cut every way out, not just the obvious one",
    first: "Before you query anything: what makes a machine's traffic look like a heartbeat, and why would an attacker make the heartbeat irregular on purpose?",
    why: "Why add jitter and a DNS fallback?",
    whyReply: "Jitter beats a rule that looks for an exact interval. The DNS fallback beats a firewall that only blocks the web port. Both are there to survive your first move. How would you measure a beacon whose gaps are never the same?",
    where: "Sysmon on DC01",
    huntNudge: "Start with every outbound connection, group by destination, then look at the spread of the gaps, not just the count.",
    table: "Which events show the two channels?",
    tableReply: "Event ID 3 is an outbound connection; Event ID 22 is a DNS query. Query both and tell me which destination the connections share and which domain the TXT queries repeat to.",
    countReply: "Jitter means no gap repeats exactly, so averaging beats matching. Sort by time, take the differences, and average them. And for DNS, count queries per domain.",
    ruleReply: "What survives jitter: the count and spread of connections to one host, plus an unusual number of DNS queries to one domain. Which two would your rule check together?",
    quietReply: "Range will replay Windows Update, which is also irregular. What is different: its destination, its port, and whether it floods one domain with TXT lookups?",
    actors: "the two processes and the channels each used",
  }),
  close: {
    contain: "Thank you. Both channels are blocked, the payload is disabled on both machines and your finding is filed.",
    escalate: "Thank you. I've taken the escalation, cut both channels and passed your note to incident response.",
    close: "Thank you for the finding. A jittered beacon with a DNS fallback is not normal software, so I've reopened it as a true positive. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next jittered beacon shows up within six hours.",
};

// ---- Week 7 · Actions on Objectives: The Export Nobody Asked For ----------------
// The endgame of the same intrusion: the implant dumps LSASS for credentials,
// uses them to DCSync the domain's password hashes, then stages the client data
// in an archive and uploads it to an outside host. Three steps, three kinds of
// telemetry; the student ties them into one objective and a full kill chain.

const w7v = (code: string, account: string, dumper: string, archive: string, dest: string): CaseVariant => ({
  code,
  account,
  summary: `${dumper} dumps LSASS, ${account} DCSyncs the domain, and the client data leaves as ${archive} to ${dest}.`,
  techniques: [
    { id: "T1003.001", name: "LSASS memory" },
    { id: "T1003.006", name: "DCSync" },
    { id: "T1074.001", name: "Local data staging" },
    { id: "T1567.002", name: "Exfiltration to cloud" },
  ],
  commands: [
    `Sysmon 10: ${dumper} → lsass.exe  (0x1410)`,
    `4662: replication requested by ${account}`,
    `Staged: C:\\PurveX\\Staging\\${archive}`,
    `→ ${dest}  (upload)`,
  ],
  answers: {
    f1: [dumper, dumper.replace(/\./g, "")],
    f2: ["4662"],
    f3: [archive, archive.replace(/[.\-]/g, "")],
    f4: [dest, dest.replace(/[.\-]/g, "")],
    f5: ["lsass.exe", "lsass"],
    f6: [account, account.replace(/-/g, "")],
    f7: ["10"],
    f8: ["staging", "purvexstaging"],
    f9: [archive.split(".").pop() ?? ""],
    f10: ["exfiltration", "ta0010", "exfil"],
  },
  answerHint: `${dumper} · 4662 · ${archive} · ${dest} · lsass.exe · ${account} · 10 · Staging · ${archive.split(".").pop()} · Exfiltration`,
});

export const CASE_WEEK7: SocCaseDef = {
  incident: "INC-1076",
  title: "The Export Nobody Asked For",
  kicker: "Phase 2 · SOC Center · Week 7 · Actions on Objectives",
  eyebrow: "Week 7 · Actions on Objectives · about 45 minutes",
  host: "DC01",
  workspace: "ws-soc-4821",
  person: RILEY,
  brief: [
    <>Everything since the first week&apos;s recon was leading here. The map, the weapon, the delivery, the foothold, the quiet channel back to the operator, all of it was setup for this one move. Last night they used the access they had spent weeks building to go after the thing they actually came for.</>,
    <>They read the credentials straight out of the domain controller&apos;s memory, then used them to ask the controller to hand over its password database the way one domain controller asks another. With that in hand they packed the finance data into a single archive and shipped it to an outside host. In plain terms, the firm&apos;s credentials and its client data left the building, and the account that carried it out had no business doing any of it.</>,
    <>This is the report leadership will read, so it has to stand on the whole kill chain and not just the last step. I need it end to end. How they took the credentials, what they gathered, and exactly where it went.</>,
    <>Replay the activity in your lab and work it in Sentinel. Then here is what I need from you:</>,
  ],
  briefTasks: [
    <>Show me how they took the domain&apos;s credentials, what data they gathered, and where it went</>,
    <>Build a rule that catches a DCSync from anything that is not a domain controller</>,
    <>Send me an Actions on Objectives finding with the data pulled back and the account killed</>,
  ],
  scene: { signal: "Credentials dumped, domain replicated", by: "A non-DC replication request fired" },
  chain: { stages: KILL_CHAIN, at: 6 },
  tactic: { name: "Exfiltration", id: "TA0010" },
  eventLabel: "Sysmon / Security",
  linePrompt: "event ",
  columnLabel: "Action",
  whoLabel: "Account",
  sealTitle: "account and data sealed",
  investigation: "Identify the process that dumped LSASS, the DCSync request, the staged archive and where it was sent, from your own logs.",
  huntGoal: "Use your own Sentinel logs to tie the credential theft, the replication and the exfil into one objective.",
  variants: [
    w7v("R-1076-A1", "svc-reports", "msupdate.exe", "finance-export.7z", "mega-sync.io"),
    w7v("R-1076-A2", "svc-backup", "wuaupdate.exe", "wm-clients.zip", "files.backup-vault.net"),
    w7v("R-1076-A3", "svc-sql", "officehub.exe", "ledger-dump.rar", "store.dataroom-cloud.co"),
  ],
  flags: [
    flag("f1", "Credential theft", "Which process opened a handle to LSASS to steal credentials?", "Sysmon process-access events (Event ID 10) with a target of lsass.exe name the process that read it.", "Credentials live in LSASS. Which process, that has no business reading it, opened a handle to lsass.exe with access rights a debugger would use?", (v) => <>Dumped LSASS: <b>{v.answers.f1[0]}</b></>),
    flag("f2", "The DCSync", "Which Security event ID records the directory replication request?", "Directory-service access is one event ID, with the replication right's GUID in its properties.", "A DCSync asks the domain controller to replicate, which hands over password hashes. Which event records access to a directory object?", () => <>Replication request in event <b>4662</b></>),
    flag("f3", "Staged data", "What archive was staged for theft?", "Filter Sysmon file creation (Event ID 11) for archive types in the staging folder.", "Data is packed before it leaves. Look for an archive written to a staging folder. What is it called?", (v) => <>Staged for theft: <b>{v.answers.f3[0]}</b></>),
    flag("f4", "Exfil", "Which outside host did they upload it to?", "Read the network connection (Event ID 3) from the process right after the archive was written.", "Right after the archive appears, something uploads it. Follow that connection: which outside host received it?", (v) => <>Sent to <b>{v.answers.f4[0]}</b></>),
    flag("f5", "The target", "Which process did they read to steal the credentials?", "The Sysmon 10 event names both the process that read and the one it opened.", "Credentials live in one process's memory on every Windows box. Which process did the dumper open a handle to?", () => <>Read credentials from <b>lsass.exe</b></>),
    flag("f6", "The account", "Which account made the replication request?", "Read SubjectUserName on the 4662 replication event.", "The DCSync is a request made by an account that should never make it. Read who asked for replication on the 4662 event. Which account is it?", (v) => <>DCSync run by <b>{v.account}</b></>),
    flag("f7", "Access event", "Which Sysmon event ID records one process opening a handle to another?", "It is the process-access event you used to catch the LSASS read.", "Reading another process's memory shows up as a process-access event in Sysmon, the one that caught the LSASS handle. What is its number?", () => <>LSASS read recorded as Sysmon event 10</>),
    flag("f8", "Staging", "In which folder was the data packed before it left?", "Read the path on the archive's file-creation event.", "Data is gathered into one place before it goes. Read the folder the archive was written to. What is that staging folder called?", () => <>Packed in the <b>Staging</b> folder first</>),
    flag("f9", "The format", "What archive format was the data packed into?", "Read the extension on the staged archive.", "The stolen data was compressed into one archive. Read the extension on its file. Which format did they use?", (v) => <>Packed as a <b>.{v.answers.f9[0]}</b> archive</>),
    flag("f10", "Tactic", "Which MITRE ATT&CK tactic does sending the data out map to?", "Getting stolen data off the network is one named tactic.", "This is the whole point of the intrusion: the data leaving for an outside host. Moving it off the network sits under one tactic. Which one?", () => <>Maps to Exfiltration</>),
  ],
  queries: [
    { t: "13:04", q: 'SecurityEvent | where EventID == 10 and EventData has "lsass.exe"' },
    { t: "13:08", q: 'SecurityEvent | where EventID == 4662 and Properties has_any ("1131f6aa", "1131f6ad")' },
    { t: "13:12", q: 'SecurityEvent | where EventID == 11 and EventData has_any (".7z", ".zip", ".rar")' },
  ],
  rule: {
    name: "Replication request from a non-DC account",
    kql: `SecurityEvent
| where EventID == 4662
| where Properties has_any ("1131f6aa-9c07-11d1-f79f-00c04fc2dcd2", "1131f6ad-9c07-11d1-f79f-00c04fc2dcd2")
| where SubjectUserName !endswith "$"
| project TimeGenerated, SubjectUserName, Computer`,
  },
  replayAccount: "svc-sql",
  replayMsg: "Replaying a new replication request against DC01 as svc-sql…",
  lookalike: "the second domain controller, DC02, replicating with DC01 as normal",
  lookalikeSub: "Normal replication",
  triageIncident: "INC-1080",
  severity: "Critical",
  msgs: {
    replay: <p>Range has the last of what they did with the access, the part the whole chain was building toward. Replay it on DC01 so all of it lands in Sentinel. The details are sealed. Tying the credential theft, the replication and the data leaving into one account of events is the job, so it is yours.</p>,
    hunt: <p>Everything is in Sentinel. Ten answers in all, from what dumped LSASS through to the tactic it completes. Tie the credential theft, the replication and the exfil into one objective.</p>,
    detect: (v) => <p>So <strong>{v.answers.f1[0]}</strong> read LSASS, <strong>{v.account}</strong> ran a DCSync for the domain&apos;s hashes, and the client data left as <span className="sm-mono">{v.answers.f3[0]}</span> to {v.answers.f4[0]}. Build me a rule that catches a DCSync from anything that is not a domain controller, without paging us when DC02 replicates.</p>,
    triage: <><p>Your rule caught a second replication request, from <strong>svc-sql</strong>. That is another service account in their hands, so disabling the first would not have stopped them. This runs deeper than one login.</p><p>Work the incident and tell me whether both pulled the same data.</p></>,
    report: <p>Good triage. This goes to leadership with the full kill chain behind it, from the recon we caught in week one to the data walking out the door. Give me both accounts, the credential theft, the replication, what left and where it went, your decision and how you ruled out normal domain replication.</p>,
  },
  ruleLead: "Create a scheduled analytics rule in your workspace. Range finds it automatically and tests it twice: against a new replication request from a service account, and against DC02 replicating as normal.",
  triageChecks: triage("Comment links the request to the first account"),
  timelineSeed: (v) => ({ t: "13:00:12", e: `${v.answers.f1[0]} opened a handle to LSASS on DC01` }),
  burstAt: "13:00",
  clock: ["13:00", "13:01", "13:03", "13:12", "13:22", "13:27", "13:34"],
  checks: (text, v) => [
    { label: "Both accounts identified", ok: text.includes(v.account.replace("svc-", "")) && text.includes("sql") },
    { label: "Archive and destination named", ok: text.includes(v.answers.f3[0].split(".")[0]) && text.includes(v.answers.f4[0].toLowerCase()) },
    { label: "Incident INC-1080 referenced", ok: text.includes("inc-1080") },
  ],
  summaryPlaceholder: (v) => `At 13:00, ${v.answers.f1[0]} dumped LSASS on DC01; ${v.account} then DCSynced the domain, and client data left as ${v.answers.f3[0]} to ${v.answers.f4[0]}…`,
  iocPlaceholder: (v) => `${v.account}, ${v.answers.f1[0]}, ${v.answers.f3[0]}, ${v.answers.f4[0]}`,
  containHelp: "Disable both accounts, block the upload host, reset krbtgt twice and close as a true positive.",
  gradeFacts: "Both accounts, the staged archive and the destination match the activity Range generated.",
  coach: coachFor({
    lead: "Riley",
    question: "what the attacker was here to take, and how they took the keys to do it",
    first: "Before you query anything, take the last two moves of an intrusion: grab the master credentials, then take the data. What would each leave on a domain controller?",
    why: "What is a DCSync, and why dump LSASS first?",
    whyReply: "Dumping LSASS gives them a privileged account's credentials, and with those they can pretend to be a domain controller and ask the real one to replicate, which hands over every password hash. Only domain controllers should ever ask. Which event shows that request?",
    where: "Sysmon and the Security log on DC01",
    huntNudge: "Start with the handle to LSASS, then the replication request, then the archive and where it went.",
    table: "Which events show these three steps?",
    tableReply: "Sysmon Event ID 10 is a process opening a handle to another; 4662 records directory access with the replication GUID; Event ID 11 shows the archive being written. Which field on each tells you who or what did it?",
    countReply: "Follow the thread, not a count: the process that read LSASS, the account that replicated, and the upload that followed the archive. What ties them to one actor?",
    ruleReply: "Who is allowed to replicate? Domain controller computer accounts, whose names end with a dollar sign. What does your rule exclude, and what does that leave?",
    quietReply: "Range will replay DC02 replicating normally. It makes the same request with the same right. What is different about the account that makes it?",
    actors: "the two accounts and the requests each made",
  }),
  close: {
    contain: "Thank you. Both accounts are disabled, the upload host is blocked and the krbtgt resets are scheduled. Leadership has your report.",
    escalate: "Thank you. I've taken the escalation, disabled both accounts and passed your note to incident response.",
    close: "Thank you for the report. A service account dumping LSASS and asking the domain to replicate is never benign, so I've reopened it as a true positive. This is where the chain you have tracked since the week-one recon finally ends, and your report holds it together. Look at why in the Coach review.",
  },
  closeTail: "Your rule stays on, so the next DCSync pages us within minutes, early enough to stop it at the first account next time.",
};
