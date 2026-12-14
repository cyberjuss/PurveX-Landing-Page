"use client";

import { useId, useMemo, useRef, useState, type Ref } from "react";
import { ArrowRight, ArrowUpRight, Check, Clock, Copy, Download, FileUp, Loader2, MapPin, Minus, Plus, Search, Undo2, X } from "lucide-react";
import { academyFetch, localDay } from "@/lib/academy-client";
import { ROLES, type RoleId } from "@/lib/academy-certs";
import { applyChanges, CAREER_AREAS, JOB_WINDOWS, postedLabel, resumeText, type CareerGrade, type CareerJob, type JobWindow, type ResumeDoc, type ResumeSource } from "@/lib/career-check-shared";
import "./career-check.css";

// Resume check and job match, inside the portfolio editor. One quiet form, then
// a grade, the fixes that matter most, bullet rewrites, keywords and live jobs.

type View = "fix" | "bullets" | "keywords" | "resume" | "jobs";

const SOURCES: { id: ResumeSource; label: string }[] = [
  { id: "file", label: "Upload PDF" },
  { id: "uploaded", label: "Saved resume" },
  { id: "portfolio", label: "From portfolio" },
];
const MAX_PDF = 4 * 1024 * 1024;

const PARTS = [
  { id: "what", label: "What" },
  { id: "how", label: "How" },
  { id: "scale", label: "Scale" },
  { id: "impact", label: "Impact" },
] as const;


/** A rewrite split into text and the [blanks] only the student can fill. */
const BLANK = /(\[[^\]]{1,40}\])/g;
const pieces = (text: string) => text.split(BLANK).filter((p) => p !== "");
const isBlank = (p: string) => /^\[[^\]]+\]$/.test(p);
const blankCount = (text: string) => pieces(text).filter(isBlank).length;

/** The rewrite with each blank filled in, or null while one is still empty. */
function filled(text: string, values: string[]): string | null {
  let i = 0;
  let ok = true;
  const out = pieces(text)
    .map((p) => {
      if (!isBlank(p)) return p;
      const v = (values[i++] ?? "").trim();
      if (!v) ok = false;
      return v;
    })
    .join("");
  return ok ? out.replace(/\s+/g, " ").trim() : null;
}

/** The rewrite, with a small input where each blank is. */
function BlankLine({ text, values, onChange, locked }: { text: string; values: string[]; onChange: (v: string[]) => void; locked: boolean }) {
  // Each blank's position among the blanks, worked out before rendering.
  const parts = pieces(text).reduce<{ p: string; at: number }[]>((acc, p) => {
    const before = acc.filter((x) => x.at >= 0).length;
    return [...acc, { p, at: isBlank(p) ? before : -1 }];
  }, []);
  return (
    <p className="cc-bullet__now">
      {parts.map(({ p, at }, k) => {
        if (at < 0) return <span key={k}>{p}</span>;
        const hint = p.slice(1, -1);
        return (
          <input
            key={k}
            className="cc-fill"
            value={values[at] ?? ""}
            placeholder={hint}
            aria-label={`Fill in: ${hint}`}
            disabled={locked}
            size={Math.max(4, Math.min(hint.length, 22))}
            onChange={(e) => {
              const next = [...values];
              next[at] = e.target.value;
              onChange(next);
            }}
          />
        );
      })}
    </p>
  );
}

/** The resume in the Harvard layout: name, one contact line, ruled section headings, dates on the right. */
function HarvardDoc({ doc, changed, innerRef }: { doc: ResumeDoc; changed: Set<string>; innerRef?: Ref<HTMLDivElement> }) {
  return (
    <div className="hv" ref={innerRef}>
      <h1 className="hv-name">{doc.name}</h1>
      {doc.contact.length > 0 && <p className="hv-contact">{doc.contact.join("  |  ")}</p>}
      {doc.sections.map((sec, si) => (
        <section key={si} className="hv-sec">
          <h2>{sec.heading}</h2>
          {sec.entries.map((en, ei) => (
            <div key={ei} className="hv-entry">
              <div className="hv-row">
                <b>{[en.org || en.title, en.where].filter(Boolean).join(", ")}</b>
                {en.dates && <span>{en.dates}</span>}
              </div>
              {en.org && en.title && <i className="hv-title">{en.title}</i>}
              {en.bullets.length > 0 && (
                <ul>
                  {en.bullets.map((b, bi) => (
                    <li key={bi} className={changed.has(`${si}.${ei}.${bi}`) ? "is-changed" : undefined}>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {sec.lines.map((l, li) => (
            <p key={li} className={`hv-line${changed.has(`${si}.lines.${li}`) ? " is-changed" : ""}`}>
              {l}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

const PRINT_CSS = `@page{size:letter;margin:0.6in}*{box-sizing:border-box}body{margin:0;font-family:"Times New Roman",Times,Georgia,serif;font-size:11pt;line-height:1.3;color:#000}
.hv-name{margin:0;text-align:center;font-size:20pt;font-weight:700}.hv-contact{margin:2pt 0 8pt;text-align:center;font-size:10pt}
.hv-sec h2{margin:10pt 0 4pt;padding-bottom:1pt;border-bottom:1px solid #000;font-size:11pt;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
.hv-entry{margin:0 0 5pt}.hv-row{display:flex;justify-content:space-between;gap:12pt}.hv-row span{flex:none;white-space:nowrap}.hv-title{display:block}
.hv ul{margin:2pt 0 0;padding-left:16pt}.hv li{margin:0 0 1pt}.hv-line{margin:0 0 2pt}`;

/** Prints the resume through a hidden frame, so "Save as PDF" gives a one-column, real-text PDF an ATS can read. */
function printResume(node: HTMLElement, name: string) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) return frame.remove();
  const title = `${name.replace(/[^\p{L}\p{N} ]+/gu, "").trim() || "My"} Resume`;
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title.replace(/</g, "")}</title><style>${PRINT_CSS}</style></head><body>${node.outerHTML}</body></html>`);
  doc.close();
  win.focus();
  win.print();
  window.setTimeout(() => frame.remove(), 60_000);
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

export function CareerCheck({
  role: initialRole,
  hasResume,
  onSaveResume,
}: {
  role: RoleId | null;
  hasResume: boolean;
  /** Saves the chosen PDF as the portfolio resume. Returns false when it did not save. */
  onSaveResume?: (file: File) => Promise<boolean>;
}) {
  const ids = useId();
  const [source, setSource] = useState<ResumeSource>(hasResume ? "uploaded" : "file");
  const [dragging, setDragging] = useState(false);
  const [saveToo, setSaveToo] = useState(!hasResume);
  const [role, setRole] = useState<RoleId>(initialRole ?? "soc-analyst");
  const [file, setFile] = useState<File | null>(null);
  const [jd, setJd] = useState("");
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<CareerGrade | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | undefined>(undefined);
  const [view, setView] = useState<View>("fix");
  // Bullet index to the blanks typed in, and to the finished text once applied.
  const [fills, setFills] = useState<Record<number, string[]>>({});
  const [applied, setApplied] = useState<Record<number, string>>({});
  const [addSkills, setAddSkills] = useState<string[]>([]);
  const docRef = useRef<HTMLDivElement>(null);

  const [location, setLocation] = useState("");
  const [remote, setRemote] = useState(true);
  const [days, setDays] = useState<JobWindow>(7);
  const [searching, setSearching] = useState(false);
  const [jobs, setJobs] = useState<CareerJob[] | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);

  const canGrade = !grading && (source !== "uploaded" || hasResume) && (source !== "file" || Boolean(file));

  function pick(f: File | null | undefined) {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return setError("Choose a PDF file");
    if (f.size > MAX_PDF) return setError("Keep the PDF under 4 MB");
    setError(null);
    setFile(f);
  }

  async function runGrade() {
    if (!canGrade) return;
    setGrading(true);
    setError(null);
    // Saved first, so the portfolio has it even if the grade fails.
    if (source === "file" && file && saveToo && onSaveResume) await onSaveResume(file);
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
        setFills({});
        setApplied({});
        setAddSkills([]);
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

  const changes = Object.keys(applied).length + (addSkills.length ? 1 : 0);
  const educationFirst = grade?.harvard.find((h) => h.id === "educationTop")?.pass === false;
  const updated = useMemo(() => {
    if (!grade?.resume) return null;
    const list = Object.entries(applied).map(([i, text]) => ({ original: grade.bullets[Number(i)]?.original ?? "", text }));
    return applyChanges(grade.resume, list, addSkills, { educationFirst });
  }, [grade, applied, addSkills, educationFirst]);

  function applyOne(i: number) {
    const b = grade?.bullets[i];
    const text = b ? filled(b.rewrite, fills[i] ?? []) : null;
    if (text) setApplied((a) => ({ ...a, [i]: text }));
  }
  const ready = grade ? grade.bullets.map((b, i) => i).filter((i) => !(i in applied) && filled(grade.bullets[i].rewrite, fills[i] ?? []) !== null) : [];

  const applyBar =
    changes > 0 ? (
      <div className="cc-applybar">
        <span>
          <Check className="h-4 w-4" aria-hidden /> {changes} {changes === 1 ? "change" : "changes"} applied
        </span>
        <button type="button" className="pf-btn pf-btn--primary" onClick={() => setView("resume")}>
          See updated resume <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    ) : null;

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
          {source === "file" && (
            <>
              <label
                className={`cc-drop${dragging ? " is-over" : ""}${file ? " has-file" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pick(e.dataTransfer.files?.[0]);
                }}
              >
                <FileUp className="h-5 w-5" aria-hidden />
                {file ? (
                  <span className="cc-drop__text">
                    <b>{file.name}</b>
                    <small>{Math.max(1, Math.round(file.size / 1024))} KB · Click to choose another</small>
                  </span>
                ) : (
                  <span className="cc-drop__text">
                    <b>Drop your resume here, or click to choose</b>
                    <small>PDF, under 4 MB. Export it from Word or Google Docs, not a scan</small>
                  </span>
                )}
                <input type="file" accept="application/pdf" onChange={(e) => pick(e.target.files?.[0])} />
              </label>
              {onSaveResume && (
                <label className="cc-check">
                  <input type="checkbox" checked={saveToo} onChange={(e) => setSaveToo(e.target.checked)} />
                  {hasResume ? "Also replace the resume on my portfolio" : "Also add it to my portfolio, so employers can download it"}
                </label>
              )}
            </>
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
            <button type="button" aria-pressed={view === "resume"} onClick={() => setView("resume")}>Resume{changes ? ` · ${changes}` : ""}</button>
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
              {ready.length > 1 && (
                <button type="button" className="pf-btn cc-applyall" onClick={() => ready.forEach(applyOne)}>
                  <Check className="h-4 w-4" aria-hidden /> Apply all {ready.length} ready
                </button>
              )}
              <ul className="cc-bullets">
                {grade.bullets.map((b, i) => {
                  const done = i in applied;
                  const text = filled(b.rewrite, fills[i] ?? []);
                  const blanks = blankCount(b.rewrite);
                  return (
                    <li key={i} className={`cc-bullet${done ? " is-applied" : ""}`}>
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
                      <BlankLine text={b.rewrite} values={fills[i] ?? []} locked={done} onChange={(v) => setFills((f) => ({ ...f, [i]: v }))} />
                      {(b.why || b.guarded) && <small className="cc-bullet__why">{[b.why, b.guarded ? "A number you never wrote was removed. Fill in the real one" : ""].filter(Boolean).join(" · ")}</small>}
                      <div className="cc-bullet__foot">
                        {done ? (
                          <>
                            <span className="cc-done">
                              <Check className="h-4 w-4" aria-hidden /> Applied
                            </span>
                            <button
                              type="button"
                              className="cc-copy"
                              onClick={() =>
                                setApplied((a) => {
                                  const next = { ...a };
                                  delete next[i];
                                  return next;
                                })
                              }
                            >
                              <Undo2 className="h-3.5 w-3.5" aria-hidden /> Undo
                            </button>
                          </>
                        ) : (
                          <>
                            <small className="cc-help">{text ? "Ready to apply" : `Fill ${blanks === 1 ? "the blank" : `the ${blanks} blanks`} with your real numbers to apply`}</small>
                            {text && <CopyLine text={text} />}
                            <button type="button" className="pf-btn pf-btn--primary cc-apply" disabled={!text} onClick={() => applyOne(i)}>
                              <Check className="h-4 w-4" aria-hidden /> Apply
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {applyBar}
            </div>
          )}

          {view === "keywords" && (
            <div className="cc-panel cc-kw">
              <div>
                <h4>Missing for this target</h4>
                {grade.keywords.missing.length ? (
                  <div className="cc-chips">
                    {grade.keywords.missing.map((k) => {
                      const on = addSkills.includes(k);
                      return (
                        <button key={k} type="button" className={`cc-chip cc-chip--miss cc-chip--btn${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => setAddSkills((list) => (on ? list.filter((x) => x !== k) : [...list, k]))}>
                          {on ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Plus className="h-3.5 w-3.5" aria-hidden />}
                          {k}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="cc-help">Nothing important is missing.</p>
                )}
                <p className="cc-help">Tap the ones you have really used to add them to your Skills. Then show each one in a bullet, in the posting&apos;s exact words.</p>
                {applyBar}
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

          {view === "resume" && (
            <div className="cc-panel">
              {updated ? (
                <>
                  <div className="cc-doc__bar">
                    <small className="cc-help">
                      {changes ? `${changes} ${changes === 1 ? "change" : "changes"} applied, highlighted below` : "Apply rewrites on the Bullets tab and skills on the Keywords tab, and they show up here"}
                      {educationFirst ? " · Education moved to the top" : ""}
                    </small>
                    <div className="cc-doc__actions">
                      <CopyLine text={resumeText(updated.doc)} />
                      <button type="button" className="pf-btn pf-btn--primary" onClick={() => docRef.current && printResume(docRef.current, updated.doc.name)}>
                        <Download className="h-4 w-4" aria-hidden /> Download PDF
                      </button>
                    </div>
                  </div>
                  {updated.missed > 0 && <p className="cc-help">{updated.missed === 1 ? "One change" : `${updated.missed} changes`} could not be matched to a line. Copy {updated.missed === 1 ? "it" : "them"} from the Bullets tab instead.</p>}
                  <div className="cc-doc">
                    <HarvardDoc doc={updated.doc} changed={updated.changed} innerRef={docRef} />
                  </div>
                  <p className="cc-help">Download PDF opens your print dialog: choose Save as PDF. The file is one column of real text, which every ATS can read. Check it, then upload it on your portfolio.</p>
                </>
              ) : (
                <p className="cc-help">The layout of this resume could not be read, so changes cannot be applied for you. Copy each rewrite from the Bullets tab into your resume.</p>
              )}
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

        </div>
      )}
    </div>
  );
}
