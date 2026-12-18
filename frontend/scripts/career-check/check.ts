/**
 * Does the resume check score and match the way the page says it does?
 *
 *   npm run check:career
 *
 * Pure logic only, no model calls: the score is computed by rule from the
 * resume's structure, so the same resume always gets the same number; a PDF
 * with no text layer scores 0 on ATS-readable; and a job only shows when its
 * link is one the web search really returned and its posted date falls in
 * the window. Rewrites never carry a number the student did not write.
 */
import { ageDays, bulletsFrom, inflatesClaim, covers, docFrom, guardRewrite, checkUrl, hitAge, jobsFrom, jobsFromHits, looksClosed, normKey, parseJson, pdfFacts, searchHits, seenUrl, trustedPosting } from "@/lib/career-check";
import { bulletParts, jobFit, jobTargets, marketSkills, scoreResume, skillsIn, targetKeywords, weakestBullets } from "@/lib/career-ats";
import { deflateSync } from "node:zlib";
import { usaJobsFrom } from "@/lib/career-usajobs";
import { applyChanges, findBullet, letterGrade, resumeText, type ResumeDoc } from "@/lib/career-check-shared";

let failures = 0;
const t = (name: string, ok: boolean, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "\x1b[32mok  \x1b[0m" : "\x1b[31mFAIL\x1b[0m"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const weakDoc: ResumeDoc = {
  name: "Sam Rivera",
  contact: ["sam@example.com"],
  sections: [
    { heading: "My Journey", entries: [{ title: "IT Help Desk", org: "Acme", where: "", dates: "2024 - Present", bullets: ["Responsible for resetting passwords.", "Helped staff with computers.", "I fixed printers."] }], lines: [] },
  ],
};
const strongDoc: ResumeDoc = {
  name: "Sam Rivera",
  contact: ["sam@example.com", "(512) 555-0142", "Austin, TX", "linkedin.com/in/samrivera", "purvex.io/p/sam"],
  sections: [
    { heading: "Education", entries: [{ title: "B.S. Information Technology", org: "State University", where: "Austin, TX", dates: "May 2026", bullets: [] }], lines: [] },
    {
      heading: "Experience",
      entries: [
        { title: "IT Help Desk", org: "Acme", where: "Austin, TX", dates: "May 2024 - Present", bullets: ["Resolved 40 tickets a week in ServiceNow, cutting average wait time for 300 staff", "Reset 25 Active Directory accounts a week using PowerShell, reducing lockout calls"] },
      ],
      lines: [],
    },
    { heading: "Projects", entries: [{ title: "SOC Home Lab", org: "PurveX", where: "", dates: "Mar 2025", bullets: ["Built a Splunk SIEM lab with 3 Windows hosts, detecting 12 simulated attacks"] }], lines: [] },
    { heading: "Certifications", entries: [], lines: ["CompTIA Security+ (2025)"] },
    { heading: "Technical Skills", entries: [], lines: ["Windows 10/11, Microsoft 365, Active Directory, account management, MFA, DNS, DHCP, PowerShell, ServiceNow ticketing, troubleshooting, hardware, remote support, documentation, customer service, Splunk", "CompTIA A+"] },
  ],
};
const targets = targetKeywords("help-desk");
const weak = scoreResume(weakDoc, { targets, pages: 1, hasText: true, source: "file" });
const strong = scoreResume(strongDoc, { targets, pages: 1, hasText: true, source: "file" });
t("targets come from the role when no posting is pasted", targets.length >= 6 && targets.length <= 20, targets.join(", "));
t("the total is the weighted sum of the areas", strong.total === Math.round(strong.areas.reduce((s, x) => s + (x.score / 10) * x.weight, 0)));
t("a strong resume outscores a weak one by far", strong.total >= 75 && weak.total < 40, `${strong.total} vs ${weak.total}`);
t("the same resume always gets the same score", scoreResume(strongDoc, { targets, pages: 1, hasText: true, source: "file" }).total === strong.total);
t("missing contact details are named", weak.areas.find((x) => x.id === "essentials")!.notes.join(" ").includes("phone"));
t("a nonstandard heading is flagged", weak.areas.find((x) => x.id === "parse")!.notes.join(" ").includes("My Journey"));
t("weak openings fail the action-verb check", weak.harvard.find((h) => h.id === "actionVerbs")?.pass === false);
t("I and my fail the pronoun check", weak.harvard.find((h) => h.id === "noPronouns")?.pass === false && strong.harvard.find((h) => h.id === "noPronouns")?.pass === true);
t("Education near the top passes", strong.harvard.find((h) => h.id === "educationTop")?.pass === true);
t("the weak resume gets fixes ranked by points", weak.fixFirst.length > 0 && weak.fixFirst.length <= 3);
t("missing keywords are the targets not found", weak.keywords.missing.length > strong.keywords.missing.length);
const scan = scoreResume(strongDoc, { targets, pages: 3, hasText: false, source: "file" });
t("no text layer scores 0 on ATS-readable", scan.areas.find((x) => x.id === "parse")?.score === 0 && /no text layer/i.test(scan.areas.find((x) => x.id === "parse")!.notes[0] ?? ""));
t("three pages fails the page check", scan.harvard.find((h) => h.id === "onePage")?.pass === false);
t("two pages passes the page check", scoreResume(strongDoc, { targets, pages: 2, hasText: true, source: "file" }).harvard.find((h) => h.id === "onePage")?.pass === true);
const gNone = scoreResume(strongDoc, { targets: [], pages: 1, hasText: true, source: "file", mode: "grade" });
const gMany = scoreResume(strongDoc, { targets: ["Kubernetes", "Terraform", "AWS", "Go", "Rust"], pages: 1, hasText: true, source: "file", mode: "grade" });
t("the grade has no keyword area and its weights add to 100", !gNone.areas.some((a) => a.id === "keywords") && gNone.areas.reduce((n, a) => n + a.weight, 0) === 100);
t("keywords the resume lacks do not lower the grade", gNone.total === gMany.total, `${gNone.total} vs ${gMany.total}`);

// Fluff: a stuffed skills line, buzzwords and claims with no real number must not read as ready.
const fluffDoc: ResumeDoc = {
  name: "Jordan Lee",
  contact: ["jordan@example.com", "(555) 123-4567", "Dallas, TX", "linkedin.com/in/jordan", "github.com/jordan"],
  sections: [
    { heading: "Summary", entries: [], lines: ["Passionate, results-driven, detail-oriented team player and self-starter."] },
    { heading: "Skills", entries: [], lines: ["Technical: SIEM, Splunk, Alert triage, Incident response, Windows Event Logs, Log analysis, MITRE ATT&CK, Phishing analysis, EDR, Wireshark, TCP/IP, Threat intelligence, Ticketing, Documentation"] },
    {
      heading: "Experience",
      entries: [
        {
          title: "Sales Associate",
          org: "Target",
          where: "Dallas, TX",
          dates: "2022 - Present",
          bullets: [
            "Managed various tasks in a fast-paced environment to protect the company 24/7.",
            "Utilized Windows 10 computers with Microsoft 365 to improve customer satisfaction.",
            "Supported staff in 2023 with excellent communication to improve team success.",
          ],
        },
      ],
      lines: [],
    },
    { heading: "Projects", entries: [], lines: [] },
    { heading: "Education", entries: [{ title: "B.S. Business", org: "State University", where: "", dates: "2022", bullets: [] }], lines: [] },
    { heading: "Certifications", entries: [], lines: ["Security+"] },
  ],
};
const socTargets = targetKeywords("soc-analyst");
const fluff = scoreResume(fluffDoc, { targets: socTargets, pages: 1, hasText: true, source: "file", verifiedCount: 4 });
const note = (g: typeof fluff, id: string) => g.areas.find((x) => x.id === id)!.notes.join(" ");
t("a keyword-stuffed resume with no matching work is not ready", fluff.total < 70, `${fluff.total} ${fluff.band}`);
t("skills only listed are named as not shown in any job", /Listed but not shown/.test(note(fluff, "keywords")) && /Splunk/.test(note(fluff, "keywords")));
t("years, versions and 24/7 are not numbers", !bulletParts("Supported Windows 10 users 24/7 since 2023 with Microsoft 365").scale && bulletParts("Resolved 40 tickets a week").scale);
t("a result no one can check is not impact", !bulletParts("Configured printers to improve customer satisfaction").impact && bulletParts("Configured MFA for 120 users, cutting lockouts by half").impact);
t("buzzwords are named", /Cut filler/.test(note(fluff, "impact")) && /team player/.test(note(fluff, "impact")));
t("an empty Projects section earns no lab credit, and unlisted lab work is named", /4 verified lab fixes are not on your resume/.test(note(fluff, "evidence")));
t("the top fix names the missing role work", /No job or project shows/.test(fluff.fixFirst[0] ?? ""), fluff.fixFirst[0]);
const shownSkill = scoreResume(strongDoc, { targets: ["Splunk", "ServiceNow", "Kubernetes"], pages: 1, hasText: true, source: "file" });
t("a skill used in a bullet is not called listed-only", !/Listed but not shown[^/]*Splunk/.test(note(shownSkill, "keywords")));
t("the grade never suggests adding keywords", !gMany.fixPlan.some((f) => f.area === "keywords"));
const sMany = scoreResume(strongDoc, { targets: ["Kubernetes", "Terraform", "AWS", "Go", "Rust"], pages: 1, hasText: true, source: "file" });
t("scan still scores keyword match", sMany.areas.some((a) => a.id === "keywords") && sMany.total < scoreResume(strongDoc, { targets: [], pages: 1, hasText: true, source: "file" }).total + 1);
const jdTargets = targetKeywords("help-desk", { jobDescription: "We need Splunk, Python, AWS, Azure, Linux and Wireshark experience, plus Security+ and strong ticketing in ServiceNow." });
t("a pasted posting sets its own keywords", jdTargets.includes("AWS") || jdTargets.some((k) => /aws/i.test(k)), jdTargets.join(", "));

const harvardDoc: ResumeDoc = { ...strongDoc, sections: [...strongDoc.sections.filter((x) => x.heading !== "Technical Skills"), { heading: "ADDITIONAL", entries: [], lines: ["Technical: Splunk, PowerShell, Active Directory", "Interests: CTFs"] }] };
const hs = scoreResume(harvardDoc, { targets, pages: 1, hasText: true, source: "file" });
t("Harvard's ADDITIONAL heading is standard and counts as Skills", !hs.areas.find((x) => x.id === "parse")!.notes.join(" ").match(/ADDITIONAL|Skills section/), hs.areas.find((x) => x.id === "parse")!.notes.join(" | "));
const certNotes = scoreResume(weakDoc, { targets: ["Splunk", "GIAC GCIH", "Certified Ethical Hacker", "Security+"], pages: 1, hasText: true, source: "file" }).areas.find((x) => x.id === "keywords")!.notes;
t("missing certifications are listed apart from skills to add", certNotes.some((n) => n.startsWith("Add if") && n.includes("Splunk") && !n.includes("GCIH")) && certNotes.some((n) => n.includes("GIAC GCIH") && n.includes("Certified Ethical Hacker") && n.includes("Security+")), certNotes.join(" | "));
t("area notes end with no period", strong.areas.concat(weak.areas).every((x) => x.notes.every((n) => !/\.$/.test(n))));

const bp = bulletParts("Resolved 40 tickets a week in ServiceNow, cutting wait time");
t("a strong bullet carries all four parts", bp.what && bp.how && bp.scale && bp.impact, JSON.stringify(bp));
t("a weak opening is caught", bulletParts("Responsible for resetting passwords").weak && !bulletParts("Responsible for resetting passwords").what);
t("weakest bullets come first", weakestBullets(strongDoc, 1).length <= 1 && weakestBullets(weakDoc)[0] !== undefined);

const originals = ["Monitored alerts", "Reset passwords for 200 users"];
const rb = bulletsFrom({ bullets: [{ i: 0, rewrite: "Triaged 500 alerts a week in Splunk", why: "Adds tool" }, { i: 0, rewrite: "dup" }, { i: 9, rewrite: "out of range" }, { i: 1, rewrite: "Reset passwords for 200 users in Active Directory" }] }, originals, []);
t("rewrites pair by index; repeats and bad indexes are dropped", rb.length === 2 && rb[0].original === "Monitored alerts" && rb[1].original === originals[1]);
t("every rewrite runs through the guard", rb[0].guarded && rb[0].rewrite === "Triaged [number] alerts a week in Splunk" && !rb[1].guarded, rb[0].rewrite);
t("no reply means no bullets, not a crash", bulletsFrom(null, originals, []).length === 0);

// The honesty guard: a number the student never wrote becomes a blank.
const g1 = guardRewrite("Helped fix computers for staff", "Resolved 150+ hardware and software tickets for 40 staff, cutting wait time 30%", []);
t("invented numbers become blanks", g1.guarded && !/\d/.test(g1.text), g1.text);
const g2 = guardRewrite("Reset passwords for 200 users in Active Directory", "Reset passwords for 200 users in Active Directory, cutting [hours saved] of lockout time", []);
t("the student's own numbers stay", !g2.guarded && g2.text.includes("200 users"), g2.text);
const g3 = guardRewrite("Built a lab", "Built a Windows Server 2022 lab with 3 hosts, joined to AD over 802.1X", ["Built domain controller on Windows Server 2022 with 3 hosts"]);
t("verified lab numbers and names like 802.1X stay", !g3.guarded && g3.text.includes("3 hosts") && g3.text.includes("802.1X"), g3.text);
const g4 = guardRewrite("Wrote scripts", "Wrote 1,200 lines of PowerShell, saving [hours saved] a week", []);
t("comma numbers are caught too", g4.guarded && g4.text.startsWith("Wrote [number] lines"), g4.text);

t("normKey folds case, punctuation and parentheses", normKey("Active Directory (AD)") === "active directory");
t("covers matches containment both ways", covers(["Splunk Enterprise"], "Splunk") && covers(["SIEM"], "SIEM tools") && !covers(["Linux"], "Windows Server"));
t("covers ignores tiny fragments", !covers(["IT"], "Security"));
t("Security does not count as Security+", !covers(["Security", "Network Security"], "Security+"));
t("Windows does not count as Windows Server", !covers(["Windows 10"], "Windows Server"));
t("CompTIA Security+ counts as Security+", covers(["CompTIA Security+"], "Security+"));
t("generic words around a skill still match", covers(["Python"], "Python experience") && covers(["SIEM"], "knowledge of SIEM tools"));

const NOW = new Date("2026-12-14T15:00:00Z");
const seen = new Map(["a", "b", "c", "d", "e", "f", "g", "h"].map((x) => [`https://jobs.example.com/${x}`, x]));
const jobs = jobsFrom(
  {
    jobs: [
      { title: "SOC Analyst I", company: "Acme", url: "https://jobs.example.com/a", postedDate: "2026-12-12", keywords: ["Splunk", "SIEM", "Security+", "Python"] },
      { title: "Made-up", company: "Ghost", url: "https://invented.example.com/x", postedDate: "2026-12-13", keywords: ["Splunk"] },
      { title: "Dup", company: "Acme", url: "https://jobs.example.com/a", postedDate: "2026-12-12", keywords: [] },
      { title: "Analyst", company: "Beta", url: "https://jobs.example.com/b", postedDate: "2026-12-10", keywords: ["Splunk", "SIEM"] },
      { title: "Old", company: "Stale", url: "https://jobs.example.com/c", postedDate: "2026-10-01", keywords: ["Splunk"] },
      { title: "Undated", company: "Vague", url: "https://jobs.example.com/d", keywords: ["Splunk"] },
      { title: "Newer twin", company: "Gamma", url: "https://jobs.example.com/e", postedDate: "2026-12-14", keywords: ["Splunk", "SIEM"] },
      { title: "Bad date", company: "Future", url: "https://jobs.example.com/f", postedDate: "2027-03-01", keywords: ["Splunk"] },
      { title: "No employer", url: "https://jobs.example.com/g", postedDate: "2026-12-13", keywords: ["Splunk"] },
      { title: "Board as employer", company: "Indeed", url: "https://jobs.example.com/h", postedDate: "2026-12-13", keywords: ["Splunk"] },
    ],
  },
  seen,
  ["Splunk", "SIEM tools"],
  { days: 7, now: NOW },
);
t("a job whose link the search never returned is dropped", !jobs.some((j) => j.company === "Ghost"));
t("a repeated link shows once", jobs.filter((j) => j.url.endsWith("/a")).length === 1);
t("match is the share of the posting's keywords covered", jobs.find((j) => j.company === "Acme")?.match === 50);
t("best match first, newer first on a tie", jobs[0]?.company === "Gamma" && jobs[1]?.company === "Beta" && jobs[0].match === 100, jobs.map((j) => j.company).join(","));
t("a posting older than the window is dropped", !jobs.some((j) => j.company === "Stale"));
t("a posting with no date is kept as undated, after the dated ones", jobs.at(-1)?.company === "Vague" && jobs.at(-1)?.daysAgo === null, jobs.map((j) => j.company).join(","));
t("a posting with no employer is dropped", !jobs.some((j) => j.title === "No employer"));
t("a job board is never shown as the employer", !jobs.some((j) => j.company === "Indeed"));
t("a date months ahead is dropped", !jobs.some((j) => j.company === "Future"));
t("age is counted in days", jobs.find((j) => j.company === "Acme")?.daysAgo === 2);
const day = jobsFrom({ jobs: [{ title: "A", company: "Acme", url: "https://jobs.example.com/a", postedDate: "2026-12-12", keywords: [] }, { title: "E", company: "Gamma", url: "https://jobs.example.com/e", postedDate: "2026-12-14", keywords: [] }] }, seen, [], { days: 1, now: NOW });
t("the 24-hour window keeps only today and yesterday", day.length === 1 && day[0].title === "E");
t("ageDays rejects junk", ageDays("last week", NOW) === null && ageDays("2026-12-15", NOW) === 0 && ageDays("2026-11-14", NOW) === 30);
t("missing lists what the resume lacks", JSON.stringify(jobs.find((j) => j.company === "Acme")?.missing) === JSON.stringify(["Security+", "Python"]));

// Raw search results stand in when the model's list fails.
const hitBlocks = [{ type: "web_search_tool_result", content: [
  { type: "web_search_result", url: "https://www.linkedin.com/jobs/view/soc-analyst-at-acme-4012345678", title: "Acme hiring SOC Analyst I in Austin, TX | LinkedIn", page_age: "3 days ago" },
  { type: "web_search_result", url: "https://www.indeed.com/q-soc-analyst-jobs.html", title: "1,204 SOC Analyst jobs in Austin, TX - Indeed", page_age: "1 day ago" },
  { type: "web_search_result", url: "https://boards.greenhouse.io/beta/jobs/5551234", title: "Junior Security Analyst - Beta - Remote", page_age: "5 days ago" },
  { type: "web_search_result", url: "https://boards.greenhouse.io/delta/jobs/7771234", title: "SOC Analyst - Delta - Remote", page_age: "" },
  { type: "web_search_result", url: "https://www.dice.com/job-detail/abc-123", title: "Cybersecurity Analyst (Splunk) - Gamma - Dallas, TX | Dice", page_age: "2 months ago" },
  { type: "web_search_result", url: "https://example.com/blog/how-to-get-a-soc-job", title: "How to get a SOC job", page_age: "1 day ago" },
] }];
const hits = searchHits(hitBlocks);
t("search results are read with link, title and age", hits.length === 6 && hits[0].age === "3 days ago");
const fromHits = jobsFromHits(hits, ["Splunk"], { days: 7, now: NOW });
t("single postings are kept, list pages and blogs are not", fromHits.map((j) => j.url.split("/")[2]).join(",") === "www.linkedin.com,boards.greenhouse.io,boards.greenhouse.io", fromHits.map((j) => j.url).join(" "));
t("a 'X hiring Y in Z' title splits into role, company and place", fromHits[0]?.title === "SOC Analyst I" && fromHits[0].company === "Acme" && fromHits[0].location === "Austin, TX", JSON.stringify(fromHits[0]));
t("a dashed title splits the same way", fromHits[1]?.title === "Junior Security Analyst" && fromHits[1].company === "Beta" && fromHits[1].location === "Remote");
t("page age dates the posting", fromHits[0]?.daysAgo === 3 && fromHits[1]?.daysAgo === 5);
t("a result with no page age is kept as undated", fromHits.find((j) => j.company === "Delta")?.daysAgo === null);
t("a posting older than the window is dropped from the results too", !fromHits.some((j) => j.company === "Gamma"));
t("a 404 or 410 link is closed", looksClosed(404, "", "https://x.example.com/j/1", "") && looksClosed(410, "", "https://x.example.com/j/1", ""));
t("a posting that redirects to a search page is closed", looksClosed(200, "https://www.linkedin.com/jobs/search?keywords=soc", "https://www.linkedin.com/jobs/view/123", ""));
t("a 'no longer accepting applications' banner is closed", looksClosed(200, "https://www.linkedin.com/jobs/view/123", "https://www.linkedin.com/jobs/view/123", "<div>No longer accepting applications</div>"));
t("an open posting is not closed", !looksClosed(200, "https://boards.greenhouse.io/beta/jobs/5551234", "https://boards.greenhouse.io/beta/jobs/5551234", "<h1>Junior Security Analyst</h1><button>Apply</button>"));
t("a closed Greenhouse posting sent to the careers home is closed", looksClosed(200, "https://careers.airbnb.com/positions/", "https://boards.greenhouse.io/airbnb/jobs/5551234", ""));
t("a Dice 'Job Not Found' page is closed", looksClosed(200, "https://www.dice.com/job-detail/abc", "https://www.dice.com/job-detail/abc", "<title>Job Not Found | Dice.com</title>"));
t("a redirect that keeps the posting id is not closed", !looksClosed(200, "https://www.linkedin.com/jobs/view/soc-analyst-at-acme-4012345678", "https://www.linkedin.com/jobs/view/4012345678", ""));
t("checkable sites are shown", ["https://www.linkedin.com/jobs/view/4012345678", "https://boards.greenhouse.io/beta/jobs/5551234", "https://job-boards.greenhouse.io/beta/jobs/5551234", "https://jobs.lever.co/acme/0a1b2c3d-4e5f-6789-abcd-ef0123456789", "https://jobs.ashbyhq.com/ramp/0a1b2c3d-4e5f-6789-abcd-ef0123456789", "https://acme.wd5.myworkdayjobs.com/en-US/External/job/Austin-TX/SOC-Analyst_JR123456", "https://jobs.smartrecruiters.com/Visa/744000012345678", "https://careers-acme.icims.com/jobs/12345/soc-analyst/job", "https://www.dice.com/job-detail/0a1b2c3d-4e5f-6789-abcd-ef0123456789", "https://www.clearancejobs.com/jobs/8123456/soc-analyst", "https://www.usajobs.gov/job/812345600"].every(trustedPosting));
t("boards that refuse a link check are not shown", !["https://www.indeed.com/viewjob?jk=1234567890abcdef", "https://www.glassdoor.com/job-listing/soc-JV_KO0,3.htm?jl=1009", "https://www.ziprecruiter.com/c/Acme/Job/SOC/-in-Austin,TX?jid=abc", "https://www.simplyhired.com/job/abc", "https://acme.com/careers/soc-analyst-12345", "http://www.linkedin.com/jobs/view/4012345678"].some(trustedPosting));
t("Greenhouse is checked through its API", checkUrl("https://boards.greenhouse.io/beta/jobs/5551234?gh_src=x") === "https://boards-api.greenhouse.io/v1/boards/beta/jobs/5551234");
t("Workday is checked through its job API", checkUrl("https://acme.wd5.myworkdayjobs.com/en-US/External/job/Austin-TX/SOC-Analyst_JR123456") === "https://acme.wd5.myworkdayjobs.com/wday/cxs/acme/External/job/Austin-TX/SOC-Analyst_JR123456");
t("other sites are checked at the posting itself", checkUrl("https://jobs.lever.co/acme/0a1b2c3d-4e5f-6789-abcd-ef0123456789") === "https://jobs.lever.co/acme/0a1b2c3d-4e5f-6789-abcd-ef0123456789");
t("a fenced JSON reply is read", parseJson('Here you go:\n```json\n{"bullets":[{"i":0}]}\n```')?.bullets !== undefined);
t("a stray brace after the JSON does not break it", (parseJson('{"bullets":[]} Note: fill the {placeholders}') as { bullets?: unknown[] } | null)?.bullets?.length === 0);
t("a reply with no JSON is null", parseJson("Sorry, I can't help with that.") === null);
t("page ages read as days", hitAge("2 weeks ago", NOW) === 14 && hitAge("an hour ago", NOW) === 0 && hitAge("Dec 10, 2026", NOW) === 4 && hitAge("soon", NOW) === null);

// The market grade: skills counted across postings, then a letter.
const postings = [
  { keywords: ["Splunk", "SIEM tools", "Security+"] },
  { keywords: ["splunk", "SIEM", "Python"] },
  { keywords: ["Splunk", "Wireshark", "Security+"] },
  { keywords: ["SIEM", "Security+", "Splunk", "Splunk"] },
  { keywords: ["Python", "Nmap"] },
  { keywords: ["Splunk", "Security+"] },
];
const market = marketSkills(postings, ["soc-analyst"]);
const countOf = (k: string) => market.find((x) => x.skill === k)?.count;
t("a skill counts once per posting, by its dictionary name", countOf("Splunk") === 5 && countOf("SIEM") === 3, JSON.stringify(market.slice(0, 5)));
t("the most asked skill comes first", market[0]?.skill === "Splunk");
t("a skill in only one of six postings is not a requirement", !countOf("Wireshark") && !countOf("Nmap"));
t("the role's core skills fill in, marked as no posting", market.length >= 12 && market.some((x) => x.count === 0));
t("few postings keep every skill they name", marketSkills([{ keywords: ["Wireshark"] }], ["soc-analyst"])[0]?.skill === "Wireshark");
t("letters follow the score bands", letterGrade(92) === "A" && letterGrade(85) === "A" && letterGrade(80) === "B" && letterGrade(65) === "C" && letterGrade(50) === "D" && letterGrade(30) === "F");

const seenMap = new Map([["https://www.linkedin.com/jobs/view/123/", "x"], ["https://jobs.example.com/a?id=7", "y"]]);
t("a link matches despite a dropped slash, www or tracking tag", seenUrl(seenMap, "https://linkedin.com/jobs/view/123?utm_source=x") === "https://www.linkedin.com/jobs/view/123/");
t("a different job id is not the same link", seenUrl(seenMap, "https://jobs.example.com/a?id=8") === "" && seenUrl(seenMap, "https://invented.example.com/a") === "");

const chrono = (heading: string) =>
  scoreResume({ name: "A", contact: [], sections: [{ heading, entries: [{ title: "Old", org: "X", where: "", dates: "2021 - 2022", bullets: ["Built a lab"] }, { title: "New", org: "Y", where: "", dates: "2024 - Present", bullets: ["Built a lab"] }], lines: [] }] }, { targets: [], pages: 1, hasText: true, source: "file" }).harvard.find((h) => h.id === "reverseChron")?.pass;
t("oldest job first fails newest-first", chrono("Experience") === false);
t("projects in any order do not fail newest-first", chrono("Projects") === null);
t("Harvard labels carry no periods", scoreResume(strongDoc, { targets, pages: 3, hasText: true, source: "file" }).harvard.every((h) => !/\.$/.test(h.label) && !/\.$/.test(h.note)));
t("lines under Experience count as bullets to rewrite", weakestBullets({ name: "A", contact: [], sections: [{ heading: "Experience", entries: [], lines: ["Helped staff with computer problems"] }] }).length === 1);

// USAJOBS: official listings, entry-level only, dated and linked.
const gov = usaJobsFrom(
  {
    SearchResult: {
      SearchResultItems: [
        { MatchedObjectDescriptor: { PositionTitle: "IT Specialist (INFOSEC)", PositionURI: "https://www.usajobs.gov/job/111", OrganizationName: "Army", PositionLocationDisplay: "Fort Meade, MD", PublicationStartDate: "2026-12-12T00:00:00.0000", QualificationSummary: "Experience with SIEM tools, Splunk, incident response and Windows Event Logs. Security+ required.", UserArea: { Details: { LowGrade: "7" } } } },
        { MatchedObjectDescriptor: { PositionTitle: "Supervisory IT Specialist", PositionURI: "https://www.usajobs.gov/job/222", PublicationStartDate: "2026-12-12", QualificationSummary: "SIEM", UserArea: { Details: { LowGrade: "14" } } } },
        { MatchedObjectDescriptor: { PositionTitle: "Old posting", PositionURI: "https://www.usajobs.gov/job/333", PublicationStartDate: "2026-10-01", QualificationSummary: "SIEM" } },
        { MatchedObjectDescriptor: { PositionTitle: "Off-site link", PositionURI: "https://evil.example.com/job", PublicationStartDate: "2026-12-12", QualificationSummary: "SIEM" } },
        { MatchedObjectDescriptor: { PositionTitle: "No date", PositionURI: "https://www.usajobs.gov/job/444", QualificationSummary: "SIEM" } },
      ],
    },
  },
  ["Splunk"],
  { days: 7, now: NOW },
);
t("USAJOBS keeps the dated, entry-level, usajobs.gov posting only", gov.length === 1 && gov[0].url.endsWith("/111"), gov.map((j) => j.title).join(","));
t("USAJOBS keywords come from the posting's own text", ["SIEM", "Splunk", "Incident response", "Security+"].every((k) => gov[0]?.keywords.includes(k)), gov[0]?.keywords.join(", "));
t("USAJOBS jobs are tagged and matched", gov[0]?.source === "usajobs" && gov[0].matched.includes("Splunk") && gov[0].daysAgo === 2);
t("a junk USAJOBS reply is empty, not a crash", usaJobsFrom(null, [], { days: 7, now: NOW }).length === 0 && usaJobsFrom({ SearchResult: {} }, [], { days: 7, now: NOW }).length === 0);
t("web jobs carry their keywords and source", jobs[0]?.source === "web" && jobs[0].keywords.length > 0);

// Aiming the scan at one posting.
const jt = jobTargets(["SIEM tools", "Splunk Enterprise", "siem", "Security+", "an extremely long requirement phrase nobody searches for"]);
t("a posting's keywords map onto known skills, once each", jt.includes("SIEM") && jt.includes("Splunk") && jt.filter((k) => k === "SIEM").length === 1 && jt.length === 3, jt.join(", "));
t("a picked posting sets the scan targets", JSON.stringify(targetKeywords("help-desk", { jobKeywords: ["SIEM", "Splunk", "EDR", "Python"] })) === JSON.stringify(jobTargets(["SIEM", "Splunk", "EDR", "Python"])));
t("too few posting keywords fall back to the role", targetKeywords("help-desk", { jobKeywords: ["Python"] }).length >= 6);
const fit = jobFit(strongDoc, ["Splunk", "SIEM tools", "Kubernetes"]);
t("job fit reads the resume as it stands", fit.matched.includes("Splunk") && fit.matched.includes("SIEM tools") && fit.missing.includes("Kubernetes") && fit.match === 67, JSON.stringify(fit));

const textPdf = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Pages /Kids [2 0 R] >>\n2 0 obj << /Type /Page /Resources << /Font << /F1 3 0 R >> >> >>\n");
const scanPdf = Buffer.from("%PDF-1.4\n<< /Type /Page >> << /Type /Page >> << /XObject << /Im1 4 0 R >> >>");
t("page count skips /Pages", pdfFacts(textPdf).pages === 1, String(pdfFacts(textPdf).pages));
t("a PDF with fonts has text", pdfFacts(textPdf).hasText === true);
t("an image-only PDF has none", pdfFacts(scanPdf).hasText === false && pdfFacts(scanPdf).pages === 2);

// Applying changes: the right line changes, nothing else does.
const doc: ResumeDoc = {
  name: "Sam Rivera",
  contact: ["sam@example.com", "Austin, TX"],
  sections: [
    { heading: "Experience", entries: [{ title: "IT Help Desk", org: "Acme", where: "Austin, TX", dates: "2024 - Present", bullets: ["Responsible for resetting passwords for staff.", "Fixed computers."] }], lines: [] },
    { heading: "Technical Skills", entries: [], lines: ["Windows, Active Directory, Splunk"] },
    { heading: "Education", entries: [{ title: "B.S. Information Technology", org: "State University", where: "", dates: "May 2026", bullets: [] }], lines: [] },
  ],
};
t("a quoted bullet is found despite punctuation", JSON.stringify(findBullet(doc, "Responsible for resetting passwords for staff")) === JSON.stringify({ s: 0, e: 0, b: 0 }));
t("an unrelated line is not matched", findBullet(doc, "Led a cloud migration for 3 regions") === null);
const ap = applyChanges(doc, [{ original: "Responsible for resetting passwords for staff.", text: "Reset 40 passwords a week in Active Directory" }, { original: "Built a SIEM pipeline", text: "x" }], ["Splunk", "SIEM", "Wireshark"], { educationFirst: true });
t("the applied rewrite replaces its bullet", ap.doc.sections.find((x) => x.heading === "Experience")?.entries[0].bullets[0] === "Reset 40 passwords a week in Active Directory");
t("other bullets are untouched", ap.doc.sections.find((x) => x.heading === "Experience")?.entries[0].bullets[1] === "Fixed computers.");
t("a change with no matching line is counted, not guessed", ap.missed === 1);
t("only new skills are added", ap.doc.sections.find((x) => x.heading === "Technical Skills")?.lines[1] === "SIEM, Wireshark", JSON.stringify(ap.doc.sections.find((x) => x.heading === "Technical Skills")?.lines));
t("Education moves to the top when asked", ap.doc.sections[0].heading === "Education");
t("highlights follow the moved sections", ap.changed.has("1.0.0") && ap.changed.has("2.lines.1"), [...ap.changed].join(" "));
t("the original resume is not mutated", doc.sections[0].entries[0].bullets[0].startsWith("Responsible"));
t("plain text keeps every section", /EXPERIENCE[\s\S]*TECHNICAL SKILLS[\s\S]*EDUCATION/.test(resumeText(doc)));
t("docFrom drops empty sections and needs a name", docFrom({ name: "", sections: doc.sections }) === null && docFrom({ name: "A", sections: [{ heading: "Empty", entries: [], lines: [] }, ...doc.sections] })?.sections.length === 3);

// ── Words that look like skills ──────────────────────────────────────────
t("event IDs are event logs, not IDS", !skillsIn("Reviewed Windows event IDs 4625 and 4740").includes("IDS/IPS"), skillsIn("Reviewed Windows event IDs 4625 and 4740").join(","));
t("event IDs still count as Windows event logs", skillsIn("Reviewed Windows event IDs 4625").includes("Windows Event Logs"));
t("blocked IPs is not IPS", !skillsIn("Blocked malicious IPs on the firewall").includes("IDS/IPS"));
t("IDS/IPS itself still counts", skillsIn("Tuned IDS/IPS rules").includes("IDS/IPS"));
t("information exchange is not Exchange", !skillsIn("Supported information exchange between departments").includes("Exchange"));
t("Exchange Online still counts", skillsIn("Migrated mailboxes to Exchange Online").includes("Exchange"));
t("Six Sigma is not Sigma rules", !skillsIn("Six Sigma Green Belt").includes("Sigma"));
t("lambda expressions are not AWS Lambda", !skillsIn("Used lambda expressions in Python").includes("AWS Lambda"));

// ── Format checks that only apply sometimes ──────────────────────────────
const changer: ResumeDoc = {
  name: "Jordan Lee",
  contact: ["jordan@example.com", "(555) 123-4567", "Austin, TX", "linkedin.com/in/jordan"],
  sections: [
    { heading: "Experience", entries: [{ title: "Store Manager", org: "Target", where: "", dates: "Jan 2021 - Present", bullets: ["Provided Tier I support for 40 store users"] }, { title: "Sales Associate", org: "Best Buy", where: "", dates: "Jun 2018 - Dec 2020", bullets: ["Diagnosed hardware issues for 15 walk-in customers a day"] }], lines: [] },
    { heading: "Skills", entries: [], lines: ["Active Directory, Windows 10/11"] },
    { heading: "Education", entries: [{ title: "B.S. Business", org: "Texas State University", where: "", dates: "2018", bullets: [] }], lines: [] },
  ],
};
const ch = scoreResume(changer, { targets: ["Active Directory"], pages: 1, hasText: true, source: "file", mode: "grade" });
const check = (g: typeof ch, id: string) => g.harvard.find((h) => h.id === id)?.pass;
t("a graduation year does not break date consistency", check(ch, "consistent") === true);
t("Education at the bottom is fine years after school", check(ch, "educationTop") === null);
const student: ResumeDoc = { ...changer, sections: changer.sections.map((s) => (s.heading === "Education" ? { ...s, entries: [{ ...s.entries[0], dates: "Expected May 2027" }] } : s)) };
t("a current student still gets the Education check", check(scoreResume(student, { targets: [], pages: 1, hasText: true, source: "file", mode: "grade" }), "educationTop") === false);
t("Tier I is not a first-person word", check(ch, "noPronouns") === true);
const firstPerson: ResumeDoc = { ...changer, sections: [{ heading: "Experience", entries: [{ title: "Tech", org: "Acme", where: "", dates: "2024", bullets: ["I fixed printers for 20 users"] }], lines: [] }] };
t("I in a bullet is still caught", check(scoreResume(firstPerson, { targets: [], pages: 1, hasText: true, source: "file", mode: "grade" }), "noPronouns") === false);

t("security IDS sensors still count as IDS", skillsIn("Configured security IDS sensors on 2 subnets").includes("IDS/IPS"));

// ── Rewrites of lines read without bullets ───────────────────────────────
const lineDoc: ResumeDoc = {
  name: "Ari Chen",
  contact: ["ari@example.com"],
  sections: [
    { heading: "Projects", entries: [], lines: ["Built a home lab with Active Directory and two Windows clients"] },
    { heading: "Skills", entries: [], lines: ["Active Directory, Windows Server, PowerShell"] },
  ],
};
const lineFix = applyChanges(lineDoc, [{ original: "Built a home lab with Active Directory and two Windows clients", text: "Built an Active Directory home lab with [number] Windows clients" }], []);
t("a rewrite of a line under Projects is applied", lineFix.missed === 0 && lineFix.doc.sections[0].lines[0].startsWith("Built an Active Directory home lab"), JSON.stringify(lineFix.doc.sections[0].lines));
t("an applied line is highlighted", lineFix.changed.has("0.lines.0"));
t("a skills line is never taken for a bullet", findBullet(lineDoc, "Active Directory, Windows Server, PowerShell") === null);

// ── Headings real resumes use ────────────────────────────────────────────
const oneSection = (heading: string): ResumeDoc => ({ name: "A B", contact: ["a@b.co"], sections: [{ heading, entries: [{ title: "T", org: "O", where: "", dates: "2024", bullets: ["Configured Splunk alerts for 30 hosts"] }], lines: [] }] });
const renameNote = (heading: string) => scoreResume(oneSection(heading), { targets: ["Splunk"], pages: 1, hasText: true, source: "file", mode: "scan" }).areas.find((a) => a.id === "parse")!.notes.some((n) => n.startsWith("Rename"));
for (const h of ["Leadership & Activities", "Work History", "Volunteer Work", "Military Experience", "Summary of Qualifications", "Relevant Coursework", "Technical Proficiencies", "Languages"]) t(`"${h}" is a heading an ATS reads`, !renameNote(h));
t("a creative heading still gets the rename note", renameNote("What I Bring"));
const itExp = scoreResume(oneSection("Information Technology Experience"), { targets: ["Splunk"], pages: 1, hasText: true, source: "file", mode: "scan" });
t("Information Technology Experience is work, so its skills count in full", itExp.areas.find((a) => a.id === "keywords")!.score === 10);

// ── Bullets that are facts, not work ─────────────────────────────────────
const gradStudent: ResumeDoc = {
  name: "Maya Ortiz",
  contact: ["maya@example.com", "(555) 222-3333", "Remote", "linkedin.com/in/maya"],
  sections: [
    { heading: "Education", entries: [{ title: "B.S. Cybersecurity", org: "USF", where: "", dates: "Expected May 2026", bullets: ["GPA: 3.8/4.0", "Relevant coursework: Network Security, Digital Forensics", "Dean's List, 4 semesters"] }], lines: [] },
    { heading: "Experience", entries: [{ title: "IT Intern", org: "City of Tampa", where: "", dates: "May 2025 - Aug 2025", bullets: ["Resolved 120+ tickets using ServiceNow, cutting average wait by 20%", "Reset passwords in Active Directory for 300 staff"] }], lines: [] },
    { heading: "Certifications", entries: [{ title: "CompTIA Security+", org: "CompTIA", where: "", dates: "Jan 2025", bullets: ["Covers threats, architecture and incident response"] }], lines: [] },
  ],
};
const gs = scoreResume(gradStudent, { targets: [], pages: 1, hasText: true, source: "file", mode: "grade" });
t("a GPA or coursework line is not graded as a work bullet", !gs.areas.find((a) => a.id === "impact")!.notes.some((n) => /action verb/.test(n)), JSON.stringify(gs.areas.find((a) => a.id === "impact")!.notes));
t("only work bullets are picked for rewrites", weakestBullets(gradStudent).every((b) => !/GPA|coursework|Dean|Covers/.test(b)), JSON.stringify(weakestBullets(gradStudent)));
t("Reset opens with an action verb", bulletParts("Reset passwords in Active Directory for 300 staff").verb);
t("Remote with a capital R is a location", !gs.areas.find((a) => a.id === "essentials")!.notes.some((n) => /city/.test(n)));

// ── Career changers' last jobs, and skills under other names ─────────────
t("ER patient triage is not alert triage", !skillsIn("Triaged 30 patients per shift in the ER").includes("Alert triage"));
t("alert triage still counts", skillsIn("Triaged 40 SIEM alerts daily").includes("Alert triage"));
t("selling concert tickets is not ticketing", !skillsIn("Sold concert tickets and handled refunds").includes("Ticketing"));
t("closing tickets still counts", skillsIn("Closed 25 tickets per week").includes("Ticketing"));
t("a hardware store is not hardware support", !skillsIn("Stocked shelves at a hardware store").includes("Hardware"));
t("the public defender is not Microsoft Defender", !skillsIn("Paralegal at the public defender's office").includes("Microsoft Defender"));
t("MySQL and PostgreSQL count as SQL", skillsIn("Wrote MySQL queries").includes("SQL") && skillsIn("Tuned PostgreSQL indexes").includes("SQL"));
t("Proxmox and VirtualBox count as virtualization", skillsIn("Ran a Proxmox cluster").includes("Virtualization") && skillsIn("Built labs in VirtualBox").includes("Virtualization"));
t("a posting's 'in compliance with' boilerplate is not a Compliance requirement", !targetKeywords("soc-analyst", { jobDescription: "Monitor SIEM alerts in Splunk and triage incidents with Wireshark and Security+. Accommodation in compliance with the ADA." }).includes("Compliance"));

// ── Tool lists under projects ────────────────────────────────────────────
const toolsDoc: ResumeDoc = { name: "Ari", contact: ["a@b.co"], sections: [{ heading: "Projects", entries: [{ title: "SOC Home Lab", org: "", where: "", dates: "2025", bullets: ["Deployed Wazuh to monitor 4 endpoints and wrote 6 detection rules", "Tools: Wazuh, Sysmon, Splunk, Ubuntu, Windows Server", "Built dashboards, alerts, reports, and runbooks for 3 teams"] }], lines: ["Technologies used: Python, Wireshark, Nmap, Zeek, Suricata"] }] };
const toolPicks = weakestBullets(toolsDoc);
t("a tools list is never picked for a rewrite", toolPicks.every((b) => !/^(Tools|Technologies)/.test(b)), JSON.stringify(toolPicks));
t("a real bullet full of commas is still graded", toolPicks.includes("Built dashboards, alerts, reports, and runbooks for 3 teams") || bulletParts("Built dashboards, alerts, reports, and runbooks for 3 teams").score === 1);

// ── The reader keeps a full two-page resume ──────────────────────────────
const longRead = docFrom({ name: "Lee", contact: Array.from({ length: 8 }, (_, i) => `item ${i}`), sections: [{ heading: "Experience", entries: Array.from({ length: 15 }, (_, i) => ({ title: `Role ${i}`, org: "Org", bullets: Array.from({ length: 14 }, (_, j) => `Did thing ${j}`) })), lines: [] }] });
t("15 jobs of 14 bullets each are all kept", longRead?.sections[0].entries.length === 15 && longRead.sections[0].entries.every((e) => e.bullets.length === 14));
t("8 contact items are all kept", longRead?.contact.length === 8);

// ── The honesty guard leaves names alone ─────────────────────────────────
for (const [orig, rw] of [["Monitored alerts around the clock", "Monitored SIEM alerts 24/7"], ["Supported 40 users", "Supported 40 users on Microsoft 365 and Windows 11"], ["Reset passwords", "Reset passwords for the Tier 1 queue"], ["Studied for Security+", "Studying for CompTIA Security+ (SY0-701)"]] as const)
  t(`a product or schedule number is not blanked: ${rw}`, guardRewrite(orig, rw, []).text === rw, guardRewrite(orig, rw, []).text);
t("a made-up count is still blanked", guardRewrite("Fixed switches", "Fixed 3 switches", []).text === "Fixed [number] switches");

// ── Rewrites never inflate the student's claim ───────────────────────────
t("studying for a cert never becomes earning it", inflatesClaim("Studied for Security+", "Earned CompTIA Security+", []));
t("a cert the student never named is not added", inflatesClaim("Fixed computers", "Resolved hardware issues as an A+ certified technician", []));
t("helped never becomes led", inflatesClaim("Helped the team with onboarding", "Led onboarding for new hires", []));
t("a cert they earned stays earned", !inflatesClaim("Earned Security+ in 2025", "Earned CompTIA Security+ in 2025", []));
t("leading they did stays led", !inflatesClaim("Led a team of 4 on the help desk", "Led a 4-person help desk team", []));
t("managing accounts is not managing people", !inflatesClaim("Handled user accounts", "Managed user accounts in Active Directory", []));
t("an inflating rewrite is dropped", bulletsFrom({ bullets: [{ i: 0, rewrite: "Earned CompTIA Security+ certification", why: "" }] }, ["Studied for Security+"], []).length === 0);

// ── Job results read the way each site writes them ───────────────────────
const jnow = new Date("2026-12-18T12:00:00Z");
t("'30+ days ago' is at least 30 days, not unknown", hitAge("30+ days ago", jnow) === 30);
t("'Posted 2 days ago' is read", hitAge("Posted 2 days ago", jnow) === 2);
t("'Just posted' is today", hitAge("Just posted", jnow) === 0);
const parsed = jobsFromHits([
  { url: "https://jobs.lever.co/acme/0f8fad5b-d9cb-469f-a165-70867728950e", title: "Acme - Help Desk Technician", age: "" },
  { url: "https://boards.greenhouse.io/acme/jobs/1234567", title: "Job Application for IT Support Specialist at Acme Corp", age: "" },
  { url: "https://www.dice.com/job-detail/abc", title: "Cybersecurity Analyst - Remote | Dice.com", age: "1 day ago" },
], [], { days: 30, now: jnow });
t("Lever puts the employer first", parsed.some((j) => j.title === "Help Desk Technician" && j.company === "Acme"), JSON.stringify(parsed.map((j) => [j.title, j.company])));
t("a Greenhouse application title is read", parsed.some((j) => j.title === "IT Support Specialist" && j.company === "Acme Corp"));
t("a place is never shown as the employer", !parsed.some((j) => /remote/i.test(j.company)));

// ── A posting's requirements that are not skills ─────────────────────────
const reqTargets = jobTargets(["SOC Analyst", "Splunk", "SIEM tools", "Security+", "Bachelor's degree", "Secret clearance", "US citizenship", "2+ years experience", "communication skills", "Shift work", "Team player", "Incident response"]);
t("degrees, clearances, citizenship, years and soft traits are not keyword targets", !reqTargets.some((k) => /degree|clearance|citizenship|years|communication|shift|team player/i.test(k)), JSON.stringify(reqTargets));
t("skills, certs and the job title stay targets", ["SOC Analyst", "Splunk", "SIEM", "Security+", "Incident response"].every((k) => reqTargets.includes(k)));
const titleDoc: ResumeDoc = { name: "A", contact: [], sections: [{ heading: "Experience", entries: [{ title: "Intern", org: "X", where: "", dates: "2025", bullets: ["Triaged 40 Splunk alerts a day on Linux hosts"] }], lines: [] }] };
const titleScore = scoreResume(titleDoc, { targets: ["SOC Analyst", "Splunk", "Linux", "Security+", "Alert triage"], pages: 1, hasText: true, source: "file", mode: "scan" });
t("a missing job title is never 'a skill you have used'", !titleScore.areas.find((a) => a.id === "keywords")!.notes.some((n) => /used them.*SOC Analyst/.test(n)));
t("fix first never asks to add a certification or a title as a skill", !titleScore.fixFirst.some((f) => /Add skills you have used.*(Security\+|SOC Analyst)/.test(f)), JSON.stringify(titleScore.fixFirst));

t("'reset passwords and unlocked accounts' is account management", skillsIn("Reset passwords and unlocked accounts in Active Directory").includes("Account management"));

// ── Compressed PDFs (LaTeX, Overleaf, Chrome) ────────────────────────────
const packed = deflateSync(Buffer.from("3 0 4 40 5 80 <</Type/Pages/Kids[4 0 R 5 0 R]/Count 2>> <</Type/Page/Parent 3 0 R>> <</Type/Page/Parent 3 0 R>> <</Type/Font/Subtype/Type1/BaseFont/CMR10>>"));
const latex = Buffer.concat([Buffer.from(`%PDF-1.5\n1 0 obj\n<</Type/ObjStm/N 4/First 12/Filter/FlateDecode/Length ${packed.length}>>\nstream\n`), packed, Buffer.from("\nendstream\nendobj\n%%EOF")]);
const lf = pdfFacts(latex);
t("a compressed PDF's text layer is found", lf.hasText === true, JSON.stringify(lf));
t("a compressed PDF's pages are counted", lf.pages === 2);
t("a PDF this cannot open is unknown, never unreadable", pdfFacts(Buffer.from("%PDF-1.5\n1 0 obj <</Type/ObjStm/N 1/First 5/Filter/LZWDecode>>\nstream\nzzzz\nendstream\n%%EOF")).hasText === null);

console.log(failures ? `\n${failures} failed` : "\nall passed");
process.exit(failures ? 1 : 0);
