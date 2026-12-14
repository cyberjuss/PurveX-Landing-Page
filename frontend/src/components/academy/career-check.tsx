"use client";

import { useId, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Clock, Copy, FileUp, Loader2, MapPin, Minus, Search, X } from "lucide-react";
import { academyFetch, localDay } from "@/lib/academy-client";
import { ROLES, type RoleId } from "@/lib/academy-certs";
import { CAREER_AREAS, JOB_WINDOWS, postedLabel, type CareerGrade, type CareerJob, type JobWindow, type ResumeSource } from "@/lib/career-check-shared";
import "./career-check.css";

// Resume check and job match, inside the portfolio editor. One quiet form, then
// a grade, the fixes that matter most, bullet rewrites, keywords and live jobs.

type View = "fix" | "bullets" | "keywords" | "jobs";

const SOURCES: { id: ResumeSource; label: string }[] = [
  { id: "uploaded", label: "Uploaded PDF" },
  { id: "file", label: "New PDF" },
  { id: "portfolio", label: "From portfolio" },
];

const PARTS = [
  { id: "what", label: "What" },
  { id: "how", label: "How" },
  { id: "scale", label: "Scale" },
  { id: "impact", label: "Impact" },
] as const;

const RESEARCH = [
  { text: "Nearly every recruiter filters applicants in the ATS, and most filter by skills first.", source: "Jobscan recruiter survey, 2025", href: "https://www.jobscan.co/blog/what-jobscan-match-rate-should-i-aim-for/" },
  { text: "Few ATS setups reject on a score. A resume that does not match the search simply is not found.", source: "Enhancv recruiter study", href: "https://itbrief.co.uk/story/study-reveals-ats-rarely-auto-rejects-cvs-debunks-75-myth" },
  { text: "The first pass takes seconds and lands on job titles. Single-column layouts with clear headings did best.", source: "Ladders eye-tracking study, 2018", href: "https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/" },
  { text: "Strong bullets say what you did, how, and the measurable result.", source: "Laszlo Bock, Google, X-Y-Z formula", href: "https://www.inc.com/bill-murphy-jr/google-recruiters-say-these-5-resume-tips-including-x-y-z-formula-will-improve-your-odds-of-getting-hired-at-google.html" },
  { text: "One page, most recent first, bullets that open with action verbs instead of \u201Cresponsible for\u201D.", source: "Harvard career services", href: "https://careerservices.fas.harvard.edu/resources/create-a-strong-resume" },
  { text: "Applying in a posting's first days beats applying weeks later.", source: "Wellfound application data", href: "https://wellfound.com/blog/how-small-application-changes-create-20-better-results-wellfounds-data-deep" },
];

/** Square brackets the grader leaves for a number only the student knows, shown as a highlight to fill in. */
function withBlanks(text: string): ReactNode[] {
  return text.split(/(\[[^\]]{1,40}\])/g).map((part, i) =>
    /^\[[^\]]+\]$/.test(part) ? (
      <mark key={i} className="cc-blank">
        {part.slice(1, -1)}
      </mark>
    ) : (
      part
    ),
  );
}

function Ring({ value, size = 92 }: { value: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const tone = value >= 85 ? "good" : value >= 70 ? "accent" : value >= 50 ? "warn" : "bad";
  return (
    <svg className={`cc-ring cc-ring--${tone}`} width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value} out of 100`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="cc-ring__track" />
      <circle cx={size / 2} cy={size / 2} r={r} className="cc-ring__value" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle">
        {value}
      </text>
    </svg>
  );
}

function CopyLine({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="cc-copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked: the text stays selectable */
        }
      }}
    >
      {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {done ? "Copied" : "Copy"}
    </button>
  );
}

export function CareerCheck({ role: initialRole, hasResume }: { role: RoleId | null; hasResume: boolean }) {
  const ids = useId();
  const [source, setSource] = useState<ResumeSource>(hasResume ? "uploaded" : "portfolio");
  const [role, setRole] = useState<RoleId>(initialRole ?? "soc-analyst");
  const [file, setFile] = useState<File | null>(null);
  const [jd, setJd] = useState("");
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<CareerGrade | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | undefined>(undefined);
  const [view, setView] = useState<View>("fix");

  const [location, setLocation] = useState("");
  const [remote, setRemote] = useState(true);
  const [days, setDays] = useState<JobWindow>(7);
  const [searching, setSearching] = useState(false);
  const [jobs, setJobs] = useState<CareerJob[] | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);

  const canGrade = !grading && (source !== "uploaded" || hasResume) && (source !== "file" || Boolean(file));

  async function runGrade() {
    if (!canGrade) return;
    setGrading(true);
    setError(null);
    const form = new FormData();
    form.set("source", source);
    form.set("role", role);
    form.set("day", localDay());
    if (jd.trim()) form.set("jobDescription", jd.trim());
    if (source === "file" && file) form.set("file", file);
    try {
      const res = await academyFetch("/academy/api/career?op=grade", { method: "POST", body: form });
      const body = (await res.json().catch(() => ({}))) as { grade?: CareerGrade; left?: number; error?: string };
      if (!res.ok || !body.grade) {
        setError(body.error ?? "Could not grade it this time · Try again");
      } else {
        setGrade(body.grade);
        setLeft(body.left);
        setView("fix");
        setJobs(null);
      }
    } catch {
      setError("Could not reach the grader · Check your connection");
    } finally {
      setGrading(false);
    }
  }

  async function runJobs() {
    if (searching) return;
    setSearching(true);
    setJobError(null);
    try {
      const res = await academyFetch("/academy/api/career?op=jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role, location, remote, days, day: localDay(), have: grade?.keywords.have ?? [] }),
      });
      const body = (await res.json().catch(() => ({}))) as { jobs?: CareerJob[]; left?: number; error?: string };
      if (!res.ok || !body.jobs) setJobError(body.error ?? "Could not search jobs this time · Try again");
      else {
        setJobs(body.jobs);
        setLeft(body.left);
      }
    } catch {
      setJobError("Could not reach the job search · Check your connection");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="cc">
      <div className="cc-form">
        <div className="cc-field">
          <span className="cc-label" id={`${ids}-src`}>Resume to grade</span>
          <div className="pf-seg cc-seg" role="group" aria-labelledby={`${ids}-src`}>
            {SOURCES.map((s) => (
              <button key={s.id} type="button" aria-pressed={source === s.id} disabled={s.id === "uploaded" && !hasResume} onClick={() => setSource(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          {source === "uploaded" && !hasResume && <small className="cc-help">Upload a resume under Your details first</small>}
          {source === "file" && (
            <label className="cc-file">
              <FileUp className="h-4 w-4" aria-hidden />
              <span>{file ? file.name : "Choose a PDF, under 4 MB"}</span>
              <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          )}
          {source === "portfolio" && <small className="cc-help">Uses your verified lab work, skills and certifications</small>}
        </div>

        <label className="cc-field" htmlFor={`${ids}-role`}>
          <span className="cc-label">Target role</span>
          <select id={`${ids}-role`} className="cc-select" value={role} onChange={(e) => setRole(e.target.value as RoleId)}>
            {ROLES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        <details className="cc-jd">
          <summary>Applying to one posting? Paste its description for an exact match</summary>
          <textarea value={jd} onChange={(e) => setJd(e.target.value)} rows={6} maxLength={8000} placeholder="Paste the full job description" aria-label="Job description" />
        </details>

        <div className="cc-actions">
          <button type="button" className="pf-btn pf-btn--primary" disabled={!canGrade} onClick={runGrade}>
            {grading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {grading ? "Grading" : grade ? "Grade again" : "Grade my resume"}
          </button>
          <small className="cc-help">{grading ? "Reading it like a recruiter would · About 30 seconds" : left !== undefined ? `Uses 1 Coach chat · ${left} left today` : "Uses 1 Coach chat · About 30 seconds"}</small>
        </div>
        {error && (
          <p className="cc-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {grade && (
        <div className="cc-result" aria-live="polite">
          <div className="cc-summary">
            <Ring value={grade.total} />
            <div className="cc-summary__text">
              <span className="cc-band">{grade.band}</span>
              {grade.headline && <p>{grade.headline}</p>}
              <small>{grade.source === "portfolio" ? "Graded from your portfolio" : grade.pages ? `Graded from your PDF · ${grade.pages} ${grade.pages === 1 ? "page" : "pages"}` : "Graded from your PDF"}</small>
            </div>
          </div>

          <ul className="cc-areas">
            {grade.areas.map((a) => (
              <li key={a.id}>
                <div className="cc-areas__label">
                  <b>{a.label}</b>
                  <small>{CAREER_AREAS.find((x) => x.id === a.id)?.hint}</small>
                </div>
                <div className="cc-bar" aria-hidden>
                  <span style={{ width: `${a.score * 10}%` }} />
                </div>
                <span className="cc-areas__score">{a.score}/10</span>
              </li>
            ))}
          </ul>

          <div className="pf-seg cc-tabs" role="group" aria-label="Results">
            <button type="button" aria-pressed={view === "fix"} onClick={() => setView("fix")}>Fix first</button>
            <button type="button" aria-pressed={view === "bullets"} onClick={() => setView("bullets")}>Bullets{grade.bullets.length ? ` · ${grade.bullets.length}` : ""}</button>
            <button type="button" aria-pressed={view === "keywords"} onClick={() => setView("keywords")}>Keywords</button>
            <button type="button" aria-pressed={view === "jobs"} onClick={() => setView("jobs")}>Jobs</button>
          </div>

          {view === "fix" && (
            <div className="cc-panel">
              {grade.fixFirst.length > 0 && (
                <ol className="cc-fix">
                  {grade.fixFirst.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ol>
              )}
              {grade.harvard.length > 0 && (
                <div className="cc-harvard">
                  <h4>
                    Harvard format
                    <small>
                      {grade.harvard.filter((h) => h.pass).length} of {grade.harvard.length} met
                    </small>
                  </h4>
                  <ul>
                    {grade.harvard.map((h) => (
                      <li key={h.id} className={h.pass ? "is-pass" : h.pass === false ? "is-fail" : "is-unknown"}>
                        {h.pass ? <Check className="h-3.5 w-3.5" aria-hidden /> : h.pass === false ? <X className="h-3.5 w-3.5" aria-hidden /> : <Minus className="h-3.5 w-3.5" aria-hidden />}
                        <span>
                          {h.label}
                          <span className="sr-only">{h.pass ? ": met" : h.pass === false ? ": not met" : ": could not tell"}</span>
                          {h.note && <small>{h.note}</small>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <details className="cc-notes">
                <summary>Every note, by area</summary>
                {grade.areas
                  .filter((a) => a.notes.length)
                  .map((a) => (
                    <div key={a.id}>
                      <b>{a.label}</b>
                      <ul>
                        {a.notes.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </details>
            </div>
          )}

          {view === "bullets" && (
            <div className="cc-panel">
              <p className="cc-formula">
                A strong bullet answers four things: <b>what</b> you did, <b>how</b> you did it, at what <b>scale</b>, and the <b>impact</b>. Fill each highlighted blank with your real number.
              </p>
              <p className="cc-honest">Rewrites use the words employers search for, but only for work you did. Any number not already in your resume or verified lab work is left blank. Keep a line only if you can explain it in an interview.</p>
              {grade.bullets.length === 0 && <p className="cc-help">No bullets to rewrite. They already carry all four.</p>}
              <ul className="cc-bullets">
                {grade.bullets.map((b, i) => (
                  <li key={i} className="cc-bullet">
                    <p className="cc-bullet__was">{b.original}</p>
                    <div className="cc-parts">
                      {PARTS.map((p) => (
                        <span key={p.id} className={`cc-part${b[p.id] ? " is-on" : ""}`}>
                          {b[p.id] ? <Check className="h-3 w-3" aria-hidden /> : null}
                          {p.label}
                          <span className="sr-only">{b[p.id] ? " present" : " missing"}</span>
                        </span>
                      ))}
                    </div>
                    <p className="cc-bullet__now">{withBlanks(b.rewrite)}</p>
                    <div className="cc-bullet__foot">
                      {(b.why || b.guarded) && <small>{[b.why, b.guarded ? "A number you never wrote was removed. Fill in the real one" : ""].filter(Boolean).join(" · ")}</small>}
                      <CopyLine text={b.rewrite} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {view === "keywords" && (
            <div className="cc-panel cc-kw">
              <div>
                <h4>Missing for this target</h4>
                {grade.keywords.missing.length ? (
                  <div className="cc-chips">
                    {grade.keywords.missing.map((k) => (
                      <span key={k} className="cc-chip cc-chip--miss">{k}</span>
                    ))}
                  </div>
                ) : (
                  <p className="cc-help">Nothing important is missing.</p>
                )}
                <p className="cc-help">Add only what you have really used. Name it in Skills and show it in a bullet, using the posting&apos;s exact words.</p>
              </div>
              <div>
                <h4>Already on your resume</h4>
                <div className="cc-chips">
                  {grade.keywords.have.map((k) => (
                    <span key={k} className="cc-chip">{k}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {view === "jobs" && (
            <div className="cc-panel">
              <div className="cc-jobform">
                <label className="cc-loc">
                  <MapPin className="h-4 w-4" aria-hidden />
                  <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={60} placeholder="City or state" aria-label="Location" onKeyDown={(e) => e.key === "Enter" && runJobs()} />
                </label>
                <label className="cc-when">
                  <Clock className="h-4 w-4" aria-hidden />
                  <select value={days} onChange={(e) => setDays(Number(e.target.value) as JobWindow)} aria-label="Posted within">
                    {JOB_WINDOWS.map((w) => (
                      <option key={w.days} value={w.days}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="cc-check">
                  <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} />
                  Include remote
                </label>
                <button type="button" className="pf-btn pf-btn--primary" disabled={searching} onClick={runJobs}>
                  {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
                  {searching ? "Searching" : jobs ? "Search again" : "Find jobs"}
                </button>
              </div>
              <small className="cc-help">
                {searching ? "Reading current postings · Up to a minute" : `Entry-level ${ROLES.find((r) => r.id === role)?.label} postings with a posted date, matched to your resume. Apply early: newer postings get read first${left !== undefined ? ` · Uses 1 Coach chat, ${left} left today` : " · Uses 1 Coach chat"}`}
              </small>
              {jobError && (
                <p className="cc-error" role="alert">
                  {jobError}
                </p>
              )}
              {jobs && jobs.length === 0 && <p className="cc-help">No dated postings found in this window. Widen it, try a nearby city or include remote.</p>}
              {jobs && jobs.length > 0 && (
                <ul className="cc-jobs">
                  {jobs.map((j) => (
                    <li key={j.url} className="cc-job">
                      <div className="cc-job__head">
                        <span className={`cc-match${j.match >= 75 ? " is-good" : j.match >= 50 ? " is-mid" : ""}`}>{j.match}%</span>
                        <div className="cc-job__title">
                          <b>{j.title}</b>
                          <small>
                            {[j.company, j.location].filter(Boolean).join(" · ")}
                            <span className={`cc-age${j.daysAgo <= 2 ? " is-new" : ""}`}>{postedLabel(j.daysAgo)}</span>
                          </small>
                        </div>
                        <a className="pf-btn cc-job__go" href={j.url} target="_blank" rel="noreferrer">
                          View posting <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                        </a>
                      </div>
                      {j.missing.length > 0 && (
                        <div className="cc-job__gap">
                          <span>Add to match</span>
                          <div className="cc-chips">
                            {j.missing.slice(0, 6).map((k) => (
                              <span key={k} className="cc-chip cc-chip--miss">{k}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {j.tip && <p className="cc-job__tip">{j.tip}</p>}
                      {/* On a phone the link moves under the details, where a thumb ends up. */}
                      <a className="pf-btn cc-job__go cc-job__go--end" href={j.url} target="_blank" rel="noreferrer">
                        View posting <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <details className="cc-why">
            <summary>How this is scored</summary>
            <p>No single universal ATS score exists. Each employer sets up its own system. This grade measures what those systems and recruiters reward: matching keywords, readable formatting and bullets that prove results. On a specific posting, a match of 75% or more is a strong target.</p>
            <ul>
              {RESEARCH.map((r) => (
                <li key={r.href}>
                  {r.text}{" "}
                  <a href={r.href} target="_blank" rel="noreferrer">
                    {r.source}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </div>
  );
}
