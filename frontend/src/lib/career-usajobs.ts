import "server-only";
import type { RoleId } from "@/lib/academy-certs";
import { skillsIn } from "@/lib/career-ats";
import { covers } from "@/lib/career-check";
import type { CareerJob, JobWindow } from "@/lib/career-check-shared";

// Federal postings from the official USAJOBS search API: free, allowed by its
// terms, real posted dates and the posting's own apply link. Entry-level
// federal cyber and IT hiring sits in the 2210 IT Management series.
// https://developer.usajobs.gov/API-Reference/GET-api-Search

const SEARCH_URL = "https://data.usajobs.gov/api/search";
const IT_SERIES = "2210";
// Up to GS-11: the grades open to new graduates and career changers.
const MAX_GRADE = 11;

const QUERY: Record<RoleId, string> = {
  "help-desk": "customer support",
  sysadmin: "system administration",
  "soc-analyst": "cybersecurity",
  "cyber-analyst": "cybersecurity",
  "ir-analyst": "incident response",
};

const TIP = "Federal resume: give month and year dates and hours per week for each job, and echo the posting's qualifications wording.";

export const usaJobsReady = () => Boolean(process.env.USAJOBS_API_KEY && process.env.USAJOBS_EMAIL);

type Descriptor = {
  PositionTitle?: string;
  PositionURI?: string;
  ApplyURI?: string[];
  PositionLocationDisplay?: string;
  OrganizationName?: string;
  PublicationStartDate?: string;
  QualificationSummary?: string;
  UserArea?: { Details?: { JobSummary?: string; MajorDuties?: string[] | string; LowGrade?: string } };
};

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Days since an ISO date, or null when it is not a readable past date. */
function age(iso: unknown, now: Date): number | null {
  if (typeof iso !== "string") return null;
  const t = Date.parse(iso.slice(0, 10) + "T00:00:00Z");
  if (!Number.isFinite(t)) return null;
  const days = Math.round((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - t) / 86_400_000);
  return days < -1 ? null : Math.max(0, days);
}

/** The API's search result as job cards: dated, linked, entry-level, keywords read from the posting itself. */
export function usaJobsFrom(raw: unknown, have: string[], opts: { days: JobWindow; now: Date }): CareerJob[] {
  const items = (raw as { SearchResult?: { SearchResultItems?: { MatchedObjectDescriptor?: Descriptor }[] } })?.SearchResult?.SearchResultItems;
  if (!Array.isArray(items)) return [];
  const out: CareerJob[] = [];
  const urls = new Set<string>();
  for (const it of items) {
    const d = it?.MatchedObjectDescriptor;
    if (!d) continue;
    const url = clean(d.PositionURI, 300) || clean(d.ApplyURI?.[0], 300);
    const title = clean(d.PositionTitle, 120);
    if (!title || !/^https:\/\/([a-z0-9-]+\.)*usajobs\.gov\//i.test(url) || urls.has(url)) continue;
    const low = Number(d.UserArea?.Details?.LowGrade);
    if (Number.isFinite(low) && low > MAX_GRADE) continue;
    const daysAgo = age(d.PublicationStartDate, opts.now);
    if (daysAgo === null || daysAgo > opts.days) continue;
    const duties = d.UserArea?.Details?.MajorDuties;
    const body = [title, d.QualificationSummary, d.UserArea?.Details?.JobSummary, Array.isArray(duties) ? duties.join(" ") : duties].filter(Boolean).join(" ");
    const keywords = skillsIn(body).slice(0, 12);
    const matched = keywords.filter((k) => covers(have, k));
    urls.add(url);
    out.push({
      title,
      company: clean(d.OrganizationName, 80),
      location: clean(d.PositionLocationDisplay, 80),
      url,
      daysAgo,
      matched,
      missing: keywords.filter((k) => !covers(have, k)),
      match: keywords.length ? Math.round((matched.length / keywords.length) * 100) : 0,
      tip: TIP,
      keywords,
      source: "usajobs",
    });
  }
  return out;
}

async function search(params: Record<string, string>): Promise<unknown> {
  const url = `${SEARCH_URL}?${new URLSearchParams(params)}`;
  const res = await fetch(url, {
    headers: { Host: "data.usajobs.gov", "User-Agent": process.env.USAJOBS_EMAIL ?? "", "Authorization-Key": process.env.USAJOBS_API_KEY ?? "" },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`usajobs ${res.status}`);
  return res.json();
}

/** Federal postings for the role, or null when USAJOBS is not set up or did not answer. */
export async function findUsaJobs(opts: { role: RoleId; location: string; remote: boolean; have: string[]; days: JobWindow }): Promise<CareerJob[] | null> {
  if (!usaJobsReady()) return null;
  const base = { Keyword: QUERY[opts.role], JobCategoryCode: IT_SERIES, DatePosted: String(opts.days), PayGradeHigh: String(MAX_GRADE), ResultsPerPage: "25", SortField: "opendate", SortDirection: "desc" };
  const queries: Record<string, string>[] = [];
  if (opts.location) queries.push({ ...base, LocationName: opts.location });
  if (opts.remote) queries.push({ ...base, RemoteIndicator: "True" });
  if (!queries.length) queries.push(base);
  const now = new Date();
  const results = await Promise.allSettled(queries.map(search));
  if (results.every((r) => r.status === "rejected")) {
    console.error("usajobs: search failed", results.map((r) => (r.status === "rejected" ? String(r.reason) : "")).join("; "));
    return null;
  }
  const seen = new Set<string>();
  return results
    .flatMap((r) => (r.status === "fulfilled" ? usaJobsFrom(r.value, opts.have, { days: opts.days, now }) : []))
    .filter((j) => (seen.has(j.url) ? false : (seen.add(j.url), true)));
}
