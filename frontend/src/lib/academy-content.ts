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

// Phase 2 -- Threat Detection & Log Analysis. Its content was removed on
// 2026-12-19 to be rewritten; the phase stays locked and "coming soon", like
// Phase 3. The last version of every week, lesson and campaign is in git at
// commit 0fef357f (content/academy/phase-2 and these two lists), if any of it
// is wanted back.
const phase2Weeks: WeekDef[] = [];

const phase2Capstone: HomeLabDef[] = [];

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
