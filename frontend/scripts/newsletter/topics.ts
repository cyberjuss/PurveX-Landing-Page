// The PurveX newsletter curriculum — "The Shift."
//
// One SOC skill per issue, climbing from fundamentals toward the exact work the
// portal grades. Each issue TEACHES the skill in PurveX's voice and ends by
// pointing the reader at the portal to do it for real. This is a course
// delivered by email, not a link roundup — so every topic names the concrete
// thing the reader will be able to DO after reading, and the portal feature
// where they prove it.

export type Topic = {
  /** Stable issue number on the ladder. */
  n: number;
  /** Filename-safe id. */
  slug: string;
  /** The working title of the issue (the generator may refine it). */
  title: string;
  /** The one skill this issue teaches — what the reader can DO afterward. */
  objective: string;
  /** The concrete example/scenario to teach it through (keeps it real, not generic). */
  scenario: string;
  /** The common mistake to name before the reader makes it. */
  pitfall: string;
  /** The portal feature this issue hands off to, for the "do it for real" CTA. */
  portalCta: string;
};

export const TOPICS: Topic[] = [
  {
    n: 1,
    slug: "reading-windows-logons",
    title: "The three logon events every analyst reads first",
    objective:
      "Read a Windows Security log and tell a normal sign-in from one worth a second look, using events 4624, 4625 and 4672.",
    scenario:
      "A workstation shows a burst of 4625s overnight, then a single 4624 at 3am from an account that normally signs in at 9.",
    pitfall:
      "Treating every 4625 as an attack. Failed logons are noise until the pattern — count, source, timing, account — says otherwise.",
    portalCta:
      "Open your own live AD lab and pull the Security log on a machine you control, so you see these events on real traffic instead of a slide.",
  },
  {
    n: 2,
    slug: "triage-a-brute-force",
    title: "Triaging your first brute-force alert",
    objective:
      "Work a brute-force alert end to end: confirm it's real, decide if it succeeded, and write what you found.",
    scenario:
      "An alert fires: 200 failed logons against one account in ten minutes, then it goes quiet.",
    pitfall:
      "Closing it as 'failed, so safe' without checking whether the very next event was a success from the same source.",
    portalCta:
      "Work a fresh case at The Desk — a new investigation pulled from a real Security log, graded on what you actually conclude.",
  },
  {
    n: 3,
    slug: "what-contained-really-means",
    title: "What \"contained\" actually means",
    objective:
      "Choose the right first containment action — disable, isolate, or reset — and say why, for a compromised account.",
    scenario:
      "You've confirmed an account was taken over. Three buttons sit in front of you and leadership wants an answer now.",
    pitfall:
      "Resetting the password first and tipping off the attacker while their session is still live.",
    portalCta:
      "Run the containment steps for real in your lab and watch a check confirm the account is actually locked down.",
  },
  {
    n: 4,
    slug: "write-your-first-detection",
    title: "Writing your first detection rule",
    objective:
      "Turn an attack you just investigated into a detection rule that catches it next time.",
    scenario:
      "You cleaned up an account added to Domain Admins. Nothing alerted on it. Now you write the rule that would have.",
    pitfall:
      "Writing a rule so broad it fires on every admin change, or so narrow it only ever catches that one attacker.",
    portalCta:
      "Author a real detection in the portal and have it checked against your live domain — it only passes when the lab shows the rule fires.",
  },
  {
    n: 5,
    slug: "group-policy-that-stops-it",
    title: "The Group Policy that stops the attack you just saw",
    objective:
      "Harden a domain with the Group Policy settings that remove the path an attacker just used.",
    scenario:
      "The brute force worked because lockout wasn't set and auditing was off. You close both gaps.",
    pitfall:
      "Turning on every setting you read about and locking real users out of their own accounts.",
    portalCta:
      "Lock the domain down for real in your lab — a check reads the live configuration, not a multiple-choice answer.",
  },
  {
    n: 6,
    slug: "a-portfolio-employers-watch",
    title: "Building a portfolio an employer will actually watch",
    objective:
      "Capture the work you've done into a portfolio that proves skill, not just lists it.",
    scenario:
      "You've closed cases and hardened a domain. A hiring manager has ninety seconds and no reason to believe your résumé.",
    pitfall:
      "A wall of certificates and buzzwords with nothing an employer can watch you actually do.",
    portalCta:
      "Capture screenshots and screen recordings of your work into a PurveX portfolio employers can press play on.",
  },
  {
    n: 7,
    slug: "read-a-process-tree",
    title: "Reading a process tree before you panic",
    objective:
      "Read a parent-and-child process chain and spot the one spawn that does not belong.",
    scenario:
      "Word opens, then launches PowerShell, which launches cmd running an encoded command. Each process looks normal on its own.",
    pitfall:
      "Flagging PowerShell itself as the threat instead of asking what launched it and why.",
    portalCta:
      "Work a process-tree case at The Desk, tracing the chain on real events recorded in your own lab.",
  },
  {
    n: 8,
    slug: "spot-lateral-movement",
    title: "The sign of lateral movement most people miss",
    objective:
      "Spot an account moving machine to machine by reading network logon events across hosts.",
    scenario:
      "One service account signs in to six workstations in twenty minutes, all logon type 3, none of them its usual box.",
    pitfall:
      "Reading one machine's log in isolation and never seeing the account hop across the others.",
    portalCta:
      "Investigate across both machines in your live lab, where the same account's trail spans more than one host.",
  },
  {
    n: 9,
    slug: "find-persistence",
    title: "Where attackers hide so they come back",
    objective:
      "Check the three places an attacker plants persistence: scheduled tasks, run keys, and new services.",
    scenario:
      "You contained an account, but a scheduled task you did not create runs every ten minutes and calls out.",
    pitfall:
      "Calling an incident closed after resetting the account, while the way back in still sits in a scheduled task.",
    portalCta:
      "Hunt and shut down persistence in your lab, with a check that confirms the task is really gone.",
  },
  {
    n: 10,
    slug: "disabled-account-that-logged-in",
    title: "When a disabled account signs in",
    objective:
      "Work the alert for a disabled account that authenticated, and decide what it really means.",
    scenario:
      "An account that was disabled last month shows a successful logon this morning.",
    pitfall:
      "Assuming it was simply re-enabled, instead of checking who did it and whether it was approved.",
    portalCta:
      "Pick up this exact case at The Desk and grade your call against what your live domain actually shows.",
  },
  {
    n: 11,
    slug: "privileged-group-change",
    title: "Why one group change outranks the whole queue",
    objective:
      "Judge the risk of a privileged group change and know when to escalate over everything else.",
    scenario:
      "A help desk account adds a user to Domain Admins with no change ticket on file.",
    pitfall:
      "Treating it as a routine access request because it came from the help desk, not an attacker's first move.",
    portalCta:
      "Work the Domain Admins case at The Desk and make the escalation call under a real clock.",
  },
  {
    n: 12,
    slug: "the-incident-note",
    title: "The closing note that gets you hired",
    objective:
      "Write an incident note a teammate can pick up cold: what happened, what you did, and the evidence.",
    scenario:
      "You closed a case at 3am. The day shift has to understand it in sixty seconds without you there.",
    pitfall:
      "Writing 'investigated, closed' with no evidence, so nobody can trust or reuse your work.",
    portalCta:
      "Write the closing note on a real case at The Desk, the same step that feeds your Proof Profile.",
  },
];
