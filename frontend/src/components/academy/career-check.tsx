"use client";

import { STATE_REQUIRED, STATES, hasUsState } from "@/lib/us-states";
import { useEffect, useId, useMemo, useRef, useState, type Ref } from "react";
import { ArrowRight, ArrowUpRight, Award, Briefcase, Building2, Check, ChevronDown, Clock, Landmark, Copy, Download, FileText, FileUp, KeyRound, ListChecks, Loader2, MapPin, Minus, Pencil, Plus, RotateCcw, Crosshair, Globe, ScanLine, Search, Sparkles, TrendingUp, Undo2, Wand2, X } from "lucide-react";
import { academyFetch, localDay } from "@/lib/academy-client";
import { ROLES, type RoleId } from "@/lib/academy-certs";
import { applyChanges, byFit, CAREER_AREAS, type CareerAreaId, JOB_WINDOWS, LETTER_LINE, letterGrade, postedLabel, resumeText, type CareerBullet, type CareerGrade, type CareerJob, type CareerMarket, type CareerMode, type JobWindow, type Letter, type ResumeDoc, type ResumeSource } from "@/lib/career-check-shared";
import { aliasesOf, docText, hasSkill, isCert, isJobTitle, jobFit, jobTargets, norm, scoreResume, skillsIn } from "@/lib/career-ats";
import { useAcademyGoals } from "@/components/academy/academy-account";
import "./career-check.css";

// Resume check, two tools on one resume:
//   Grade: a letter, A to F, against 10 to 15 live postings for the student's
//          goal roles, with bullet upgrades to raise it.
//   Scan:  the ATS score, 0 to 100, for one posting they want to apply to.
// Either way, every applied rewrite and confirmed skill re-scores on the spot.

type View = "fix" | "bullets" | "keywords" | "resume" | "jobs";
type Stage = "idle" | "reading" | "rewriting" | "done";
// Where each part of the score gets raised.
const AREA_VIEW: Record<CareerAreaId, View> = { keywords: "keywords", impact: "bullets", parse: "fix", essentials: "fix", evidence: "fix" };

type RewriteReq = { bullets: string[]; token: string; missing: string[]; jobDescription: string };

const SOURCES: { id: ResumeSource; label: string }[] = [
  { id: "uploaded", label: "Saved resume" },
  { id: "file", label: "Upload PDF" },
  { id: "portfolio", label: "From portfolio" },
];

// Which track's phrasing each role's resume uses. Mirrors TRACK_FOR_ROLE in
// academy-proof, kept local so the large proof catalog stays out of this bundle.
type Track = "soc" | "help" | "sys";
const TRACK_OF: Record<RoleId, Track> = { "help-desk": "help", sysadmin: "sys", "soc-analyst": "soc", "cyber-analyst": "soc", "ir-analyst": "soc" };
const TRACK_NAME: Record<Track, string> = { soc: "SOC Analyst", help: "Help Desk", sys: "Sysadmin" };

const SCAN_STEPS = ["Reading your resume like an ATS", "Matching the posting's keywords", "Checking recruiter and Harvard rules", "Writing stronger bullets"];
const gradeSteps = (roles: string) => ["Reading your resume like an ATS", `Pulling live postings for ${roles}`, "Counting the skills employers ask for", "Grading your bullets, format and proof"];

const MODES: { id: CareerMode; label: string; sub: string }[] = [
  { id: "grade", label: "Grade", sub: "An A to F grade, plus the in-demand skills you are missing" },
  { id: "scan", label: "Scan for a job", sub: "How well your resume matches one posting" },
];

const LETTERS: Letter[] = ["F", "D", "C", "B", "A"];
const better = (a: Letter, b: Letter) => LETTERS.indexOf(a) > LETTERS.indexOf(b);
const MAX_PDF = 4 * 1024 * 1024;

const PARTS = [
  { id: "what", label: "What" },
  { id: "how", label: "How" },
  { id: "scale", label: "Scale" },
  { id: "impact", label: "Impact" },
] as const;


/** Reads a response of one JSON object per line, handing each to onMsg as it lands. */
async function readLines(res: Response, onMsg: (msg: Record<string, unknown>) => void) {
  if (!res.body) return;
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl = buf.indexOf("\n");
    while (nl >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      nl = buf.indexOf("\n");
      if (line) onMsg(JSON.parse(line) as Record<string, unknown>);
    }
  }
}

/** Newest jobs list: new finds merged in by link, best match first, newer first on a tie. */
const mergeJobs = (list: CareerJob[], more: CareerJob[]) => {
  const seen = new Set(list.map((j) => j.url));
  return [...list, ...more.filter((j) => !seen.has(j.url))].sort(byFit).slice(0, 24);
};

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

const PDF_MARGIN = 43.2; // 0.6in at 72pt/in, matching PRINT_CSS's @page margin
const PDF_WIDTH = 612; // US Letter at 72pt/in
const PDF_PAGE_BOTTOM = 792 - PDF_MARGIN;
const PDF_LINE = 13;

/** Builds the same one-column, real-text resume as printResume, but as an actual PDF file, so applied changes can be saved to the portfolio instead of only printed. */
async function buildResumePdf(doc: ResumeDoc): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "letter" });
  const innerWidth = PDF_WIDTH - 2 * PDF_MARGIN;
  let y = PDF_MARGIN;
  const ensure = (space: number) => {
    if (y + space > PDF_PAGE_BOTTOM) {
      pdf.addPage();
      y = PDF_MARGIN;
    }
  };
  pdf.setFont("times", "bold");
  pdf.setFontSize(20);
  pdf.text(doc.name || "Resume", PDF_WIDTH / 2, y, { align: "center" });
  y += 22;
  if (doc.contact.length) {
    pdf.setFont("times", "normal");
    pdf.setFontSize(10);
    pdf.text(doc.contact.join("   |   "), PDF_WIDTH / 2, y, { align: "center" });
    y += 16;
  } else {
    y += 6;
  }
  for (const sec of doc.sections) {
    ensure(20);
    y += 6;
    pdf.setFont("times", "bold");
    pdf.setFontSize(11);
    pdf.text(sec.heading.toUpperCase(), PDF_MARGIN, y);
    pdf.setLineWidth(0.75);
    pdf.line(PDF_MARGIN, y + 2, PDF_WIDTH - PDF_MARGIN, y + 2);
    y += 14;
    for (const en of sec.entries) {
      ensure(PDF_LINE);
      const left = [en.org || en.title, en.where].filter(Boolean).join(", ");
      pdf.setFont("times", "bold");
      pdf.setFontSize(11);
      pdf.text(left, PDF_MARGIN, y);
      if (en.dates) {
        pdf.setFont("times", "normal");
        pdf.text(en.dates, PDF_WIDTH - PDF_MARGIN, y, { align: "right" });
      }
      y += PDF_LINE;
      if (en.org && en.title) {
        ensure(PDF_LINE);
        pdf.setFont("times", "italic");
        pdf.text(en.title, PDF_MARGIN, y);
        y += PDF_LINE;
      }
      pdf.setFont("times", "normal");
      for (const b of en.bullets) {
        const lines = pdf.splitTextToSize(b, innerWidth - 14) as string[];
        ensure(lines.length * PDF_LINE);
        lines.forEach((ln, i) => {
          pdf.text(i === 0 ? `\u2022  ${ln}` : `   ${ln}`, PDF_MARGIN + 4, y);
          y += PDF_LINE;
        });
      }
      y += 4;
    }
    pdf.setFont("times", "normal");
    for (const l of sec.lines) {
      const lines = pdf.splitTextToSize(l, innerWidth) as string[];
      ensure(lines.length * PDF_LINE);
      lines.forEach((ln) => {
        pdf.text(ln, PDF_MARGIN, y);
        y += PDF_LINE;
      });
      y += 2;
    }
    y += 4;
  }
  return pdf.output("blob");
}

/** Counts up to a number, so a score change is something you see happen. */
function useCountUp(target: number) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const begin = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = still ? 1 : Math.min(1, (t - start) / 900);
      const v = Math.round(begin + (target - begin) * (1 - Math.pow(1 - k, 3)));
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
}

/** The resume text as an ATS stores it, with each matched keyword lit up. */
const escapeRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A line with every skill an ATS can read marked in place: target keywords and other known skills. */
function marked(line: string, targets: string[]) {
  const ranges: { from: number; to: number; target: boolean }[] = [];
  // Only what the score itself counts in this line: "event IDs" is not marked as IDS.
  const n = norm(line);
  const terms = [...targets.filter((t) => hasSkill(n, t)).map((t) => ({ t, target: true })), ...skillsIn(line).filter((k) => !targets.includes(k)).map((t) => ({ t, target: false }))];
  for (const { t, target } of terms) {
    for (const a of aliasesOf(t)) {
      const re = new RegExp(`(?<![A-Za-z0-9])${escapeRe(a)}(?![A-Za-z0-9])`, "gi");
      for (const m of line.matchAll(re)) {
        const from = m.index ?? 0;
        const to = from + m[0].length;
        if (!ranges.some((r) => from < r.to && to > r.from)) ranges.push({ from, to, target });
      }
    }
  }
  ranges.sort((x, y) => x.from - y.from);
  const out: React.ReactNode[] = [];
  let at = 0;
  ranges.forEach((r, i) => {
    if (r.from > at) out.push(line.slice(at, r.from));
    out.push(
      <mark key={i} className={r.target ? "is-target" : "is-skill"}>
        {line.slice(r.from, r.to)}
      </mark>,
    );
    at = r.to;
  });
  if (at < line.length) out.push(line.slice(at));
  return { nodes: out, hits: ranges.length };
}

/** The resume laid out as an ATS stores it: one column of plain text, with what it can match marked. */
function AtsView({ doc, keywords }: { doc: ResumeDoc; keywords: string[] }) {
  const m = (text: string) => marked(text, keywords).nodes;
  return (
    <div className="cc-ats" aria-label="Your resume as an ATS reads it">
      <div className="cc-ats__legend">
        <span>
          <i className="is-target" /> Target keyword
        </span>
        <span>
          <i className="is-skill" /> Other skill it reads
        </span>
      </div>
      <div className="cc-ats__page">
        <header className="cc-ats__top">
          <b>{doc.name}</b>
          {doc.contact.length > 0 && <span>{doc.contact.join("  ·  ")}</span>}
        </header>
        {doc.sections.map((sec, si) => (
          <section key={si} className="cc-ats__sec">
            <h5>{sec.heading}</h5>
            {sec.entries.map((en, ei) => (
              <div key={ei} className="cc-ats__entry">
                <div className="cc-ats__row">
                  <b>{m(en.title || en.org)}</b>
                  {en.dates && <span>{en.dates}</span>}
                </div>
                {(en.title ? [en.org, en.where] : [en.where]).filter(Boolean).length > 0 && (
                  <div className="cc-ats__org">{(en.title ? [en.org, en.where] : [en.where]).filter(Boolean).join(" · ")}</div>
                )}
                {en.bullets.length > 0 && (
                  <ul>
                    {en.bullets.map((bl, bi) => (
                      <li key={bi}>{m(bl)}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {sec.lines.map((l, li) => (
              <p key={li}>{m(l)}</p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

/** The wait for rewrites: a live count of seconds and the bullets being rewritten. */
function RewriteWait({ since, bullets }: { since: number; bullets: string[] }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const secs = Math.max(0, Math.round((now - since) / 1000));
  return (
    <div className="cc-writing cc-writing--live" aria-live="polite">
      <div className="cc-writing__head">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        <b>
          Rewriting {bullets.length} {bullets.length === 1 ? "bullet" : "bullets"}
        </b>
        <span>{secs}s</span>
      </div>
      <ul>
        {bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </div>
  );
}

const CITIES = [
  "Atlanta, GA", "Austin, TX", "Baltimore, MD", "Boston, MA", "Charlotte, NC", "Chicago, IL", "Cleveland, OH", "Colorado Springs, CO", "Columbia, MD", "Columbus, OH",
  "Dallas, TX", "Denver, CO", "Detroit, MI", "Houston, TX", "Huntsville, AL", "Indianapolis, IN", "Jacksonville, FL", "Kansas City, MO", "Las Vegas, NV", "Los Angeles, CA",
  "Miami, FL", "Minneapolis, MN", "Nashville, TN", "New York, NY", "Norfolk, VA", "Orlando, FL", "Philadelphia, PA", "Phoenix, AZ", "Pittsburgh, PA", "Portland, OR",
  "Raleigh, NC", "Reston, VA", "Richmond, VA", "Sacramento, CA", "Salt Lake City, UT", "San Antonio, TX", "San Diego, CA", "San Francisco, CA", "San Jose, CA", "Seattle, WA",
  "St. Louis, MO", "Tampa, FL", "Washington, DC",
];
const PLACES = [...CITIES, ...STATES.map(([name]) => name)];

/** Places that start with what was typed, cities first; a state code matches its cities and the state. */
function placesFor(text: string): string[] {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const code = STATES.find(([, c]) => c.toLowerCase() === q)?.[1];
  const hits = PLACES.filter((p) => {
    const l = p.toLowerCase();
    return l !== q && (l.startsWith(q) || l.split(/[\s,]+/).some((w) => w.startsWith(q)) || (code !== undefined && (p.endsWith(`, ${code}`) || STATES.some(([n, c]) => c === code && n === p))));
  });
  return hits.sort((a, b) => Number(!a.toLowerCase().startsWith(q)) - Number(!b.toLowerCase().startsWith(q))).slice(0, 8);
}

function LocationField({ value, onChange, onEnter, invalid = false }: { value: string; onChange: (v: string) => void; onEnter: () => void; invalid?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const list = open ? placesFor(value) : [];
  const choose = (p: string) => {
    onChange(p);
    setOpen(false);
    setAt(-1);
  };
  return (
    <div className={`cc-loc${invalid ? " is-invalid" : ""}`} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <MapPin className="h-4 w-4" aria-hidden />
      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setAt(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && list.length) {
            e.preventDefault();
            setAt((i) => (i + 1) % list.length);
          } else if (e.key === "ArrowUp" && list.length) {
            e.preventDefault();
            setAt((i) => (i <= 0 ? list.length - 1 : i - 1));
          } else if (e.key === "Escape") setOpen(false);
          else if (e.key === "Enter") {
            if (at >= 0 && list[at]) choose(list[at]);
            else {
              setOpen(false);
              onEnter();
            }
          }
        }}
        maxLength={60}
        placeholder="State, or city and state"
        aria-label="Location (state required)"
        aria-required="true"
        aria-invalid={invalid || undefined}
        role="combobox"
        aria-expanded={list.length > 0}
        aria-controls={`${id}-places`}
        aria-autocomplete="list"
        aria-activedescendant={at >= 0 ? `${id}-p${at}` : undefined}
        autoComplete="off"
      />
      {value && (
        <button type="button" className="cc-loc__clear" aria-label="Clear location" onClick={() => choose("")}>
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
      {list.length > 0 && (
        <ul id={`${id}-places`} className="cc-places" role="listbox" aria-label="Places">
          {list.map((p, i) => (
            <li key={p} id={`${id}-p${i}`} role="option" aria-selected={i === at} className={i === at ? "is-on" : undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)}>
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              <span>{p}</span>
              <small>{p.includes(",") ? "City" : "State"}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type JobSource = "employers" | "boards" | "federal";
type SourceState = { done: boolean; off: boolean; count: number };
const SOURCE_INFO: { id: JobSource; label: string; Icon: typeof Building2 }[] = [
  { id: "employers", label: "Employer sites", Icon: Building2 },
  { id: "boards", label: "Job boards", Icon: Briefcase },
  { id: "federal", label: "Federal listings", Icon: Landmark },
];
const SOURCES_START: Record<JobSource, SourceState> = { employers: { done: false, off: false, count: 0 }, boards: { done: false, off: false, count: 0 }, federal: { done: false, off: false, count: 0 } };

function JobSearchProgress({ sources, found }: { sources: Record<JobSource, SourceState>; found: number }) {
  const [since] = useState(() => Date.now());
  const [now, setNow] = useState(since);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const secs = Math.max(0, Math.round((now - since) / 1000));
  const shown = SOURCE_INFO.filter((s) => !sources[s.id].off);
  const done = shown.filter((s) => sources[s.id].done).length;
  return (
    <div className="cc-hunt" aria-live="polite">
      <div className="cc-hunt__head">
        <span className="cc-hunt__spin">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        </span>
        <div>
          <b>{found ? `${found} ${found === 1 ? "posting" : "postings"} found so far` : "Searching for open postings"}</b>
          <small>About 30 seconds</small>
        </div>
        <span className="cc-hunt__time">{secs}s</span>
      </div>
      <div className="cc-hunt__bar" aria-hidden>
        <span style={{ width: `${shown.length ? Math.max(8, (done / shown.length) * 100) : 8}%` }} />
      </div>
      <ul className="cc-hunt__src">
        {shown.map(({ id, label, Icon }) => {
          const s = sources[id];
          return (
            <li key={id} className={s.done ? "is-done" : undefined}>
              <Icon className="h-4 w-4" aria-hidden />
              <span>{label}</span>
              <small>{s.done ? `${s.count} found` : <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label="Searching" />}</small>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const SCAN_LINES = [90, 76, 84, 60, 88, 70, 80, 55];

/** A page being scanned, for the seconds the read takes. */
function ScanVisual() {
  return (
    <div className="cc-scan" aria-hidden>
      <div className="cc-scan__page">
        <span className="cc-scan__name" />
        <span className="cc-scan__line cc-scan__line--short" />
        <span className="cc-scan__rule" />
        {SCAN_LINES.map((w, i) => (
          <span key={i} className="cc-scan__line" style={{ width: `${w}%` }} />
        ))}
        <span className="cc-scan__beam" />
      </div>
    </div>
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

function LetterTile({ letter }: { letter: Letter }) {
  return (
    <div className={`cc-letter cc-letter--${letter}`} role="img" aria-label={`Grade ${letter}`}>
      {letter}
    </div>
  );
}

/** The live steps, ticking off as each part lands. */
function Steps({ steps, at }: { steps: string[]; at: number }) {
  const [since] = useState(() => Date.now());
  const [now, setNow] = useState(since);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  // Past the first step, the middle ones tick on a clock while the postings come in.
  const shown = at === 0 ? 0 : Math.min(steps.length - 1, at + Math.floor((now - since) / 9000));
  return (
    <ol className="cc-steps">
      {steps.map((step, i) => (
        <li key={step} className={i === shown ? "is-active" : i < shown ? "is-done" : undefined}>
          {i === shown ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : i < shown ? <Check className="h-4 w-4" aria-hidden /> : <span className="cc-steps__dot" aria-hidden />}
          {step}
        </li>
      ))}
    </ol>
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
  goalRoles = [],
  hasResume,
  onSaveResume,
}: {
  role: RoleId | null;
  /** The target roles picked in Goals: what Grade measures against. */
  goalRoles?: RoleId[];
  hasResume: boolean;
  /** Saves the chosen PDF as the portfolio resume. Returns false when it did not save. */
  onSaveResume?: (file: File) => Promise<boolean>;
}) {
  const ids = useId();
  const { editGoals } = useAcademyGoals();
  const [source, setSource] = useState<ResumeSource>(hasResume ? "uploaded" : "file");
  const [dragging, setDragging] = useState(false);
  const [saveToo, setSaveToo] = useState(!hasResume);
  const [role, setRole] = useState<RoleId>(goalRoles[0] ?? initialRole ?? "soc-analyst");
  // The distinct tracks the student targets, each with a role to render as. A
  // help-desk and a SOC goal read as two different resumes, so the student picks
  // which the portfolio renders rather than having both voices mixed into one.
  const trackChoices = useMemo(() => {
    const seen = new Map<Track, RoleId>();
    for (const r of goalRoles) {
      const t = TRACK_OF[r];
      if (t && !seen.has(t)) seen.set(t, r);
    }
    return [...seen.entries()].map(([track, roleId]) => ({ track, roleId, label: TRACK_NAME[track] }));
  }, [goalRoles]);
  const [mode, setMode] = useState<CareerMode>("grade");
  // The grade's live postings and the skills they ask for; null until they land, or when none could be read.
  const [market, setMarket] = useState<CareerMarket | null>(null);
  const [marketWait, setMarketWait] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [jd, setJd] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [grade, setGrade] = useState<CareerGrade | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | undefined>(undefined);
  const [view, setView] = useState<View>("fix");
  // Bullet index to the blanks typed in, and to the finished text once applied.
  const [fills, setFills] = useState<Record<number, string[]>>({});
  const [applied, setApplied] = useState<Record<number, string>>({});
  // A rewrite the student reworded in their own words, by bullet.
  const [edits, setEdits] = useState<Record<number, string>>({});
  const [addSkills, setAddSkills] = useState<string[]>([]);
  const docRef = useRef<HTMLDivElement>(null);
  const [savingUpdated, setSavingUpdated] = useState(false);
  const [updatedSaved, setUpdatedSaved] = useState(false);
  const [updatedSaveError, setUpdatedSaveError] = useState<string | null>(null);

  const [location, setLocation] = useState("");
  const [needState, setNeedState] = useState(false);
  const [remote, setRemote] = useState(true);
  const [days, setDays] = useState<JobWindow>(7);
  const [searching, setSearching] = useState(false);
  const [jobs, setJobs] = useState<CareerJob[] | null>(null);
  const [sources, setSources] = useState(SOURCES_START);
  const [jobError, setJobError] = useState<string | null>(null);
  // The posting the scan aims at. Before a scan it sets the targets the server
  // scores against; after one, the live score re-targets on the spot.
  const [aim, setAim] = useState<CareerJob | null>(null);
  // The scan's signed request for rewrites, kept so a failed one can be retried.
  const [rewriteReq, setRewriteReq] = useState<RewriteReq | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [rewriteStart, setRewriteStart] = useState(0);

  const reading = stage === "reading";
  const hasJob = Boolean(aim && aim.keywords.length >= 3) || jd.trim().length >= 40;
  const canGrade = !reading && (source !== "uploaded" || hasResume) && (source !== "file" || Boolean(file)) && (mode === "grade" || hasJob);
  const goalLabels = goalRoles.length ? goalRoles.slice(0, 3).map((r) => ROLES.find((x) => x.id === r)?.label ?? r) : [ROLES.find((x) => x.id === role)?.label ?? role];

  function pick(f: File | null | undefined) {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      // Most resumes start as a Word or Google Doc: say exactly how to turn one into a PDF.
      const ext = f.name.toLowerCase().split(".").pop() ?? "";
      return setError(
        ["doc", "docx", "odt", "rtf", "pages"].includes(ext)
          ? "That's a document file · Open it and choose File › Save As › PDF (in Google Docs: File › Download › PDF), then drop the PDF here"
          : ["png", "jpg", "jpeg", "heic", "webp"].includes(ext)
            ? "That's a picture · An ATS cannot read text in an image · Export your resume as a PDF from Word or Google Docs"
            : "Choose a PDF · Save or download your resume as a PDF first",
      );
    }
    if (f.size > MAX_PDF) return setError("Keep the PDF under 4 MB");
    setError(null);
    setFile(f);
  }

  async function runGrade() {
    if (!canGrade) return;
    setStage("reading");
    setError(null);
    setGrade(null);
    setFills({});
    setEdits({});
    setApplied({});
    setAddSkills([]);
    setJobs(null);
    setMarket(null);
    setMarketWait(false);
    setView(mode === "grade" ? "bullets" : "fix");
    // Saved first, so the portfolio has it even if the grade fails.
    if (source === "file" && file && saveToo && onSaveResume) await onSaveResume(file);
    const form = new FormData();
    form.set("source", source);
    form.set("mode", mode);
    form.set("role", role);
    form.set("day", localDay());
    if (mode === "scan" && jd.trim() && !aim) form.set("jobDescription", jd.trim());
    if (mode === "scan" && aim) {
      form.set("jobTitle", `${aim.title}${aim.company ? ` at ${aim.company}` : ""}`);
      form.set("jobKeywords", JSON.stringify(aim.keywords));
    }
    if (source === "file" && file) form.set("file", file);
    let got = false;
    let req: RewriteReq | null = null;
    // Grade: the rewrites start the moment the resume is read, while the postings come in.
    let early: Promise<void> | null = null;
    setRewriteReq(null);
    setRewriteError(null);
    try {
      const res = await academyFetch("/academy/api/career?op=grade", { method: "POST", body: form });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "Could not grade it this time · Try again");
        setStage("idle");
        return;
      }
      await readLines(res, (msg) => {
        if (msg.type === "grade" && msg.grade) {
          got = true;
          req = (msg.rewrite as RewriteReq | undefined) ?? null;
          setGrade(msg.grade as CareerGrade);
          setLeft(msg.left as number | undefined);
          setStage(req?.bullets.length ? "rewriting" : "done");
          if (mode === "grade") {
            setMarketWait(true);
            if (req?.bullets.length) {
              setRewriteReq(req);
              early = runRewrite(req);
            }
          }
        } else if (msg.type === "market") {
          setMarket((msg.market as CareerMarket | null) ?? null);
          const score = msg.score as Partial<CareerGrade> | null;
          // The same resume re-scored against the postings' skills; the bullets and the document stay.
          if (score) setGrade((g) => (g ? { ...g, ...score } : g));
          setMarketWait(false);
        } else if (msg.type === "error") {
          setError((msg.error as string) ?? "Could not grade it this time · Try again");
        }
      });
    } catch {
      if (!got) setError("Could not reach the grader · Check your connection");
    }
    setMarketWait(false);
    if (!got) return setStage("idle");
    if (early) return void (await early);
    // The rewrites are a request of their own, so a slow PDF read never cuts them off.
    if (req) {
      setRewriteReq(req);
      await runRewrite(req);
    } else setStage("done");
  }

  async function runRewrite(req: RewriteReq) {
    setStage("rewriting");
    setRewriteError(null);
    setRewriteStart(Date.now());
    try {
      const res = await academyFetch("/academy/api/career?op=rewrite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...req, role }),
        signal: AbortSignal.timeout(55_000),
      });
      const body = (await res.json().catch(() => ({}))) as { bullets?: CareerBullet[]; error?: string };
      // A reply that is not ours (a platform timeout page) still says what happened.
      if (!res.ok || !body.bullets)
        setRewriteError(body.error ?? (res.status === 504 ? "The rewrites took too long · Try again" : `Could not write the rewrites (${res.ok ? "empty reply" : res.status}) · Try again`));
      else setGrade((g) => (g ? { ...g, bullets: body.bullets ?? [] } : g));
    } catch {
      setRewriteError("The rewrites took too long · Try again");
    }
    setStage("done");
  }

  async function runJobs() {
    if (searching) return;
    // A state keeps the search to postings the student could actually take.
    if (!hasUsState(location)) {
      setNeedState(true);
      setJobError(STATE_REQUIRED);
      return;
    }
    setNeedState(false);
    setSearching(true);
    setJobError(null);
    setJobs(null);
    setSources(SOURCES_START);
    let got = false;
    try {
      const res = await academyFetch("/academy/api/career?op=jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role, location, remote, days, day: localDay(), have: grade?.keywords.have ?? [] }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setJobError(body.error ?? "Could not search jobs this time · Try again");
        return;
      }
      // Each source arrives on its own line: federal listings first, then the web's finds.
      await readLines(res, (msg) => {
        if (msg.type === "left") setLeft(msg.left as number);
        else if (msg.type === "jobs") {
          got = true;
          const found = (msg.jobs as CareerJob[]) ?? [];
          setJobs((list) => mergeJobs(list ?? [], found));
          const src = msg.source as JobSource | undefined;
          if (src && src in SOURCES_START) setSources((m) => ({ ...m, [src]: { done: true, off: false, count: found.length } }));
        } else if (msg.type === "source") {
          const src = msg.source as JobSource;
          if (src in SOURCES_START) setSources((m) => ({ ...m, [src]: { done: true, off: Boolean(msg.off), count: 0 } }));
        } else if (msg.type === "error") setJobError((msg.error as string) ?? "Could not search jobs this time · Try again");
      });
      if (!got) setJobs((list) => list ?? []);
    } catch {
      if (!got) setJobError("Could not reach the job search · Check your connection");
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

  // Aimed at a posting, the score is against that posting's own requirements.
  const targets = useMemo(() => {
    const fromJob = mode === "scan" && aim ? jobTargets(aim.keywords) : [];
    return fromJob.length >= 3 ? fromJob : (grade?.targets ?? []);
  }, [aim, grade, mode]);

  // The live score: the resume as it stands with the student's changes, scored by the same rules as the server.
  const live = useMemo(() => {
    if (!grade || !updated) return grade;
    const hasText = grade.source !== "portfolio" && grade.areas.find((a) => a.id === "parse")?.score === 0 ? false : null;
    return { ...grade, ...scoreResume(updated.doc, { targets, pages: grade.pages, hasText, source: grade.source, verifiedCount: grade.verifiedCount, mode }) };
  }, [grade, updated, targets, mode]);

  // What it reaches with every rewrite applied and every missing keyword the student has.
  const potential = useMemo(() => {
    if (!grade?.resume || !grade.bullets.length) return null;
    const hasText = grade.source !== "portfolio" && grade.areas.find((a) => a.id === "parse")?.score === 0 ? false : null;
    const all = grade.bullets.map((b) => ({ original: b.original, text: b.rewrite.replace(/\[[^\]]+\]/g, "12") }));
    const text = norm(docText(grade.resume));
    // Skills the student may well have used; never a certification, which takes an exam to add.
    const missing = targets.filter((k) => !hasSkill(text, k) && !isCert(k) && !isJobTitle(k));
    return scoreResume(applyChanges(grade.resume, all, missing, { educationFirst }).doc, { targets, pages: grade.pages, hasText, source: grade.source, verifiedCount: grade.verifiedCount, mode }).total;
  }, [grade, educationFirst, targets, mode]);

  const total = live?.total ?? 0;
  const letter = letterGrade(total);
  const startLetter = grade ? letterGrade(grade.total) : letter;
  const reachLetter = potential !== null ? letterGrade(potential) : null;
  // How many postings asked for each skill, for the grade's skill chips.
  const demand = useMemo(() => new Map((market?.skills ?? []).map((x) => [x.skill, x.count])), [market]);
  const shown = useCountUp(total);
  const gain = grade && live ? live.total - grade.total : 0;

  /** The line to apply: the student's own wording when they edited it (with no blanks left), else the filled rewrite. */
  const finalText = (i: number): string | null => {
    const b = grade?.bullets[i];
    if (!b) return null;
    if (i in edits) {
      const own = edits[i].replace(/\s+/g, " ").trim();
      return own && !/\[[^\]]*\]/.test(own) ? own : null;
    }
    return filled(b.rewrite, fills[i] ?? []);
  };
  function applyOne(i: number) {
    const text = finalText(i);
    if (text) setApplied((a) => ({ ...a, [i]: text }));
  }

  async function saveUpdatedResume() {
    if (!updated || !onSaveResume) return;
    setSavingUpdated(true);
    setUpdatedSaveError(null);
    try {
      const blob = await buildResumePdf(updated.doc);
      const name = `${(updated.doc.name || "Resume").replace(/[^\p{L}\p{N} ]+/gu, "").trim() || "Resume"}.pdf`;
      const file = new File([blob], name, { type: "application/pdf" });
      const ok = await onSaveResume(file);
      if (ok) {
        setUpdatedSaved(true);
        window.setTimeout(() => setUpdatedSaved(false), 2500);
      } else setUpdatedSaveError("Could not save it · Try again");
    } catch {
      setUpdatedSaveError("Could not build the PDF · Try again");
    }
    setSavingUpdated(false);
  }
  const ready = grade ? grade.bullets.map((_, i) => i).filter((i) => !(i in applied) && finalText(i) !== null) : [];

  // Applied work lives only in this page: ask before a refresh or a closed tab throws it away.
  const unsaved = Object.keys(applied).length > 0 || addSkills.length > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const applyBar =
    changes > 0 ? (
      <div className="cc-applybar">
        <span>
          <TrendingUp className="h-4 w-4" aria-hidden /> {changes} {changes === 1 ? "change" : "changes"} applied
          {mode === "grade" ? ` · Grade now ${letter}` : gain > 0 ? ` · +${gain} points` : ""}
        </span>
        <button type="button" className="pf-btn pf-btn--primary" onClick={() => setView("resume")}>
          See updated resume <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    ) : null;

  function aimAt(j: CareerJob | null) {
    setAim(j);
    // From the grade's postings, aiming switches to the job's ATS score, no new scan needed.
    if (j && grade) {
      setMode("scan");
      setView("keywords");
    } else if (!j && grade && market) setMode("grade");
  }

  // Fit against the resume as it stands now, once there is one.
  const fitOf = (j: CareerJob) => (updated ? jobFit(updated.doc, j.keywords) : grade ? { matched: j.matched, missing: j.missing, match: j.match } : null);

  const jobForm = (
    <>
      <div className="cc-jobform">
        <LocationField
          value={location}
          onChange={(v) => {
            setLocation(v);
            if (needState && hasUsState(v)) {
              setNeedState(false);
              setJobError(null);
            }
          }}
          onEnter={runJobs}
          invalid={needState}
        />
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
        <button type="button" className="cc-remote" aria-pressed={remote} onClick={() => setRemote((r) => !r)}>
          {remote ? <Check className="h-4 w-4" aria-hidden /> : <Globe className="h-4 w-4" aria-hidden />}
          Remote
        </button>
        {/* Outlined, so the one filled button on the screen is the main action below. */}
        <button type="button" className="cc-findbtn" disabled={searching} onClick={runJobs}>
          {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
          {searching ? "Searching" : jobs ? "Search again" : "Search"}
        </button>
      </div>
      {searching ? (
        <JobSearchProgress sources={sources} found={jobs?.length ?? 0} />
      ) : (
        <small className="cc-help">{jobs?.length ? `${jobs.length} open postings · Best match first` : "Entry-level postings · Uses 1 Coach chat"}</small>
      )}
      {jobError && (
        <p className="cc-error" role="alert">
          {jobError}
        </p>
      )}
      {jobs && jobs.length === 0 && !searching && (
        <div className="cc-empty" role="status">
          <Search className="h-4 w-4" aria-hidden />
          <span>
            <b>No open postings found</b>
            <small>
              {days < 30
                ? "Try Past month for a wider window."
                : !remote
                  ? "Turn on Remote to include jobs you can do from home."
                  : "Try a nearby state or a bigger city."}
            </small>
          </span>
        </div>
      )}
    </>
  );

  const jobListOf = (list: CareerJob[] | null) =>
    list && list.length > 0 && (
    <ul className="cc-jobs">
      {list.map((j) => {
        const fit = fitOf(j);
        const aimed = aim?.url === j.url;
        return (
          <li key={j.url} className={`cc-job${aimed ? " is-aimed" : ""}`}>
            <div className="cc-job__head">
              {fit && <span className={`cc-match${fit.match >= 75 ? " is-good" : fit.match >= 50 ? " is-mid" : ""}`}>{fit.match}%</span>}
              <div className="cc-job__title">
                <b>{j.title}</b>
                <small>
                  {[j.company, j.location].filter(Boolean).join(" · ")}
                  <span className={`cc-age${j.daysAgo !== null && j.daysAgo <= 2 ? " is-new" : ""}`}>{postedLabel(j.daysAgo)}</span>
                  {j.source === "usajobs" && <span className="cc-src">USAJOBS</span>}
                </small>
              </div>
            </div>
            {fit ? (
              fit.missing.length > 0 && (
                <div className="cc-job__gap">
                  <span>Add to match</span>
                  <div className="cc-chips">
                    {fit.missing.slice(0, 6).map((k) => (
                      <span key={k} className="cc-chip cc-chip--miss">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )
            ) : (
              j.keywords.length > 0 && (
                <div className="cc-job__gap">
                  <span>Asks for</span>
                  <div className="cc-chips">
                    {j.keywords.slice(0, 6).map((k) => (
                      <span key={k} className="cc-chip">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )
            )}
            {j.tip && <p className="cc-job__tip">{j.tip}</p>}
            <div className="cc-job__actions">
              {j.keywords.length >= 3 && (
                <button type="button" className={`pf-btn${aimed ? "" : " pf-btn--primary"}`} aria-pressed={aimed} onClick={() => aimAt(aimed ? null : j)}>
                  {aimed ? <Check className="h-4 w-4" aria-hidden /> : <Crosshair className="h-4 w-4" aria-hidden />}
                  {aimed ? "Scanning for this job" : grade ? "Scan for this job" : "Scan for this job"}
                </button>
              )}
              <a className="pf-btn" href={j.url} target="_blank" rel="noreferrer">
                View posting <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
  const jobList = jobListOf(jobs);

  const aimCard = aim && (
    <div className="cc-aim">
      <Crosshair className="h-4 w-4" aria-hidden />
      <span>
        <small>{grade ? "Scored for" : "Scanning for"}</small>
        <b>
          {aim.title}
          {aim.company ? ` · ${aim.company}` : ""}
        </b>
      </span>
      <a href={aim.url} target="_blank" rel="noreferrer" aria-label="View posting">
        <ArrowUpRight className="h-4 w-4" aria-hidden />
      </a>
      <button type="button" onClick={() => aimAt(null)} aria-label={grade && market ? "Back to the grade" : "Choose another job"}>
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );

  // ── Before a grade: one clear thing to do ──
  if (!grade && !reading) {
    return (
      <div className="cc">
        <div className="cc-start">
          <div className="cc-modebar">
            <div className="cc-mode" role="tablist" aria-label="What to do">
              {MODES.map((m) => (
                <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} onClick={() => setMode(m.id)}>
                  {m.id === "grade" ? <Award className="h-4 w-4" aria-hidden /> : <Crosshair className="h-4 w-4" aria-hidden />}
                  {m.label}
                </button>
              ))}
            </div>
            <p className="cc-mode__note">{MODES.find((m) => m.id === mode)?.sub}</p>
          </div>

          {/* The resume to use: one slim card, with the source switch in its header. */}
          <div className="cc-resume">
            <div className="cc-resume__head">
              <span className="cc-label" id={`${ids}-src`}>
                Resume
              </span>
              <div className="cc-srcs" role="group" aria-labelledby={`${ids}-src`}>
                {SOURCES.filter((x) => x.id !== "uploaded" || hasResume).map((x) => (
                  <button key={x.id} type="button" aria-pressed={source === x.id} onClick={() => setSource(x.id)}>
                    {x.label}
                  </button>
                ))}
              </div>
            </div>
          {source === "file" ? (
            <label
              className={`cc-hero-drop${dragging ? " is-over" : ""}${file ? " has-file" : ""}`}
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
              <span className="cc-hero-drop__icon">{file ? <FileText className="h-5 w-5" aria-hidden /> : <FileUp className="h-5 w-5" aria-hidden />}</span>
              {file ? (
                <span className="cc-hero-drop__text">
                  <b>{file.name}</b>
                  <small>{Math.max(1, Math.round(file.size / 1024))} KB · Click to change</small>
                </span>
              ) : (
                <span className="cc-hero-drop__text">
                  <b>Drop your resume PDF here</b>
                  <small>Or click to choose one · From Word or Google Docs, save it as a PDF first</small>
                </span>
              )}
              <input type="file" accept="application/pdf" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          ) : (
            <div className="cc-hero-drop is-static">
              <span className="cc-hero-drop__icon">{source === "uploaded" ? <FileText className="h-5 w-5" aria-hidden /> : <Sparkles className="h-5 w-5" aria-hidden />}</span>
              <span className="cc-hero-drop__text">
                <b>{source === "uploaded" ? "Your saved resume" : "A resume built from your portfolio"}</b>
                <small>{source === "uploaded" ? "The PDF on your portfolio" : "Your labs, skills and certs"}</small>
              </span>
            </div>
          )}
          </div>

          {source === "portfolio" && trackChoices.length > 1 && (
            <div className="cc-target">
              <span className="cc-label" id={`${ids}-render`}>Render as</span>
              <div className="cc-srcs" role="group" aria-labelledby={`${ids}-render`}>
                {trackChoices.map((c) => (
                  <button key={c.track} type="button" aria-pressed={TRACK_OF[role] === c.track} onClick={() => setRole(c.roleId)}>
                    {c.label}
                  </button>
                ))}
              </div>
              <small className="cc-help">Each shows the work that fits the role, in that role&apos;s voice. SOC Center cases go to the SOC portfolio, your lab work to Help Desk, and shared work to both.</small>
            </div>
          )}

          {source === "file" && file && onSaveResume && (
            <label className="cc-check">
              <input type="checkbox" checked={saveToo} onChange={(e) => setSaveToo(e.target.checked)} />
              {hasResume ? "Replace my portfolio resume" : "Save to my portfolio"}
            </label>
          )}

          {mode === "grade" ? (
            goalRoles.length ? (
              // Wears the same field box as the role picker below, so the
              // panel reads the same whichever one shows.
              <div className="cc-target cc-goalline">
                <span className="cc-label">Grading for</span>
                <span className="cc-goalline__row">
                  <Check className="h-4 w-4" aria-hidden />
                  <b>{goalLabels.join(", ")}</b>
                  <button type="button" className="cc-goalline__edit" onClick={editGoals}>
                    Change <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </span>
              </div>
            ) : (
              <div className="cc-target">
                <span className="cc-label">Role to grade for</span>
                <select className="cc-select" value={role} onChange={(e) => setRole(e.target.value as RoleId)} aria-label="Target role">
                  {ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <small className="cc-help">Add more roles in Goals</small>
              </div>
            )
          ) : (
            <div className="cc-target">
              <div className="cc-scanhead">
                <span className="cc-label" id={`${ids}-find`}>
                  Find a job to scan
                </span>
                <select id={`${ids}-role`} className="cc-select" value={role} onChange={(e) => setRole(e.target.value as RoleId)} aria-label="Role to search">
                  {ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              {aimCard ?? (
                <div className="cc-finder">
                  {jobForm}
                  {jobList}
                  <details className="cc-jd cc-jd--alt" open={jd.length > 0 || undefined}>
                    <summary>
                      <span className="cc-jd__icon">
                        <FileText className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="cc-jd__text">
                        <b>Or paste a job description</b>
                        <small>For a posting you already found</small>
                      </span>
                      <ChevronDown className="cc-jd__chev h-4 w-4" aria-hidden />
                    </summary>
                    <textarea value={jd} onChange={(e) => setJd(e.target.value)} rows={6} maxLength={8000} placeholder="Paste the full job description" aria-label="Job description" />
                  </details>
                </div>
              )}
            </div>
          )}

          <button type="button" className="cc-go" disabled={!canGrade} onClick={runGrade}>
            {mode === "grade" ? <Award className="h-5 w-5" aria-hidden /> : <ScanLine className="h-5 w-5" aria-hidden />}
            {mode === "grade" ? "Grade my resume" : "Scan for this job"}
          </button>
          <small className="cc-help cc-center">
            {source === "file" && !file ? "Add your resume PDF first" : mode === "grade" ? "About 30 seconds" : hasJob ? "A few seconds" : "Pick or paste a job first"}
            {" · Uses 1 Coach chat"}
            {left !== undefined ? ` · ${left} left today` : ""}
          </small>
          {error && (
            <p className="cc-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── Reading: show the work happening ──
  // Grade waits for the postings too: a letter that changed a moment later would mislead.
  if (!grade || !live || marketWait) {
    return (
      <div className="cc">
        <div className="cc-scanning" aria-live="polite">
          <ScanVisual />
          <Steps key={grade ? "market" : "read"} steps={mode === "grade" ? gradeSteps(goalLabels.join(", ")) : SCAN_STEPS} at={grade ? 1 : 0} />
          {mode === "grade" && <small className="cc-help cc-center">About 30 seconds</small>}
        </div>
      </div>
    );
  }

  const tone = total >= 85 ? "good" : total >= 70 ? "accent" : total >= 50 ? "warn" : "bad";
  const kwHave = live.targets.length - live.keywords.missing.length;
  const kwPct = live.targets.length ? Math.round((kwHave / live.targets.length) * 100) : 0;
  const graded = mode === "grade";
  const tabs: [View, string, typeof Wand2, string | number | undefined][] = graded
    ? [
        ["bullets", "Upgrades", Wand2, grade.bullets.length || undefined],
        ["keywords", "Skills", KeyRound, live.keywords.missing.length ? `${live.keywords.missing.length} missing` : undefined],
        ["fix", "Fixes", ListChecks, live.fixFirst.length || undefined],
        ["resume", "Resume", FileText, changes || undefined],
        ["jobs", "Postings", Briefcase, market?.jobs.length || undefined],
      ]
    : [
        ["fix", "Fixes", ListChecks, live.fixFirst.length || undefined],
        ["bullets", "Bullets", Wand2, grade.bullets.length || undefined],
        ["keywords", "Keywords", KeyRound, `${kwPct}%`],
        ["resume", "Resume", FileText, changes || undefined],
        ["jobs", "Jobs", Briefcase, jobs?.length || undefined],
      ];

  return (
    <div className="cc">
      <div className="cc-result" aria-live="polite">
        <div className={`cc-hero cc-hero--${graded ? `letter-${letter}` : tone}`}>
          {graded ? <LetterTile letter={letter} /> : <Ring value={shown} size={132} />}
          <div className="cc-hero__text">
            <span className="cc-kicker">{graded ? "Resume grade" : aim ? "ATS score for this job" : "ATS score"}</span>
            <span className="cc-band">{graded ? LETTER_LINE[letter] : live.band}</span>
            <p>
              {graded
                ? market
                  ? `Skills from ${market.postings} live postings`
                  : "Live postings unavailable · Core skills used"
                : live.headline}
            </p>
            <div className="cc-hero__meta">
              {graded && better(letter, startLetter) && (
                <span className="cc-gain">
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden /> Up from {startLetter}
                </span>
              )}
              {graded && reachLetter && better(reachLetter, letter) && (
                <span className="cc-potential">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden /> Upgrades can reach {reachLetter}
                </span>
              )}
              {!graded && gain > 0 && (
                <span className="cc-gain">
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden /> +{gain} from your fixes
                </span>
              )}
              {!graded && potential !== null && potential > total && (
                <span className="cc-potential">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden /> Can reach {potential}
                </span>
              )}
            </div>
            <div className="cc-hero__actions">
              <button type="button" className="pf-btn pf-btn--primary" onClick={() => setView(grade.bullets.length || stage === "rewriting" || rewriteError ? "bullets" : "keywords")}>
                <Wand2 className="h-4 w-4" aria-hidden /> {graded ? "Upgrade my bullets" : "Optimize it"}
              </button>
              <button
                type="button"
                className="pf-btn"
                onClick={() => {
                  if (unsaved && !window.confirm("Start over? Your applied changes will be cleared. Save or download your updated resume first to keep them.")) return;
                  setGrade(null);
                  setMarket(null);
                  setStage("idle");
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> Start over
              </button>
            </div>
          </div>
        </div>

        {aimCard}

        <div className={`cc-scorecards cc-scorecards--${live.areas.length}`} role="list" aria-label="Score by area">
          {live.areas.map((a) => {
            const level = a.score >= 8 ? "good" : a.score >= 5 ? "mid" : "low";
            return (
              <button key={a.id} type="button" role="listitem" className={`cc-scorecard cc-scorecard--${level}`} onClick={() => setView(AREA_VIEW[a.id])} title={CAREER_AREAS.find((x) => x.id === a.id)?.hint}>
                <span className="cc-scorecard__label">{a.label}</span>
                {graded ? (
                  <b>{letterGrade(a.score * 10)}</b>
                ) : (
                  <b>
                    {a.score}
                    <small>/10</small>
                  </b>
                )}
                <span className="cc-scorecard__bar" aria-hidden>
                  <span style={{ width: `${a.score * 10}%` }} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="cc-tabs" role="tablist" aria-label="Results">
          {tabs.map(([id, label, Icon, badge]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}>
              <Icon className="h-4 w-4" aria-hidden />
              {label}
              {badge !== undefined && <span className="cc-tabs__badge">{badge}</span>}
            </button>
          ))}
        </div>

        {error && (
          <p className="cc-error" role="alert">
            {error}
          </p>
        )}

        {view === "fix" && (
          <div className="cc-panel">
            {live.fixPlan.length > 0 ? (
              <ol className="cc-fixplan">
                {live.fixPlan.map((f, i) => {
                  const go = AREA_VIEW[f.area];
                  const body = (
                    <>
                      <span className="cc-fixplan__n">{i + 1}</span>
                      <span className="cc-fixplan__text">{f.text}</span>
                      {!graded && <span className="cc-fixplan__pts">up to +{f.points}</span>}
                    </>
                  );
                  // Keywords and bullets are fixed right here; headings, contact details and links are edits in the file itself.
                  return (
                    <li key={i}>
                      {go === "fix" ? (
                        <div className="cc-fixplan__row">{body}</div>
                      ) : (
                        <button type="button" onClick={() => setView(go)}>
                          {body}
                          <ArrowRight className="h-4 w-4" aria-hidden />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="cc-help">Nothing big left to fix.</p>
            )}
            <div className="cc-harvard">
              <h4>
                Harvard format
                <small>
                  {live.harvard.filter((h) => h.pass).length} of {live.harvard.filter((h) => h.pass !== null).length} met
                </small>
              </h4>
              <ul>
                {live.harvard.map((h) => (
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
            <details className="cc-notes">
              <summary>
                Details by area <Plus className="h-4 w-4" aria-hidden />
              </summary>
              {live.areas
                .filter((a) => a.notes.length)
                .map((a) => (
                  <div key={a.id} className="cc-notes__area">
                    <div className="cc-notes__head">
                      <b>{a.label}</b>
                      <span className={`cc-notes__score cc-bar--${a.score >= 8 ? "good" : a.score >= 5 ? "mid" : "low"}`}>{graded ? letterGrade(a.score * 10) : `${a.score}/10`}</span>
                    </div>
                    <ul>
                      {a.notes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                ))}
            </details>
          </div>
        )}

        {view === "bullets" && (
          <div className="cc-panel">
            <div className="cc-formula">
              <ol className="cc-formula__parts" aria-label="What a strong bullet shows">
                <li><b>What</b><span>The task you did</span></li>
                <li><b>How</b><span>The tool or method</span></li>
                <li><b>Scale</b><span>How much or how many</span></li>
                <li><b>Impact</b><span>What changed after</span></li>
              </ol>
              <p>Fill in your real numbers, then Apply.</p>
            </div>
            {stage === "rewriting" && <RewriteWait since={rewriteStart} bullets={rewriteReq?.bullets ?? []} />}
            {stage !== "rewriting" && rewriteError && (
              <div className="cc-writing cc-writing--error" role="alert">
                <span>{rewriteError}</span>
                {rewriteReq && (
                  <button type="button" className="pf-btn" onClick={() => runRewrite(rewriteReq)}>
                    <RotateCcw className="h-4 w-4" aria-hidden /> Try again
                  </button>
                )}
              </div>
            )}
            {stage !== "rewriting" && !rewriteError && grade.bullets.length === 0 && (
              <p className="cc-help">{rewriteReq ? "Your bullets are already strong." : "No bullets found · Add 3 to 5 per job"}</p>
            )}
            {ready.length > 1 && (
              <button type="button" className="pf-btn cc-applyall" onClick={() => ready.forEach(applyOne)}>
                <Check className="h-4 w-4" aria-hidden /> Apply all {ready.length} ready
              </button>
            )}
            <ul className="cc-bullets">
              {grade.bullets.map((b, i) => {
                const done = i in applied;
                const editing = i in edits;
                const text = finalText(i);
                const blanks = editing ? 0 : blankCount(b.rewrite);
                return (
                  <li key={i} className={`cc-bullet${done ? " is-applied" : ""}`}>
                    <div className="cc-bullet__was">
                      <span className="cc-tag">Before</span>
                      {b.original}
                    </div>
                    <div className="cc-parts">
                      {PARTS.map((p) => (
                        <span key={p.id} className={`cc-part${b[p.id] ? " is-on" : ""}`}>
                          {b[p.id] ? <Check className="h-3 w-3" aria-hidden /> : <X className="h-3 w-3" aria-hidden />}
                          {p.label}
                          <span className="sr-only">{b[p.id] ? " present" : " missing"}</span>
                        </span>
                      ))}
                    </div>
                    <div className="cc-bullet__after">
                      <span className="cc-tag cc-tag--after">After</span>
                      {editing && !done ? (
                        <textarea
                          className="cc-edit"
                          value={edits[i]}
                          rows={3}
                          maxLength={400}
                          aria-label="Your wording for this bullet"
                          onChange={(e) => setEdits((m) => ({ ...m, [i]: e.target.value }))}
                        />
                      ) : done ? (
                        <p className="cc-line">{applied[i]}</p>
                      ) : (
                        <BlankLine text={b.rewrite} values={fills[i] ?? []} locked={done} onChange={(v) => setFills((f) => ({ ...f, [i]: v }))} />
                      )}
                    </div>
                    {(b.why || b.guarded) && <small className="cc-bullet__why">{[b.why, b.guarded ? "Add your real number" : ""].filter(Boolean).join(" · ")}</small>}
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
                          <small className="cc-help">{editing ? (text ? "Your wording · Ready" : "Replace every [blank] with your real detail") : text || !blanks ? "Ready" : `Fill ${blanks === 1 ? "1 blank" : `${blanks} blanks`}`}</small>
                          <button
                            type="button"
                            className="cc-copy"
                            onClick={() =>
                              setEdits((m) => {
                                const next = { ...m };
                                if (editing) delete next[i];
                                else next[i] = filled(b.rewrite, fills[i] ?? []) ?? b.rewrite;
                                return next;
                              })
                            }
                          >
                            {editing ? <Undo2 className="h-3.5 w-3.5" aria-hidden /> : <Pencil className="h-3.5 w-3.5" aria-hidden />} {editing ? "Use suggestion" : "Edit"}
                          </button>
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
            {grade.bullets.length > 0 && <p className="cc-honest">Keep only lines you can explain in an interview.</p>}
            {applyBar}
          </div>
        )}

        {view === "keywords" && (
          <div className="cc-panel cc-kw">
            <div className="cc-kwmeter">
              <div className="cc-kwmeter__head">
                <b>
                  {kwHave} of {live.targets.length} {graded ? "in-demand skills on your resume" : "keywords matched"}
                </b>
                <span className={kwPct >= 75 ? "is-good" : undefined}>{kwPct}%</span>
              </div>
              <div className="cc-kwmeter__bar">
                <span style={{ width: `${kwPct}%` }} />
                <i title="75% target" />
              </div>
              <small className="cc-help">{graded && market ? `${market.postings} postings checked` : "Aim for 75%"}</small>
            </div>
            {(live.keywords.missing.some((k) => !isCert(k) && !isJobTitle(k)) || addSkills.length > 0) && (
              <div>
                <h4>Missing · Tap the ones you have used</h4>
                <div className="cc-chips">
                  {/* Skills only: a certification takes an exam and a job title goes in the summary, so neither is one tap away. */}
                  {[...live.keywords.missing.filter((k) => !isCert(k) && !isJobTitle(k)), ...addSkills.filter((k) => !live.keywords.missing.includes(k))].map((k) => {
                    const on = addSkills.includes(k);
                    return (
                      <button key={k} type="button" className={`cc-chip cc-chip--miss cc-chip--btn${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => setAddSkills((list) => (on ? list.filter((x) => x !== k) : [...list, k]))}>
                        {on ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Plus className="h-3.5 w-3.5" aria-hidden />}
                        {k}
                        {graded && market && demand.get(k) ? <span className="cc-chip__n">{demand.get(k)}/{market.postings}</span> : null}
                      </button>
                    );
                  })}
                </div>
                <p className="cc-help">Tapped skills go in your Skills section.</p>
              </div>
            )}
            {live.keywords.missing.some((k) => isCert(k) || isJobTitle(k)) && (
              <div>
                <h4>Also asked for</h4>
                <div className="cc-chips">
                  {live.keywords.missing
                    .filter((k) => isCert(k) || isJobTitle(k))
                    .map((k) => (
                      <span key={k} className="cc-chip cc-chip--miss">
                        {k}
                        {graded && market && demand.get(k) ? <span className="cc-chip__n">{demand.get(k)}/{market.postings}</span> : null}
                      </span>
                    ))}
                </div>
                <p className="cc-help">
                  {[
                    live.keywords.missing.some(isCert) ? "List a certification once you have earned or scheduled it" : "",
                    live.keywords.missing.some(isJobTitle) ? "Name the role you want in your summary" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            )}
            {kwHave > 0 && (
              <div>
                <h4>Matched</h4>
                <div className="cc-chips">
                  {live.targets
                    .filter((k) => !live.keywords.missing.includes(k))
                    .map((k) => (
                      <span key={k} className="cc-chip cc-chip--have">
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        {k}
                        {graded && market && demand.get(k) ? <span className="cc-chip__n">{demand.get(k)}/{market.postings}</span> : null}
                      </span>
                    ))}
                </div>
              </div>
            )}
            {applyBar}
            {updated && (
              <details className="cc-atswrap">
                <summary>
                  <ScanLine className="h-4 w-4" aria-hidden /> See what an ATS reads
                </summary>
                <AtsView doc={updated.doc} keywords={live.targets} />
              </details>
            )}
          </div>
        )}

        {view === "resume" && (
          <div className="cc-panel">
            {updated ? (
              <>
                <div className="cc-doc__bar">
                  <small className="cc-help">
                    {changes ? `${changes} ${changes === 1 ? "change" : "changes"} applied, highlighted below` : "Applied changes show here"}
                    {educationFirst ? " · Education moved to the top" : ""}
                  </small>
                  <div className="cc-doc__actions">
                    <CopyLine text={resumeText(updated.doc)} />
                    <button type="button" className="pf-btn" onClick={() => docRef.current && printResume(docRef.current, updated.doc.name)}>
                      <Download className="h-4 w-4" aria-hidden /> Download PDF
                    </button>
                    {onSaveResume && (
                      <button type="button" className="pf-btn pf-btn--primary" disabled={savingUpdated} onClick={saveUpdatedResume}>
                        {savingUpdated ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        ) : updatedSaved ? (
                          <Check className="h-4 w-4" aria-hidden />
                        ) : (
                          <Download className="h-4 w-4" aria-hidden />
                        )}
                        {savingUpdated ? "Saving…" : updatedSaved ? "Saved" : "Save to my portfolio"}
                      </button>
                    )}
                  </div>
                  {updatedSaveError && (
                    <p className="cc-error" role="alert">
                      {updatedSaveError}
                    </p>
                  )}
                </div>
                {updated.missed > 0 && <p className="cc-help">{updated.missed === 1 ? "One change" : `${updated.missed} changes`} did not fit · Copy {updated.missed === 1 ? "it" : "them"} by hand</p>}
                <div className="cc-doc">
                  <HarvardDoc doc={updated.doc} changed={updated.changed} innerRef={docRef} />
                </div>
                <p className="cc-help">In the print window, choose Save as PDF.</p>
              </>
            ) : (
              <p className="cc-help">Could not read this layout · Copy each rewrite by hand</p>
            )}
          </div>
        )}

        {view === "jobs" && (
          <div className="cc-panel">
            {graded ? (
              market?.jobs.length ? (
                <>
                  <p className="cc-help">Postings behind your grade · Scan one for your match</p>
                  {jobListOf(market.jobs)}
                </>
              ) : (
                <p className="cc-help">Postings unavailable · Try again in a few minutes</p>
              )
            ) : (
              <>
                {jobForm}
                {jobList}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
