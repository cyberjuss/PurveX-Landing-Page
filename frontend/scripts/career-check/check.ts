/**
 * Does the resume check score and match the way the page says it does?
 *
 *   npm run check:career
 *
 * Pure logic only, no model calls: the 100-point total is computed from the
 * area scores (never taken from the model), a PDF with no text layer scores 0
 * on ATS-readable, keywords are deduplicated, and a job only shows when its
 * link is one the web search really returned and its posted date falls in
 * the window. Rewrites never carry a number the student did not write.
 */
import { ageDays, covers, docFrom, gradeFrom, guardRewrite, jobsFrom, normKey, pdfFacts } from "@/lib/career-check";
import { applyChanges, findBullet, resumeText, type ResumeDoc } from "@/lib/career-check-shared";

let failures = 0;
const t = (name: string, ok: boolean, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "\x1b[32mok  \x1b[0m" : "\x1b[31mFAIL\x1b[0m"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const areas = (k: number, i: number, p: number, e: number, v: number) => ({
  keywords: { score: k, notes: ["Add Splunk"] },
  impact: { score: i, notes: [] },
  parse: { score: p, notes: [] },
  essentials: { score: e, notes: [] },
  evidence: { score: v, notes: [] },
});

// Total = sum of score/10 * weight (30, 30, 20, 10, 10).
const g = gradeFrom({ areas: areas(8, 6, 10, 7, 5), total: 99, keywords: { have: ["Splunk", "splunk", "Active Directory (AD)"], missing: ["active directory", "SIEM"] } }, { source: "file", pages: 1, hasText: true });
t("total is computed, not copied from the model", g?.total === 74, String(g?.total));
t("band follows the total", g?.band === "Close", g?.band);
t("duplicate keywords collapse", g?.keywords.have.length === 2, JSON.stringify(g?.keywords.have));
t("a missing keyword already on the resume is dropped", JSON.stringify(g?.keywords.missing) === JSON.stringify(["SIEM"]), JSON.stringify(g?.keywords.missing));

const scan = gradeFrom({ areas: areas(8, 8, 9, 8, 8) }, { source: "file", pages: 3, hasText: false });
const parse = scan?.areas.find((a) => a.id === "parse");
t("no text layer scores 0 on ATS-readable", parse?.score === 0 && /no text layer/.test(parse.notes[0] ?? ""));
t("three pages earns a length note", Boolean(scan?.areas.find((a) => a.id === "essentials")?.notes[0]?.includes("3 pages")));
t("scores clamp to 0..10", gradeFrom({ areas: areas(14, -3, 10, 10, 10) }, { source: "portfolio", pages: null, hasText: null })?.total === 70);
t("an empty grade is refused", gradeFrom({ areas: areas(0, 0, 0, 0, 0) }, { source: "file", pages: 1, hasText: true }) === null);

const bullets = gradeFrom({ areas: areas(5, 5, 5, 5, 5), bullets: [{ original: "Did IT", rewrite: "Resolved [number] tickets", what: true, impact: "yes" }, { original: "x" }] }, { source: "file", pages: 1, hasText: true })?.bullets;
t("bullets need original and rewrite; flags are strict booleans", bullets?.length === 1 && bullets[0].what === true && bullets[0].impact === false);
const fab = gradeFrom({ areas: areas(5, 5, 5, 5, 5), bullets: [{ original: "Monitored alerts", rewrite: "Triaged 500 alerts a week in Splunk" }] }, { source: "file", pages: 1, hasText: true, verified: [] })?.bullets?.[0];
t("the grade runs every rewrite through the guard", fab?.guarded === true && fab.rewrite === "Triaged [number] alerts a week in Splunk", fab?.rewrite);

// The honesty guard: a number the student never wrote becomes a blank.
const g1 = guardRewrite("Helped fix computers for staff", "Resolved 150+ hardware and software tickets for 40 staff, cutting wait time 30%", []);
t("invented numbers become blanks", g1.guarded && !/\d/.test(g1.text), g1.text);
const g2 = guardRewrite("Reset passwords for 200 users in Active Directory", "Reset passwords for 200 users in Active Directory, cutting [hours saved] of lockout time", []);
t("the student's own numbers stay", !g2.guarded && g2.text.includes("200 users"), g2.text);
const g3 = guardRewrite("Built a lab", "Built a Windows Server 2022 lab with 3 hosts, joined to AD over 802.1X", ["Built domain controller on Windows Server 2022 with 3 hosts"]);
t("verified lab numbers and names like 802.1X stay", !g3.guarded && g3.text.includes("3 hosts") && g3.text.includes("802.1X"), g3.text);
const g4 = guardRewrite("Wrote scripts", "Wrote 1,200 lines of PowerShell, saving [hours saved] a week", []);
t("comma numbers are caught too", g4.guarded && g4.text.startsWith("Wrote [number] lines"), g4.text);

// Harvard checks: the page count read from the file outranks the model.
const hv = gradeFrom({ areas: areas(5, 5, 5, 5, 5), harvard: { onePage: { pass: true }, actionVerbs: { pass: false, note: "Drop responsible for" }, noPronouns: true } }, { source: "file", pages: 2, hasText: true })?.harvard;
t("page count decides one page", hv?.find((h) => h.id === "onePage")?.pass === false, JSON.stringify(hv?.[0]));
t("a failed check keeps its note", hv?.find((h) => h.id === "actionVerbs")?.note === "Drop responsible for");
t("a check the model skipped is unknown, not passed", hv?.find((h) => h.id === "consistent")?.pass === null && hv?.find((h) => h.id === "noPronouns")?.pass === true);

t("normKey folds case, punctuation and parentheses", normKey("Active Directory (AD)") === "active directory");
t("covers matches containment both ways", covers(["Splunk Enterprise"], "Splunk") && covers(["SIEM"], "SIEM tools") && !covers(["Linux"], "Windows Server"));
t("covers ignores tiny fragments", !covers(["IT"], "Security"));
t("Security does not count as Security+", !covers(["Security", "Network Security"], "Security+"));
t("Windows does not count as Windows Server", !covers(["Windows 10"], "Windows Server"));
t("CompTIA Security+ counts as Security+", covers(["CompTIA Security+"], "Security+"));
t("generic words around a skill still match", covers(["Python"], "Python experience") && covers(["SIEM"], "knowledge of SIEM tools"));

const NOW = new Date("2026-12-14T15:00:00Z");
const seen = new Map(["a", "b", "c", "d", "e", "f"].map((x) => [`https://jobs.example.com/${x}`, x]));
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
t("a posting with no date is dropped, not guessed", !jobs.some((j) => j.company === "Vague"));
t("a date months ahead is dropped", !jobs.some((j) => j.company === "Future"));
t("age is counted in days", jobs.find((j) => j.company === "Acme")?.daysAgo === 2);
const day = jobsFrom({ jobs: [{ title: "A", url: "https://jobs.example.com/a", postedDate: "2026-12-12", keywords: [] }, { title: "E", url: "https://jobs.example.com/e", postedDate: "2026-12-14", keywords: [] }] }, seen, [], { days: 1, now: NOW });
t("the 24-hour window keeps only today and yesterday", day.length === 1 && day[0].title === "E");
t("ageDays rejects junk", ageDays("last week", NOW) === null && ageDays("2026-12-15", NOW) === 0 && ageDays("2026-11-14", NOW) === 30);
t("missing lists what the resume lacks", JSON.stringify(jobs.find((j) => j.company === "Acme")?.missing) === JSON.stringify(["Security+", "Python"]));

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
t("only new skills are added", ap.doc.sections.find((x) => x.heading === "Technical Skills")?.lines[1] === "Also: SIEM, Wireshark", JSON.stringify(ap.doc.sections.find((x) => x.heading === "Technical Skills")?.lines));
t("Education moves to the top when asked", ap.doc.sections[0].heading === "Education");
t("highlights follow the moved sections", ap.changed.has("1.0.0") && ap.changed.has("2.lines.1"), [...ap.changed].join(" "));
t("the original resume is not mutated", doc.sections[0].entries[0].bullets[0].startsWith("Responsible"));
t("plain text keeps every section", /EXPERIENCE[\s\S]*TECHNICAL SKILLS[\s\S]*EDUCATION/.test(resumeText(doc)));
t("docFrom drops empty sections and needs a name", docFrom({ name: "", sections: doc.sections }) === null && docFrom({ name: "A", sections: [{ heading: "Empty", entries: [], lines: [] }, ...doc.sections] })?.sections.length === 3);

console.log(failures ? `\n${failures} failed` : "\nall passed");
process.exit(failures ? 1 : 0);
