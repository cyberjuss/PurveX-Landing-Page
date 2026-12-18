import "server-only";
import fs from "fs";
import { entriesOf } from "@/lib/academy-entries";
import path from "path";

const CONTENT_ROOT = path.join(process.cwd(), "src/content/academy");

export function loadLesson(relativePath: string): string | null {
  try {
    return fs.readFileSync(path.join(CONTENT_ROOT, relativePath), "utf-8");
  } catch {
    return null;
  }
}

export interface ContentSection {
  label: string;
  file: string;
  /** Sub-heading a Challenges entry's sections are grouped under in the rail (academy-sidebar.tsx). Unused outside that one entry. */
  group?: string;
}

export interface WeekDef {
  slug: string;
  title: string;
  summary: string;
  /** What a student can do by the end, each one something the week's lessons,
   *  quiz or challenge has them do and checks. Shown on the week's page and
   *  the one place a syllabus should read them from. */
  objectives?: string[];
  sections: ContentSection[];
}

export type HomeLabDef = WeekDef;

export interface PhaseDef {
  slug: string;
  label: string;
  title: string;
  weeks: WeekDef[];
  /** Hands-on entries, after the weeks. Several, because one entry holding the
   *  whole home lab counted a multi-hour domain build as a fifth of the phase
   *  and the progress bar barely moved while a student did the hardest work. */
  homeLabs?: HomeLabDef[];
}

// Phase 1 -- Fundamentals. Weeks 1, 3, 4 have real lesson content migrated
// from the instructor's Google Docs. Week 2's lessons were written in the
// repo to feed its two browser labs.
const phase1Weeks: WeekDef[] = [
  {
    slug: "week-1",
    title: "Week 1 — CIA Triad",
    summary: "Name what failed and tell a threat from a vulnerability",
    objectives: [
      "Name which part of the CIA triad failed",
      "Tell a weakness from a threat",
      "Rank risks by likelihood and impact",
      "Prove a file changed with its hash",
    ],
    sections: [
      { label: "Overview", file: "phase-1/week-1/lesson-overview.md" },
      { label: "Confidentiality", file: "phase-1/week-1/lesson-confidentiality.md" },
      { label: "Integrity", file: "phase-1/week-1/lesson-integrity.md" },
      { label: "Availability", file: "phase-1/week-1/lesson-availability.md" },
      { label: "Vulnerabilities", file: "phase-1/week-1/lesson-vulnerabilities.md" },
      { label: "Threats", file: "phase-1/week-1/lesson-threats.md" },
      { label: "Risk", file: "phase-1/week-1/lesson-risk.md" },
      { label: "How It All Connects", file: "phase-1/week-1/lesson-connects.md" },
      { label: "Tools You'll Use", file: "phase-1/week-1/lesson-tools.md" },
      { label: "Challenge: The Weekend Incident Report", file: "phase-1/week-1/challenge-weekend-incidents.md" },
      { label: "Resources", file: "phase-1/week-1/resources.md" },
    ],
  },
  {
    slug: "week-2",
    title: "Week 2 — Encryption & Hashing",
    summary: "Tell encoding from encryption and hashing in a real breach",
    objectives: [
      "Tell encoding, encryption and hashing apart",
      "Decode Base64 and hex values",
      "Verify a download against its hash",
      "Explain why stored passwords need a salt",
    ],
    sections: [
      { label: "Overview", file: "phase-1/week-2/lesson-overview.md" },
      { label: "Encoding vs Encryption vs Hashing", file: "phase-1/week-2/lesson-three-ways.md" },
      { label: "Hashing and Integrity", file: "phase-1/week-2/lesson-hashing.md" },
      { label: "Encryption and Keys", file: "phase-1/week-2/lesson-encryption.md" },
      { label: "Storing Passwords", file: "phase-1/week-2/lesson-passwords.md" },
      { label: "Tools You'll Use", file: "phase-1/week-2/lesson-tools.md" },
      { label: "Challenge: Tuesday After the Breach", file: "phase-1/week-2/challenge-tuesday-after-breach.md" },
      { label: "Resources", file: "phase-1/week-2/resources.md" },
    ],
  },
  {
    slug: "week-3",
    title: "Week 3 — Networking",
    summary: "Read a network capture and decide if the traffic is normal",
    objectives: [
      "Read an IP address and its subnet",
      "Scan a server for open ports",
      "Read a password off the wire",
      "Know what TLS hides and what it shows",
    ],
    sections: [
      { label: "Overview", file: "phase-1/week-3/lesson-overview.md" },
      { label: "TCP/IP", file: "phase-1/week-3/lesson-tcpip.md" },
      { label: "IP Addresses and Subnets", file: "phase-1/week-3/lesson-addressing.md" },
      { label: "Three-Way Handshake", file: "phase-1/week-3/lesson-handshake.md" },
      { label: "Common Ports", file: "phase-1/week-3/lesson-ports.md" },
      { label: "Protocols", file: "phase-1/week-3/lesson-protocols.md" },
      { label: "SSL/TLS", file: "phase-1/week-3/lesson-tls.md" },
      { label: "Tools You Will Use", file: "phase-1/week-3/lesson-tools.md" },
      { label: "Challenge: The Three-Minute Job", file: "phase-1/week-3/challenge-network-change.md" },
      { label: "Resources", file: "phase-1/week-3/resources.md" },
    ],
  },
  {
    slug: "week-4",
    title: "Week 4 — Authentication, Authorization & Access Control",
    summary: "Give people only the access their job needs",
    objectives: [
      "Separate who someone is from what they can reach",
      "Rank MFA methods by how hard they are to phish",
      "Verify a caller before any reset",
      "Remove access a job does not need",
    ],
    sections: [
      { label: "Overview", file: "phase-1/week-4/lesson-overview.md" },
      { label: "Authentication", file: "phase-1/week-4/lesson-authentication.md" },
      { label: "Authorization", file: "phase-1/week-4/lesson-authorization.md" },
      { label: "Broken Access Control", file: "phase-1/week-4/lesson-access-control.md" },
      { label: "Tools You'll Use", file: "phase-1/week-4/lesson-tools.md" },
      { label: "Challenge: The Quarterly Access Review", file: "phase-1/week-4/challenge-access-review.md" },
      { label: "Resources", file: "phase-1/week-4/resources.md" },
    ],
  },
];

// The home lab, in four sittings. It used to be one 22-section entry, which
// made an evening of building a domain controller worth the same fifth of the
// phase as a week of short lessons -- and nothing at all until the last
// section was read. Each entry below is a place a student can reasonably stop.
const phase1HomeLabs: HomeLabDef[] = [
  {
    slug: "home-lab-setup",
    title: "Set Up",
    summary: "Learn the PurveX Financial environment then build it",
    objectives: [
      "Know the firm you protect",
      "Build your own domain controller",
      "Check the build against the baseline",
    ],
    sections: [
      { label: "Overview", file: "phase-1/home-lab-ad/overview.md" },
      { label: "The Org Chart", file: "phase-1/home-lab-ad/the-org-chart.md" },
      { label: "Access Levels", file: "phase-1/home-lab-ad/access-levels.md" },
      { label: "The Data", file: "phase-1/home-lab-ad/the-data.md" },
      { label: "The Environment", file: "phase-1/home-lab-ad/the-environment.md" },
      { label: "Set Up the Lab", file: "phase-1/home-lab-ad/set-up-the-lab.md" },
      { label: "The Domain Controller", file: "phase-1/home-lab-ad/the-domain.md" },
      { label: "Install the Domain", file: "phase-1/home-lab-ad/install-the-domain.md" },
      { label: "Build the Environment", file: "phase-1/home-lab-ad/build-the-environment.md" },
      { label: "Check the Build", file: "phase-1/home-lab-ad/check-the-build.md" },
    ],
  },
  {
    slug: "home-lab-directory",
    title: "The Directory",
    summary: "How the firm's accounts and groups fit together in Active Directory",
    objectives: [
      "Join a computer to the domain",
      "Tell an OU from a group",
      "Set up a service account safely",
      "Predict where a policy applies",
    ],
    sections: [
      { label: "Join a Computer", file: "phase-1/home-lab-ad/join-a-computer.md" },
      { label: "Organizational Units", file: "phase-1/home-lab-ad/organizational-units.md" },
      { label: "Accounts", file: "phase-1/home-lab-ad/accounts.md" },
      { label: "Groups", file: "phase-1/home-lab-ad/groups.md" },
      { label: "Service Accounts", file: "phase-1/home-lab-ad/service-accounts.md" },
      { label: "Group Policy", file: "phase-1/home-lab-ad/group-policy.md" },
    ],
  },
  {
    slug: "home-lab-desk",
    title: "Working the Desk",
    summary: "The four jobs a help desk does all day",
    objectives: [
      "Find any account in seconds",
      "Choose between an unlock and a reset",
      "Move an account the right way",
      "Prove an account's state from its attributes",
    ],
    sections: [
      { label: "Find an Account", file: "phase-1/home-lab-ad/find-an-account.md" },
      { label: "Unlock or Reset", file: "phase-1/home-lab-ad/unlock-or-reset.md" },
      { label: "Move an Account", file: "phase-1/home-lab-ad/move-an-account.md" },
      { label: "Read the Account", file: "phase-1/home-lab-ad/read-the-account.md" },
      { label: "Challenge: A New Hire's First Week", file: "phase-1/home-lab-ad/desk-challenge.md" },
    ],
  },
  {
    slug: "home-lab-challenges",
    title: "Day One, Tickets and Client Data",
    summary: "Real help desk work graded against your own lab",
    objectives: [
      "Check a ticket before you act",
      "Fix real tickets end to end",
      "Find who can read sensitive data",
    ],
    sections: [
      { label: "Challenge: Operation Day One", file: "phase-1/home-lab-ad/ctf-challenge.md" },
      { label: "Challenge: Ticket Queue", file: "phase-1/home-lab-ad/ticket-queue-challenge.md" },
      { label: "Challenge: The Client Data Review", file: "phase-1/home-lab-ad/client-data-challenge.md" },
    ],
  },
];

// Phase 2 -- Threat Detection & Log Analysis. All weeks' folders in the
// source Drive are still empty placeholders, same as Phase 1's Week 2.
const phase2Weeks: WeekDef[] = [
  {
    slug: "soc-mindset",
    title: "Week 1 — Think Like a SOC Analyst",
    summary: "How a SOC is structured and how an analyst thinks",
    sections: [
      { label: "Overview", file: "phase-2/soc-mindset/overview.md" },
      { label: "What a SOC Analyst Does", file: "phase-2/soc-mindset/lesson-role.md" },
      { label: "How AI Is Changing the Role", file: "phase-2/soc-mindset/lesson-ai-impact.md" },
      { label: "The Investigation Mindset", file: "phase-2/soc-mindset/lesson-investigation-mindset.md" },
      { label: "The 5 W's of an Investigation", file: "phase-2/soc-mindset/lesson-5ws.md" },
      { label: "Challenge: Turn a Vague Alert Into a Documented Account", file: "phase-2/soc-mindset/challenge-document-the-five-ws.md" },
      { label: "Classifying an Incident", file: "phase-2/soc-mindset/lesson-classification.md" },
      { label: "Challenge: Approved Overnight, or Not?", file: "phase-2/soc-mindset/challenge-overnight-alert.md" },
      { label: "Allowlisting and Blocklisting", file: "phase-2/soc-mindset/lesson-allow-deny.md" },
      { label: "Challenge: What the Firewall Does With What You Never Mentioned", file: "phase-2/soc-mindset/challenge-default-posture.md" },
      { label: "Resources", file: "phase-2/soc-mindset/resources.md" },
    ],
  },
  // Slugs below stay as "week-1".."week-4" (not renumbered) so existing
  // student progress, which is keyed by slug, doesn't silently reset.
  // Only the display title changed to match the new lead-in week above.
  {
    slug: "week-1",
    title: "Week 2 — Malware",
    summary: "How malware works and how it spreads",
    sections: [
      { label: "Overview", file: "phase-2/week-1/overview.md" },
      { label: "Types of Malware", file: "phase-2/week-1/lesson-types.md" },
      { label: "How Malware Gets In", file: "phase-2/week-1/lesson-delivery.md" },
      { label: "Working a Malware Alert", file: "phase-2/week-1/lesson-response.md" },
      { label: "Tools You'll Use", file: "phase-2/week-1/lesson-tools.md" },
      { label: "Challenge: Prove the Signature Match, Then Find Its Limit", file: "phase-2/week-1/challenge-trigger-a-real-detection.md" },
      { label: "Challenge: Follow the Process Tree to What Keeps It Alive", file: "phase-2/week-1/challenge-read-a-process-tree.md" },
      { label: "Resources", file: "phase-2/week-1/resources.md" },
    ],
  },
  {
    slug: "week-2",
    title: "Week 3 — Log Analysis Fundamentals",
    summary: "Read the host and the log before you decide what happened",
    sections: [
      { label: "Overview", file: "phase-2/week-2/overview.md" },
      { label: "Challenge: One Timeline, Two Machines", file: "phase-2/week-2/challenge-one-timeline-two-machines.md" },
      { label: "Challenge: Keep What a Process Launch Alone Throws Away", file: "phase-2/week-2/challenge-turn-on-script-logging.md" },
      { label: "Resources", file: "phase-2/week-2/resources.md" },
    ],
  },
  // These two replace the old empty "week-3" (SIEM Basics) and "week-4"
  // (Detection Engineering) placeholders, which had no sections and so no
  // student progress to preserve -- safe to retire rather than renumber.
  {
    slug: "baselines-thresholds",
    title: "Week 4 — Baselines, Thresholds & Zero Trust",
    summary: "Map your network and tell an outlier from the baseline",
    sections: [
      { label: "Overview", file: "phase-2/baselines-thresholds/overview.md" },
      { label: "Mapping Your Environment", file: "phase-2/baselines-thresholds/lesson-map-environment.md" },
      { label: "Challenge: Ask the Machine, Not the Lesson", file: "phase-2/baselines-thresholds/challenge-confirm-the-map.md" },
      { label: "Baselines and Outliers", file: "phase-2/baselines-thresholds/lesson-baselines-outliers.md" },
      { label: "Challenge: Baseline a Team, Then Find Who Breaks It", file: "phase-2/baselines-thresholds/challenge-access-outlier.md" },
      { label: "The MITRE ATT&CK Framework", file: "phase-2/baselines-thresholds/lesson-attack.md" },
      { label: "Zero Trust", file: "phase-2/baselines-thresholds/lesson-zero-trust.md" },
      { label: "Setting Thresholds for Detections", file: "phase-2/baselines-thresholds/lesson-thresholds.md" },
      { label: "Challenge: Set a Defensible Lockout Threshold", file: "phase-2/baselines-thresholds/challenge-lockout-threshold.md" },
      { label: "Why Detections Matter", file: "phase-2/baselines-thresholds/lesson-why-detections.md" },
      { label: "Resources", file: "phase-2/baselines-thresholds/resources.md" },
    ],
  },
  {
    slug: "detection-writing",
    title: "Week 5 — Writing Detections with KQL",
    summary: "Turn an ATT&CK technique into a real detection query with KQL",
    sections: [
      { label: "Overview", file: "phase-2/detection-writing/overview.md" },
      { label: "KQL Basics", file: "phase-2/detection-writing/lesson-kql-basics.md" },
      { label: "The TRACE Method", file: "phase-2/detection-writing/lesson-trace.md" },
      { label: "TRACE: Technique", file: "phase-2/detection-writing/lesson-trace-technique.md" },
      { label: "TRACE: Reference", file: "phase-2/detection-writing/lesson-trace-reference.md" },
      { label: "TRACE: Aggregate", file: "phase-2/detection-writing/lesson-trace-aggregate.md" },
      { label: "TRACE: Condition", file: "phase-2/detection-writing/lesson-trace-condition.md" },
      { label: "TRACE: Escalation", file: "phase-2/detection-writing/lesson-trace-escalation.md" },
      { label: "Challenge: Build the Detection That Would Have Caught It", file: "phase-2/detection-writing/challenge-trace-persistence.md" },
      { label: "Resources", file: "phase-2/detection-writing/resources.md" },
    ],
  },
  {
    slug: "kill-chain",
    title: "Week 6 — Becoming a SOC Analyst in 2026",
    summary: "What a SIEM is, how you investigate, and where AI actually helps",
    objectives: [
      "Explain what a SIEM is and does",
      "Run the 5-step investigation method end to end on a SIEM case",
      "Explain why a SIEM needs tuning, not just good detections",
      "Check an AI-drafted query or summary instead of trusting it",
      "Preview the seven Cyber Kill Chain stages this phase builds toward",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kill-chain/overview.md" },
      { label: "What Is a SIEM", file: "phase-2/kill-chain/lesson-siem.md" },
      { label: "How You Investigate", file: "phase-2/kill-chain/lesson-investigate.md" },
      { label: "Tuning Out the Noise", file: "phase-2/kill-chain/lesson-tuning.md" },
      { label: "AI as a Co-Analyst", file: "phase-2/kill-chain/lesson-ai-coanalyst.md" },
      { label: "The Cyber Kill Chain", file: "phase-2/kill-chain/lesson-kill-chain.md" },
      { label: "Challenge: The Case the AI Already Built", file: "phase-2/kill-chain/challenge-soc-2026.md" },
      { label: "Resources", file: "phase-2/kill-chain/resources.md" },
    ],
  },
  {
    slug: "kc-recon",
    title: "Week 7 — Reconnaissance",
    summary: "Tell an attacker mapping your domain apart from routine admin work",
    objectives: [
      "Tell external Reconnaissance apart from internal Discovery",
      "Read a Sysmon process-creation event for a discovery command",
      "Explain what a process-creation event proves and what it never proves",
      "Classify a recon finding and place it at the right ATT&CK technique",
      "Escalate a recon finding at the urgency this early stage deserves",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kc-recon/overview.md" },
      { label: "Reconnaissance", file: "phase-2/kc-recon/lesson-recon.md" },
      { label: "Challenge: The Account That Asked Too Many Questions", file: "phase-2/kc-recon/challenge-domain-recon.md" },
      { label: "Resources", file: "phase-2/kc-recon/resources.md" },
    ],
  },
  {
    slug: "kc-weaponization",
    title: "Week 8 — Weaponization",
    summary: "The one stage that leaves no log, and what you do about it anyway",
    objectives: [
      "Explain why Weaponization leaves no evidence a SOC can watch",
      "Read a CVE advisory for its severity, affected versions, and fix",
      "Tell a proof-of-concept apart from a weaponized exploit",
      "Name ATT&CK's Resource Development sub-techniques for building versus obtaining a tool",
      "Identify patching as the one move that beats this stage before it reaches you",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kc-weaponization/overview.md" },
      { label: "Weaponization", file: "phase-2/kc-weaponization/lesson-weaponization.md" },
      { label: "Challenge: Know the Payload Before It Ever Arrives", file: "phase-2/kc-weaponization/challenge-know-the-payload.md" },
      { label: "Resources", file: "phase-2/kc-weaponization/resources.md" },
    ],
  },
  {
    slug: "kc-delivery",
    title: "Week 9 — Delivery",
    summary: "Catch the weapon before anyone opens it",
    objectives: [
      "Draw the line between Delivery and Exploitation and defend where an alert sits",
      "Explain how a double file extension disguises a file's real type",
      "Read an email header for the detail that actually proves a spoof",
      "Classify and escalate a reported phishing attempt correctly",
      "Name a filter rule that would catch the same disguise automatically next time",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kc-delivery/overview.md" },
      { label: "Delivery", file: "phase-2/kc-delivery/lesson-delivery.md" },
      { label: "Challenge: The Attachment That Isn't What It Looks Like", file: "phase-2/kc-delivery/challenge-the-disguised-attachment.md" },
      { label: "Resources", file: "phase-2/kc-delivery/resources.md" },
    ],
  },
  {
    slug: "kc-exploitation",
    title: "Week 10 — Exploitation",
    summary: "A guess finally lands. Tell what that does and doesn't prove",
    objectives: [
      "Generate and read the failures-then-success evidence shape of a successful guess",
      "Tell Password Guessing apart from Password Spraying by evidence shape alone",
      "Explain why a real attacker paces guesses against a known threshold",
      "Place Kerberoasting at the right kill chain stage despite its ATT&CK tactic",
      "Classify and escalate a confirmed foothold, and hand it off with the one detail Tier 2 needs",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kc-exploitation/overview.md" },
      { label: "Exploitation", file: "phase-2/kc-exploitation/lesson-exploitation.md" },
      { label: "Challenge: The Guess That Finally Landed", file: "phase-2/kc-exploitation/challenge-the-guess-that-landed.md" },
      { label: "Resources", file: "phase-2/kc-exploitation/resources.md" },
    ],
  },
  {
    slug: "kc-installation",
    title: "Week 11 — Installation",
    summary: "A new account, or an old one escalated. Tell routine from entrenchment",
    objectives: [
      "Create and read the evidence for both Installation paths: a new account and an escalated one",
      "Tell event 4720 apart from event 4728 and explain what each proves",
      "Explain why escalating an existing account is stealthier than creating a new one",
      "Classify an unauthorized account or group change using routine review, not instinct",
      "Contain entrenched access without destroying the evidence of how it got there",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kc-installation/overview.md" },
      { label: "Installation", file: "phase-2/kc-installation/lesson-installation.md" },
      { label: "Challenge: Two Ways to Stay", file: "phase-2/kc-installation/challenge-two-ways-to-stay.md" },
      { label: "Resources", file: "phase-2/kc-installation/resources.md" },
    ],
  },
  {
    slug: "kc-c2",
    title: "Week 12 — Command and Control",
    summary: "An attacker blinds your logging and calls home. Catch both honestly",
    objectives: [
      "Explain what disabling an audit subcategory actually does to its events",
      "Find and explain event 4719 and why it exists",
      "Tell a connection attempt apart from a confirmed completed session",
      "Classify a combined logging-sabotage and beacon finding without overstating the evidence",
      "Escalate an active blinding attempt at the urgency it deserves",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kc-c2/overview.md" },
      { label: "Command and Control", file: "phase-2/kc-c2/lesson-c2.md" },
      { label: "Challenge: The Logging That Went Dark", file: "phase-2/kc-c2/challenge-the-logging-that-went-dark.md" },
      { label: "Resources", file: "phase-2/kc-c2/resources.md" },
    ],
  },
  {
    slug: "kc-actions",
    title: "Week 13 — Actions on Objectives",
    summary: "The payoff every earlier stage existed to set up, caught or not",
    objectives: [
      "Stage data the way an attacker collects it before exfiltration",
      "Explain why ATT&CK splits this stage across Collection, Exfiltration and Impact",
      "Recall what event 4662 proved about DCSync, and why both belong to this one stage",
      "Classify and escalate a staged-data finding without overstating what's confirmed",
      "Trace one intrusion back through every stage this phase covered, start to finish",
    ],
    sections: [
      { label: "Overview", file: "phase-2/kc-actions/overview.md" },
      { label: "Actions on Objectives", file: "phase-2/kc-actions/lesson-actions.md" },
      { label: "Challenge: What They Came For", file: "phase-2/kc-actions/challenge-what-they-came-for.md" },
      { label: "Resources", file: "phase-2/kc-actions/resources.md" },
      { label: "Challenge: The Chain You Already Worked", file: "phase-2/kill-chain/challenge-attack-chain.md" },
    ],
  },
];

// Phase 2's challenges, same role and same shape as Phase 1's Home Lab
// Challenges: every challenge in the phase, gathered into one entry so they
// read as tabs on a single page instead of being buried inside their week's
// lesson list.
const phase2Capstone: HomeLabDef[] = [
  {
    slug: "capstone",
    title: "Phase 2 — Challenges",
    summary: "Four real attack campaigns worked start to finish in your lab",
    // Four separate attackers, four separate chains, each its own real
    // story: credential guessing, a phishing attachment, a forgotten
    // firewall rule, and abuse of Kerberos and AD replication exactly as
    // designed (the real techniques CISA's September 2024 AD-compromise
    // guide names). Approved Overnight, Baseline a Team, the lockout
    // threshold and the cross-campaign review stay off this page by
    // request. They're real content, just not listed here, so the page is
    // only the campaigns.
    sections: [
      { label: "Challenge: The Credential Campaign", file: "phase-2/campaigns/challenge-credential-campaign.md", group: "Campaigns" },
      { label: "Challenge: The Phishing Chain", file: "phase-2/campaigns/challenge-phishing-chain.md", group: "Campaigns" },
      { label: "Challenge: The Open Door", file: "phase-2/campaigns/challenge-open-door.md", group: "Campaigns" },
      { label: "Challenge: The Keys to the Domain", file: "phase-2/campaigns/challenge-keys-to-the-domain.md", group: "Campaigns" },
    ],
  },
];

// Phase 3 -- Incident Response. No weeks defined yet (unlike Phase 1/2,
// there's no source-Drive week breakdown to placeholder against), so it
// shows in the sidebar as a phase group with no entries underneath, linking
// straight to the phase-3 page's "still being written" placeholder.
export const phases: PhaseDef[] = [
  { slug: "phase-1", label: "Phase 1", title: "Fundamentals", weeks: phase1Weeks, homeLabs: phase1HomeLabs },
  { slug: "phase-2", label: "Phase 2", title: "Threat Detection & Log Analysis", weeks: phase2Weeks, homeLabs: phase2Capstone },
  { slug: "phase-3", label: "Phase 3", title: "Incident Response", weeks: [] },
];

export function findPhase(phaseSlug: string): PhaseDef | undefined {
  return phases.find((p) => p.slug === phaseSlug);
}

export function findEntry(phaseSlug: string, entrySlug: string): WeekDef | undefined {
  const phase = findPhase(phaseSlug);
  if (!phase) return undefined;
  return entriesOf(phase).find((e) => e.slug === entrySlug);
}

// The first entry actually worth landing on -- an entry with no sections
// yet is "Coming soon" and isn't clickable anywhere else either, so there's
// nothing useful to redirect a phase's index route into for it.
export function firstAvailableEntry(phase: PhaseDef): WeekDef | undefined {
  return entriesOf(phase).find((e) => e.sections.length > 0);
}
