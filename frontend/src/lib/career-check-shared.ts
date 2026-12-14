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

export type HarvardCheckId = "onePage" | "reverseChron" | "educationTop" | "actionVerbs" | "noPronouns" | "consistent";

/** The Harvard career office's resume rules, as pass or fail checks. */
export const HARVARD_CHECKS: { id: HarvardCheckId; label: string }[] = [
  { id: "onePage", label: "One page" },
  { id: "reverseChron", label: "Most recent first in every section" },
  { id: "educationTop", label: "Education near the top" },
  { id: "actionVerbs", label: "Bullets start with action verbs, no “responsible for”" },
  { id: "noPronouns", label: "No I, me or my" },
  { id: "consistent", label: "Consistent dates, fonts and spacing" },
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

export type CareerGrade = {
  total: number;
  band: "Ready to send" | "Close" | "Needs work" | "Rebuild first";
  headline: string;
  areas: { id: CareerAreaId; label: string; weight: number; score: number; notes: string[] }[];
  harvard: { id: HarvardCheckId; label: string; pass: boolean | null; note: string }[];
  fixFirst: string[];
  keywords: { have: string[]; missing: string[] };
  bullets: CareerBullet[];
  pages: number | null;
  source: ResumeSource;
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
  /** Days since it was posted, 0 for today. Postings with no readable date are left out. */
  daysAgo: number;
  matched: string[];
  missing: string[];
  /** Share of the posting's requirement keywords the resume shows, 0 to 100. */
  match: number;
  tip: string;
};

export function postedLabel(daysAgo: number): string {
  return daysAgo <= 0 ? "Posted today" : daysAgo === 1 ? "Posted yesterday" : `Posted ${daysAgo} days ago`;
}
