// Types and constants the resume check shares between the server and the page.

export type ResumeSource = "uploaded" | "file" | "portfolio";
export type CareerAreaId = "keywords" | "impact" | "parse" | "essentials" | "evidence";

/** The five areas and their weight in the 100-point total. Keywords decide whether a recruiter's search finds the resume; bullets decide whether they say yes. */
export const CAREER_AREAS: { id: CareerAreaId; label: string; weight: number; hint: string }[] = [
  { id: "keywords", label: "Keyword match", weight: 30, hint: "Recruiters search and filter by skills first" },
  { id: "impact", label: "Impact bullets", weight: 30, hint: "What, how, at what scale, and the result" },
  { id: "parse", label: "ATS-readable", weight: 20, hint: "One column, real text, standard headings" },
  { id: "essentials", label: "Essentials", weight: 10, hint: "Contact details, length, clean dates" },
  { id: "evidence", label: "Proof", weight: 10, hint: "Work a hiring manager can check" },
];

/**
 * The Grade judges the resume itself. Keyword match depends on the job, so it
 * lives in Scan; a general grade would mark a student down for tools they have
 * not used, which no edit to the resume can fix.
 */
export const GRADE_AREAS: typeof CAREER_AREAS = [
  { id: "impact", label: "Impact bullets", weight: 40, hint: "What, how, at what scale, and the result" },
  { id: "parse", label: "ATS-readable", weight: 25, hint: "One column, real text, standard headings" },
  { id: "essentials", label: "Essentials", weight: 15, hint: "Contact details, length, clean dates" },
  { id: "evidence", label: "Proof", weight: 20, hint: "Work a hiring manager can check" },
];

export type HarvardCheckId = "onePage" | "reverseChron" | "educationTop" | "actionVerbs" | "noPronouns" | "consistent";

/** The Harvard career office's resume rules, as pass or fail checks. */
export const HARVARD_CHECKS: { id: HarvardCheckId; label: string }[] = [
  { id: "onePage", label: "Two pages at most" },
  { id: "reverseChron", label: "Newest role first" },
  { id: "educationTop", label: "Education near the top" },
  { id: "actionVerbs", label: "Bullets open with action verbs" },
  { id: "noPronouns", label: "No first-person words" },
  { id: "consistent", label: "Consistent date format" },
];

export type CareerBullet = {
  original: string;
  rewrite: string;
  why: string;
  what: boolean;
  how: boolean;
  scale: boolean;
  impact: boolean;
  /** True when a number the student never wrote was taken out of the rewrite and left as a blank. */
  guarded: boolean;
};

/** The student's resume as structured text, read word for word from their PDF, so changes can be applied to it. */
export type ResumeEntry = { title: string; org: string; where: string; dates: string; bullets: string[] };
export type ResumeSection = { heading: string; entries: ResumeEntry[]; lines: string[] };
export type ResumeDoc = { name: string; contact: string[]; sections: ResumeSection[] };

export type CareerGrade = {
  total: number;
  band: "Ready to send" | "Close" | "Needs work" | "Rebuild first";
  headline: string;
  areas: { id: CareerAreaId; label: string; weight: number; score: number; notes: string[] }[];
  harvard: { id: HarvardCheckId; label: string; pass: boolean | null; note: string }[];
  fixFirst: string[];
  /** The same fixes with the area each one raises and the points it is worth, for jumping straight to it. */
  fixPlan: { area: CareerAreaId; text: string; points: number }[];
  keywords: { have: string[]; missing: string[] };
  /** The keywords matched against: the posting's, or the role's. */
  targets: string[];
  bullets: CareerBullet[];
  /** Null when the layout could not be read; the rewrites still work, applied by hand. */
  resume: ResumeDoc | null;
  pages: number | null;
  source: ResumeSource;
  /** Verified lab fixes on the portfolio, so the page's live score can still say when they are missing from the resume. */
  verifiedCount?: number;
  gradedAt: string;
};

/** How fresh a posting may be, in days. A month is the most: older postings rarely still interview. */
export const JOB_WINDOWS = [
  { days: 1, label: "Past 24 hours" },
  { days: 7, label: "Past week" },
  { days: 30, label: "Past month" },
] as const;
export type JobWindow = (typeof JOB_WINDOWS)[number]["days"];

export type CareerJob = {
  title: string;
  company: string;
  location: string;
  url: string;
  /** Days since it was posted, 0 for today, or null when the page shows no date. Never guessed. */
  daysAgo: number | null;
  matched: string[];
  missing: string[];
  /** Share of the posting's requirement keywords the resume shows, 0 to 100. */
  match: number;
  tip: string;
  /** Every requirement keyword read from the posting: the scan's target when the student aims at it. */
  keywords: string[];
  /** Where it came from: the official USAJOBS listing, or a page the web search returned. */
  source: "usajobs" | "web";
};

export function postedLabel(daysAgo: number | null): string {
  if (daysAgo === null) return "Date not shown";
  return daysAgo <= 0 ? "Posted today" : daysAgo === 1 ? "Posted yesterday" : `Posted ${daysAgo} days ago`;
}

// ── The market grade ─────────────────────────────────────────────────────
// Grade measures the resume against what live postings for the student's goal
// roles ask for: a letter, no number. Scan is the number, for one posting.

export type CareerMode = "grade" | "scan";

/** A skill the postings ask for, and in how many of them. Zero means a core skill for the role that no posting named. */
export type MarketSkill = { skill: string; count: number };

export type CareerMarket = {
  /** Postings read. */
  postings: number;
  roles: string[];
  skills: MarketSkill[];
  jobs: CareerJob[];
};

export type Letter = "A" | "B" | "C" | "D" | "F";

/** The score as a school letter. A is the "Ready to send" bar. */
export function letterGrade(total: number): Letter {
  return total >= 85 ? "A" : total >= 72 ? "B" : total >= 60 ? "C" : total >= 45 ? "D" : "F";
}

export const LETTER_LINE: Record<Letter, string> = {
  A: "Ready for these roles",
  B: "Close · A few upgrades away",
  C: "Getting there · Upgrade the bullets below",
  D: "Needs work before you apply",
  F: "Rebuild it before you apply",
};

/** Best match first; then dated before undated, newer first. */
export function byFit(a: CareerJob, b: CareerJob): number {
  return b.match - a.match || (a.daysAgo ?? 999) - (b.daysAgo ?? 999);
}

// ── Applying changes ─────────────────────────────────────────────────────
// Pure, so the page applies a change instantly and the checks can prove it.

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, " ")
    .split(" ")
    .filter((w) => w.length > 1);

/** How alike two bullets are, 0 to 1, by shared words. The grader quotes a bullet; the reader may differ by a comma. */
export function likeness(a: string, b: string): number {
  const wa = new Set(words(a));
  const wb = new Set(words(b));
  if (!wa.size || !wb.size) return 0;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared += 1;
  return shared / Math.max(wa.size, wb.size);
}

/**
 * Where a quoted bullet sits in the resume, or null when no line is close
 * enough to be sure. e is -1 for a line of its own under a section heading:
 * some resumes read that way, and the grader rewrites those lines too. A
 * skills line is never a match.
 */
export function findBullet(doc: ResumeDoc, original: string): { s: number; e: number; b: number } | null {
  let best: { s: number; e: number; b: number; score: number } | null = null;
  const consider = (s: number, e: number, b: number, line: string) => {
    const score = likeness(line, original);
    if (!best || score > best.score) best = { s, e, b, score };
  };
  doc.sections.forEach((sec, s) => {
    sec.entries.forEach((en, e) => en.bullets.forEach((line, b) => consider(s, e, b, line)));
    if (!isSkills(sec.heading)) sec.lines.forEach((line, b) => consider(s, -1, b, line));
  });
  const found = best as { s: number; e: number; b: number; score: number } | null;
  return found && found.score >= 0.6 ? { s: found.s, e: found.e, b: found.b } : null;
}

/** A heading over jobs or projects: "Information Technology Experience" is work, not a skills list. */
export const isWorkHeading = (heading: string) => /\b(experience|employment|work|history|projects?|labs?|military|volunteer(ing)?|internships?)\b/i.test(heading);
export const isSkills = (heading: string) => /skill|competenc|proficienc|technical|tools|technolog/i.test(heading) && !isWorkHeading(heading);
export const isEducation = (heading: string) => /education|academic/i.test(heading);

/**
 * The resume with the student's accepted changes: each accepted rewrite
 * replaces the bullet it was written for, skills they confirmed join the
 * Skills section, and Education moves to the top when the Harvard check
 * asked for it. Nothing else changes.
 */
export function applyChanges(
  doc: ResumeDoc,
  changes: { original: string; text: string }[],
  skills: string[],
  opts: { educationFirst?: boolean } = {},
): { doc: ResumeDoc; changed: Set<string>; missed: number } {
  const next: ResumeDoc = structuredClone(doc);
  const changed = new Set<string>();
  let missed = 0;
  for (const c of changes) {
    const at = findBullet(doc, c.original);
    if (!at) {
      missed += 1;
      continue;
    }
    if (at.e < 0) {
      next.sections[at.s].lines[at.b] = c.text;
      changed.add(`${at.s}.lines.${at.b}`);
    } else {
      next.sections[at.s].entries[at.e].bullets[at.b] = c.text;
      changed.add(`${at.s}.${at.e}.${at.b}`);
    }
  }
  const add = skills.map((k) => k.trim()).filter(Boolean);
  if (add.length) {
    let i = next.sections.findIndex((sec) => isSkills(sec.heading));
    if (i < 0) {
      next.sections.push({ heading: "Skills", entries: [], lines: [] });
      i = next.sections.length - 1;
    }
    const sec = next.sections[i];
    const have = words(sec.lines.join(" ") + " " + sec.entries.flatMap((en) => en.bullets).join(" ")).join(" ");
    const fresh = add.filter((k) => !` ${have} `.includes(` ${words(k).join(" ")} `));
    if (fresh.length) {
      sec.lines.push(fresh.join(", "));
      changed.add(`${i}.lines.${sec.lines.length - 1}`);
    }
  }
  if (opts.educationFirst) {
    const e = next.sections.findIndex((sec) => isEducation(sec.heading));
    if (e > 0) {
      // Keys name positions, so they move with the sections.
      const order = [e, ...next.sections.map((_, i) => i).filter((i) => i !== e)];
      const moved = new Set<string>();
      for (const key of changed) {
        const [s, ...rest] = key.split(".");
        moved.add([order.indexOf(Number(s)), ...rest].join("."));
      }
      next.sections = order.map((i) => next.sections[i]);
      return { doc: next, changed: moved, missed };
    }
  }
  return { doc: next, changed, missed };
}

/** Plain text, for pasting into a job site's form. */
export function resumeText(doc: ResumeDoc): string {
  const out = [doc.name, doc.contact.join(" | "), ""];
  for (const sec of doc.sections) {
    out.push(sec.heading.toUpperCase());
    for (const en of sec.entries) {
      out.push([en.org || en.title, en.where].filter(Boolean).join(", ") + (en.dates ? `  ${en.dates}` : ""));
      if (en.org && en.title) out.push(en.title);
      for (const b of en.bullets) out.push(`- ${b}`);
    }
    out.push(...sec.lines, "");
  }
  return out.join("\n").trim();
}
