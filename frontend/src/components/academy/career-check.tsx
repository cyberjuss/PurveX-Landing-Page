"use client";

import { useEffect, useId, useMemo, useRef, useState, type Ref } from "react";
import { ArrowRight, ArrowUpRight, Briefcase, Check, Clock, Copy, Download, FileText, FileUp, KeyRound, ListChecks, Loader2, MapPin, Minus, Plus, RotateCcw, Crosshair, Globe, ScanLine, Search, Sparkles, TrendingUp, Undo2, Wand2, X } from "lucide-react";
import { academyFetch, localDay } from "@/lib/academy-client";
import { ROLES, type RoleId } from "@/lib/academy-certs";
import { applyChanges, byFit, CAREER_AREAS, type CareerAreaId, JOB_WINDOWS, postedLabel, resumeText, type CareerBullet, type CareerGrade, type CareerJob, type JobWindow, type ResumeDoc, type ResumeSource } from "@/lib/career-check-shared";
import { aliasesOf, docText, hasSkill, jobFit, jobTargets, norm, scoreResume, skillsIn } from "@/lib/career-ats";
import "./career-check.css";

// Resume check and job match. Drop a PDF, watch it scanned the way an ATS reads
// it, get a score in seconds, then raise it live: every applied rewrite and
// confirmed skill re-scores the resume on the spot.

type View = "fix" | "bullets" | "keywords" | "resume" | "jobs";
type Stage = "idle" | "reading" | "rewriting" | "done";
// Where each part of the score gets raised.
const AREA_VIEW: Record<CareerAreaId, View> = { keywords: "keywords", impact: "bullets", parse: "fix", essentials: "fix", evidence: "fix" };

type RewriteReq = { bullets: string[]; token: string; missing: string[]; jobDescription: string };

const SOURCES: { id: ResumeSource; label: string }[] = [
  { id: "file", label: "Upload a PDF" },
  { id: "uploaded", label: "Use my saved resume" },
  { id: "portfolio", label: "Build from my portfolio" },
];

const STEPS = ["Reading your resume like an ATS", "Matching recruiter keywords", "Checking recruiter and Harvard rules", "Writing stronger bullets"];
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
  const terms = [...targets.map((t) => ({ t, target: true })), ...skillsIn(line).filter((k) => !targets.includes(k)).map((t) => ({ t, target: false }))];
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
  const [stage, setStage] = useState<Stage>("idle");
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
  // The posting the scan aims at. Before a scan it sets the targets the server
  // scores against; after one, the live score re-targets on the spot.
  const [aim, setAim] = useState<CareerJob | null>(null);
  const [finder, setFinder] = useState(false);
  // The scan's signed request for rewrites, kept so a failed one can be retried.
  const [rewriteReq, setRewriteReq] = useState<RewriteReq | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [rewriteStart, setRewriteStart] = useState(0);

  const reading = stage === "reading";
  const canGrade = !reading && (source !== "uploaded" || hasResume) && (source !== "file" || Boolean(file));

  function pick(f: File | null | undefined) {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return setError("Choose a PDF file");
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
    setApplied({});
    setAddSkills([]);
    setJobs(null);
    setView("fix");
    // Saved first, so the portfolio has it even if the grade fails.
    if (source === "file" && file && saveToo && onSaveResume) await onSaveResume(file);
    const form = new FormData();
    form.set("source", source);
    form.set("role", role);
    form.set("day", localDay());
    if (jd.trim() && !aim) form.set("jobDescription", jd.trim());
    if (aim) {
      form.set("jobTitle", `${aim.title}${aim.company ? ` at ${aim.company}` : ""}`);
      form.set("jobKeywords", JSON.stringify(aim.keywords));
    }
    if (source === "file" && file) form.set("file", file);
    let got = false;
    let req: RewriteReq | null = null;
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
        } else if (msg.type === "error") {
          setError((msg.error as string) ?? "Could not grade it this time · Try again");
        }
      });
    } catch {
      if (!got) setError("Could not reach the grader · Check your connection");
    }
    if (!got) return setStage("idle");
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
      if (!res.ok || !body.bullets) setRewriteError(body.error ?? "Could not write the rewrites · Try again");
      else setGrade((g) => (g ? { ...g, bullets: body.bullets ?? [] } : g));
    } catch {
      setRewriteError("The rewrites took too long · Try again");
    }
    setStage("done");
  }

  async function runJobs() {
    if (searching) return;
    setSearching(true);
    setJobError(null);
    setJobs(null);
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
          setJobs((list) => mergeJobs(list ?? [], (msg.jobs as CareerJob[]) ?? []));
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
    const fromJob = aim ? jobTargets(aim.keywords) : [];
    return fromJob.length >= 3 ? fromJob : (grade?.targets ?? []);
  }, [aim, grade]);

  // The live score: the resume as it stands with the student's changes, scored by the same rules as the server.
  const live = useMemo(() => {
    if (!grade || !updated) return grade;
    const hasText = grade.source !== "portfolio" && grade.areas.find((a) => a.id === "parse")?.score === 0 ? false : null;
    return { ...grade, ...scoreResume(updated.doc, { targets, pages: grade.pages, hasText, source: grade.source }) };
  }, [grade, updated, targets]);

  // What it reaches with every rewrite applied and every missing keyword the student has.
  const potential = useMemo(() => {
    if (!grade?.resume || !grade.bullets.length) return null;
    const hasText = grade.source !== "portfolio" && grade.areas.find((a) => a.id === "parse")?.score === 0 ? false : null;
    const all = grade.bullets.map((b) => ({ original: b.original, text: b.rewrite.replace(/\[[^\]]+\]/g, "12") }));
    const text = norm(docText(grade.resume));
    const missing = targets.filter((k) => !hasSkill(text, k));
    return scoreResume(applyChanges(grade.resume, all, missing, { educationFirst }).doc, { targets, pages: grade.pages, hasText, source: grade.source }).total;
  }, [grade, educationFirst, targets]);

  const total = live?.total ?? 0;
  const shown = useCountUp(total);
  const gain = grade && live ? live.total - grade.total : 0;

  function applyOne(i: number) {
    const b = grade?.bullets[i];
    const text = b ? filled(b.rewrite, fills[i] ?? []) : null;
    if (text) setApplied((a) => ({ ...a, [i]: text }));
  }
  const ready = grade ? grade.bullets.map((_, i) => i).filter((i) => !(i in applied) && filled(grade.bullets[i].rewrite, fills[i] ?? []) !== null) : [];

  const applyBar =
    changes > 0 ? (
      <div className="cc-applybar">
        <span>
          <TrendingUp className="h-4 w-4" aria-hidden /> {changes} {changes === 1 ? "change" : "changes"} applied{gain > 0 ? ` · +${gain} points` : ""}
        </span>
        <button type="button" className="pf-btn pf-btn--primary" onClick={() => setView("resume")}>
          See updated resume <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    ) : null;

  function aimAt(j: CareerJob | null) {
    setAim(j);
    if (j && grade) setView("keywords");
  }

  // Fit against the resume as it stands now, once there is one.
  const fitOf = (j: CareerJob) => (updated ? jobFit(updated.doc, j.keywords) : grade ? { matched: j.matched, missing: j.missing, match: j.match } : null);

  const jobForm = (
    <>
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
        <button type="button" className="cc-remote" aria-pressed={remote} onClick={() => setRemote((r) => !r)}>
          {remote ? <Check className="h-4 w-4" aria-hidden /> : <Globe className="h-4 w-4" aria-hidden />}
          Remote
        </button>
      </div>
      <button type="button" className="pf-btn pf-btn--primary cc-findbtn" disabled={searching} onClick={runJobs}>
        {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
        {searching ? "Searching" : jobs ? "Search again" : "Find jobs"}
      </button>
      <small className="cc-help cc-center">
        {searching
          ? jobs?.length
            ? `${jobs.length} found so far · Checking more sites`
            : "Checking federal listings and job sites"
          : jobs?.length
            ? `${jobs.length} jobs found · Best match first`
            : "Entry-level postings with direct links · 1 Coach chat"}
      </small>
      {jobError && (
        <p className="cc-error" role="alert">
          {jobError}
        </p>
      )}
      {jobs && jobs.length === 0 && !searching && <p className="cc-help">No dated postings found in this window. Widen it, try a nearby city or include remote.</p>}
    </>
  );

  const jobList = jobs && jobs.length > 0 && (
    <ul className="cc-jobs">
      {jobs.map((j) => {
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
                  {aimed ? "Aiming at this job" : grade ? "Score for this job" : "Aim my scan here"}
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
      <button type="button" onClick={() => setAim(null)} aria-label="Stop aiming at this job">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );

  // ── Before a grade: one clear thing to do ──
  if (!grade && !reading) {
    return (
      <div className="cc">
        <div className="cc-start">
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
              <span className="cc-hero-drop__icon">{file ? <FileText className="h-7 w-7" aria-hidden /> : <FileUp className="h-7 w-7" aria-hidden />}</span>
              {file ? (
                <>
                  <b>{file.name}</b>
                  <small>{Math.max(1, Math.round(file.size / 1024))} KB · Ready to scan · Click to choose another</small>
                </>
              ) : (
                <>
                  <b>Drop your resume here</b>
                  <small>or click to choose a PDF, under 4 MB</small>
                </>
              )}
              <input type="file" accept="application/pdf" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          ) : (
            <div className="cc-hero-drop is-static">
              <span className="cc-hero-drop__icon">{source === "uploaded" ? <FileText className="h-7 w-7" aria-hidden /> : <Sparkles className="h-7 w-7" aria-hidden />}</span>
              <b>{source === "uploaded" ? "Your saved resume" : "A resume built from your portfolio"}</b>
              <small>{source === "uploaded" ? "The PDF on your portfolio" : "Your verified lab work, skills and certifications"}</small>
            </div>
          )}

          <div className="cc-sources" role="group" aria-labelledby={`${ids}-src`}>
            <span id={`${ids}-src`} className="sr-only">
              Resume to scan
            </span>
            {SOURCES.filter((x) => x.id !== source && (x.id !== "uploaded" || hasResume)).map((x) => (
              <button key={x.id} type="button" onClick={() => setSource(x.id)}>
                {x.label}
              </button>
            ))}
          </div>

          {source === "file" && file && onSaveResume && (
            <label className="cc-check">
              <input type="checkbox" checked={saveToo} onChange={(e) => setSaveToo(e.target.checked)} />
              {hasResume ? "Also replace the resume on my portfolio" : "Also add it to my portfolio, so employers can download it"}
            </label>
          )}

          <div className="cc-target">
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
            {aimCard ?? (
              <button type="button" className="cc-findjobs" aria-expanded={finder} onClick={() => setFinder((f) => !f)}>
                <Briefcase className="h-4 w-4" aria-hidden /> Find a job to aim at
              </button>
            )}
            {finder && !aim && (
              <div className="cc-finder">
                {jobForm}
                {jobList}
                <details className="cc-jd">
                  <summary>Paste a job description instead</summary>
                  <textarea value={jd} onChange={(e) => setJd(e.target.value)} rows={6} maxLength={8000} placeholder="Paste the full job description" aria-label="Job description" />
                </details>
              </div>
            )}
          </div>

          <button type="button" className="cc-go" disabled={!canGrade} onClick={runGrade}>
            <ScanLine className="h-5 w-5" aria-hidden /> Scan my resume
          </button>
          <small className="cc-help cc-center">Score in seconds · Uses 1 Coach chat{left !== undefined ? ` · ${left} left today` : ""}</small>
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
  if (!grade || !live) {
    return (
      <div className="cc">
        <div className="cc-scanning" aria-live="polite">
          <ScanVisual />
          <ol className="cc-steps">
            {STEPS.map((step, i) => (
              <li key={step} className={i === 0 ? "is-active" : undefined}>
                {i === 0 ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <span className="cc-steps__dot" aria-hidden />}
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  const tone = total >= 85 ? "good" : total >= 70 ? "accent" : total >= 50 ? "warn" : "bad";
  const kwHave = live.targets.length - live.keywords.missing.length;
  const kwPct = live.targets.length ? Math.round((kwHave / live.targets.length) * 100) : 0;
  const tabs: [View, string, typeof Wand2, string | number | undefined][] = [
    ["fix", "Fixes", ListChecks, live.fixFirst.length || undefined],
    ["bullets", "Bullets", Wand2, grade.bullets.length || undefined],
    ["keywords", "Keywords", KeyRound, `${kwPct}%`],
    ["resume", "Resume", FileText, changes || undefined],
    ["jobs", "Jobs", Briefcase, jobs?.length || undefined],
  ];

  return (
    <div className="cc">
      <div className="cc-result" aria-live="polite">
        <div className={`cc-hero cc-hero--${tone}`}>
          <Ring value={shown} size={132} />
          <div className="cc-hero__text">
            <span className="cc-kicker">{aim ? "ATS score for this job" : "ATS score"}</span>
            <span className="cc-band">{live.band}</span>
            <p>{live.headline}</p>
            <div className="cc-hero__meta">
              {gain > 0 && (
                <span className="cc-gain">
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden /> +{gain} from your fixes
                </span>
              )}
              {potential !== null && potential > total && (
                <span className="cc-potential">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden /> Can reach {potential}
                </span>
              )}
            </div>
            <div className="cc-hero__actions">
              <button type="button" className="pf-btn pf-btn--primary" onClick={() => setView(grade.bullets.length || stage === "rewriting" || rewriteError ? "bullets" : "keywords")}>
                <Wand2 className="h-4 w-4" aria-hidden /> Optimize it
              </button>
              <button
                type="button"
                className="pf-btn"
                onClick={() => {
                  setGrade(null);
                  setStage("idle");
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> New scan
              </button>
            </div>
          </div>
        </div>

        {aimCard}

        <div className="cc-scorecards" role="list" aria-label="Score by area">
          {live.areas.map((a) => {
            const level = a.score >= 8 ? "good" : a.score >= 5 ? "mid" : "low";
            return (
              <button key={a.id} type="button" role="listitem" className={`cc-scorecard cc-scorecard--${level}`} onClick={() => setView(AREA_VIEW[a.id])} title={CAREER_AREAS.find((x) => x.id === a.id)?.hint}>
                <span className="cc-scorecard__label">{a.label}</span>
                <b>
                  {a.score}
                  <small>/10</small>
                </b>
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
                      <span className="cc-fixplan__pts">up to +{f.points}</span>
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
              <p className="cc-help">Nothing big left to fix. Tailor the keywords to each posting you apply to.</p>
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
                      <span className={`cc-notes__score cc-bar--${a.score >= 8 ? "good" : a.score >= 5 ? "mid" : "low"}`}>{a.score}/10</span>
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
            <p className="cc-formula">
              Every rewrite shows <b>what</b> you did, <b>how</b>, the <b>scale</b> and the <b>impact</b>. Fill the highlighted boxes with your real numbers and apply. Your score climbs as you go.
            </p>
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
              <p className="cc-help">{rewriteReq ? "Your bullets already show what, how, scale and impact. Raise the score from the Keywords tab." : "No bullets found to rewrite. Add 3 to 5 under each job or project."}</p>
            )}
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
                      <BlankLine text={b.rewrite} values={fills[i] ?? []} locked={done} onChange={(v) => setFills((f) => ({ ...f, [i]: v }))} />
                    </div>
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
                          <small className="cc-help">{text ? "Ready to apply" : blanks ? `Fill ${blanks === 1 ? "the blank" : `the ${blanks} blanks`} with your real numbers` : "Ready to apply"}</small>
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
            {grade.bullets.length > 0 && <p className="cc-honest">Rewrites use the words employers search for, only for work you did. A number you never wrote is left blank for you to fill. Keep a line only if you can explain it in an interview.</p>}
            {applyBar}
          </div>
        )}

        {view === "keywords" && (
          <div className="cc-panel cc-kw">
            <div className="cc-kwmeter">
              <div className="cc-kwmeter__head">
                <b>
                  {kwHave} of {live.targets.length} keywords matched
                </b>
                <span className={kwPct >= 75 ? "is-good" : undefined}>{kwPct}%</span>
              </div>
              <div className="cc-kwmeter__bar">
                <span style={{ width: `${kwPct}%` }} />
                <i title="75% target" />
              </div>
              <small className="cc-help">Recruiters filter by these first. Aim for 75% or more on each posting.</small>
            </div>
            {(live.keywords.missing.length > 0 || addSkills.length > 0) && (
              <div>
                <h4>Missing · tap the ones you have really used</h4>
                <div className="cc-chips">
                  {[...live.keywords.missing, ...addSkills.filter((k) => !live.keywords.missing.includes(k))].map((k) => {
                    const on = addSkills.includes(k);
                    return (
                      <button key={k} type="button" className={`cc-chip cc-chip--miss cc-chip--btn${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => setAddSkills((list) => (on ? list.filter((x) => x !== k) : [...list, k]))}>
                        {on ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Plus className="h-3.5 w-3.5" aria-hidden />}
                        {k}
                      </button>
                    );
                  })}
                </div>
                <p className="cc-help">Added ones join your Skills section. Show each one in a bullet too, in the posting&apos;s exact words.</p>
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
                      </span>
                    ))}
                </div>
              </div>
            )}
            {applyBar}
            {updated && (
              <details className="cc-atswrap">
                <summary>
                  <ScanLine className="h-4 w-4" aria-hidden /> See your resume the way an ATS reads it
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
                    {changes ? `${changes} ${changes === 1 ? "change" : "changes"} applied, highlighted below` : "Apply rewrites and skills, and they show up here"}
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
                <p className="cc-help">Download PDF opens your print dialog: choose Save as PDF. One column of real text, which every ATS can read.</p>
              </>
            ) : (
              <p className="cc-help">This resume&apos;s layout could not be read, so changes cannot be applied for you. Copy each rewrite from the Bullets tab.</p>
            )}
          </div>
        )}

        {view === "jobs" && (
          <div className="cc-panel">
            {jobForm}
            {jobList}
          </div>
        )}
      </div>
    </div>
  );
}
