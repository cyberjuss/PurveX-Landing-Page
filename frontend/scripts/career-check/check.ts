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
import { ageDays, bulletsFrom, covers, docFrom, guardRewrite, checkUrl, hitAge, jobsFrom, jobsFromHits, looksClosed, normKey, parseJson, pdfFacts, searchHits, seenUrl, trustedPosting } from "@/lib/career-check";
import { bulletParts, jobFit, jobTargets, marketSkills, scoreResume, targetKeywords, weakestBullets } from "@/lib/career-ats";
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

console.log(failures ? `\n${failures} failed` : "\nall passed");
process.exit(failures ? 1 : 0);
