"use client";

import type { CompetencyBadge } from "@/lib/academy-competencies";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck, Camera, Check, Copy, FileText, Inbox, ListTodo, Loader2, Lock, Share2, Sparkles, Star, UserRound, Video, X, type LucideIcon } from "lucide-react";
import { academyFetch } from "@/lib/academy-client";
import { AVAILABILITY, CERT_STATUS_LABEL, CLEARANCE, WORK_AUTH, CERT_SUGGESTIONS, certStatusText, openTasks, PROOF_GROUP_ORDER, SHOTS_FEATURED_MAX, SHOTS_PER_ITEM, TRACK_LABEL, type ExtraCert, type StarPart, type Track, type WorkItem } from "@/lib/academy-proof";
import { groupIcon } from "@/lib/academy-proof-icons";
import { trackChoicesForItems } from "@/lib/academy-track";
import { CHALLENGE_LABELS, MISSION_CATALOG, missionHref } from "@/lib/academy-missions";
import { isLockedHref } from "@/lib/academy-locks";
import { useAcademyGoals } from "@/components/academy/academy-account";
import { ProofPublicView } from "@/components/proof/proof-public-view";
import { CareerPanel } from "@/components/academy/career-panel";
import { PanelCard, PanelHero, SidePanel } from "@/components/academy/side-panel";
import type { RoleId } from "@/lib/academy-certs";
// Imported here, not in globals.css, so the styles always arrive with the component.
import "./proof-editor.css";

const CONTACT_KEYS = ["contactEmail", "linkedinUrl", "githubUrl", "websiteUrl", "headline", "location", "availability", "workAuth", "clearance"] as const;
type Form = { name: string; slug: string } & Record<(typeof CONTACT_KEYS)[number], string>;
function formOf(s: { displayName: string; slug: string } & Partial<Record<(typeof CONTACT_KEYS)[number], string | null>>): Form {
  const f = { name: s.displayName, slug: s.slug } as Form;
  for (const k of CONTACT_KEYS) f[k] = s[k] ?? "";
  return f;
}
const withScheme = (url: string) => (url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : null);

type Settings = {
  slug: string;
  displayName: string;
  published: boolean;
  showSkills: boolean;
  shotsOn: string[];
  shotsFeatured: string[];
  avatarPath?: string | null;
  resumePath?: string | null;
  contactEmail?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
  headline?: string | null;
  location?: string | null;
  availability?: string | null;
  workAuth?: string | null;
  clearance?: string | null;
  extraCerts?: ExtraCert[];
  portfolioTrack?: Track | null;
  credentialId: string;
};
type Shot = { id: string; job: string; caption: string };
type Data = {
  items: WorkItem[];
  skills: { group: string; items: string[] }[];
  role?: RoleId | null;
  roleName: string | null;
  /** Goal roles, first one first: what the resume grade measures against. */
  roles?: RoleId[];
  roleNames: string[];
  certs: { name: string; status: string }[];
  lastLabCheck: string | null;
  track: Track;
  settings: Settings;
  saved: boolean;
  shots: Shot[];
  /** Verified challenge clips already on the profile. */
  clips?: { id: string; title: string; skill: string | null; task: string | null; durationSec: number; solvedAt: string | null; recordedAt: string | null; hasPoster: boolean }[];
  /** The core job skills, rated on the server from the same task status. */
  competencies?: CompetencyBadge[];
  rank?: { id: string; title: string } | null;
  ready?: boolean;
  blockers: string[];
  /** On Explore: the portfolio is part of Range Pro, so the editor is not shown. */
  locked?: boolean;
};

const plain = (parts: StarPart[]) => parts.map((p) => p[1]).join(" ");
// Items keep their newest-first order inside each group; groups the student
// has no work in yet are left out, the same way the Skills section already drops them.
function byGroup(items: WorkItem[]): { group: string; items: WorkItem[] }[] {
  return PROOF_GROUP_ORDER.map((group) => ({ group, items: items.filter((it) => it.group === group) })).filter((g) => g.items.length);
}
// The todo prompt for a job not done yet: the action taken, not the result of
// having done it, since "verified by an automated lab check" reads oddly for
// something the student has not done.
const taskLabel = (parts: StarPart[]) => {
  const kept = parts.filter((p) => p[0] !== "r");
  const text = plain(kept.length ? kept : parts).trim().replace(/[.,]+$/, "");
  return `${text}.`;
};

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// A small tinted mark beside a section heading, the same square-with-hairline
// pattern the rest of the portal uses for a tag or an icon.
function SecHead({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <h2 className="pf-sec__h">
      <span className="pf-sec__mark" aria-hidden="true">
        <Icon className="h-4 w-4" />
      </span>
      {children}
    </h2>
  );
}

// A Copy button that shows its own result for a moment, instead of relying on
// the toast alone -- the same Copy-to-Check swap the Coach's code blocks use.
function CopyBtn({ text, className = "pf-btn", onDone }: { text: string; className?: string; onDone?: (ok: boolean) => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const ok = await copyText(text);
        onDone?.(ok);
        if (ok) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// The student's side of their portfolio: sharing, resume bullets, skills and
// screenshots, plus a preview of the page employers see at /p/<slug>.
export function ProofEditor() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  // A deep link such as /range/portfolio?view=employer#recorded-challenges
  // (used by "View portfolio" after a recording) opens the employer view and
  // scrolls to the named section once it has rendered. Read once at mount; the
  // page shows a loading state until data arrives, so view has no SSR output.
  const [view, setView] = useState<"edit" | "employer">(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("view") === "employer" ? "employer" : "edit"
  );
  const [pendingScroll, setPendingScroll] = useState<string | null>(() =>
    typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") || null : null
  );
  useEffect(() => {
    if (!pendingScroll || view !== "employer" || !data) return;
    const t = window.setTimeout(() => {
      document.getElementById(pendingScroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingScroll(null);
    }, 300);
    return () => window.clearTimeout(t);
  }, [pendingScroll, view, data]);
  const say = (text: string, bad = false) => setNote({ text, bad });
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), note.bad ? 7000 : 3500);
    return () => window.clearTimeout(t);
  }, [note]);
  // The one track everything renders as (portfolio, resume bullets, task preview),
  // saved to the profile. Seeded from the saved choice or the student's goal.
  const [portfolioTrack, setPortfolioTrack] = useState<Track>("soc");
  // Tasks and resume bullets open in the side panel, so the page stays a short list.
  const [panel, setPanel] = useState<"tasks" | "bullets" | "skills" | "clips" | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [avatar, setAvatar] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [contact, setContact] = useState({ contactEmail: "", linkedinUrl: "", githubUrl: "", websiteUrl: "", headline: "", location: "", availability: "", workAuth: "", clearance: "" });
  const { editGoals } = useAcademyGoals();
  const [certDraft, setCertDraft] = useState<ExtraCert>({ name: "", status: "earned", date: "" });
  const urlsRef = useRef(urls);
  useEffect(() => {
    urlsRef.current = urls;
  }, [urls]);

  const fetchData = useCallback(async (): Promise<Data | string> => {
    const res = await academyFetch("/academy/api/proof");
    const body = (await res.json().catch(() => null)) as Data | { error?: string } | null;
    if (!res.ok || !body || !("items" in body)) return (body && "error" in body && body.error) || "Could not load your portfolio · Try again later";
    return body;
  }, []);

  // The details form as last loaded from the server. A reload after an upload
  // or a screenshot change must not wipe what the student typed but has not
  // saved yet, so a field only takes the server value when it was untouched.
  const savedForm = useRef<Form | null>(null);
  const apply = useCallback((body: Data | string, mode: "first" | "reset" | "keep" = "keep") => {
    if (typeof body === "string") {
      setError(body);
      return;
    }
    setData(body);
    const fresh = formOf(body.settings);
    const before = mode === "keep" ? savedForm.current : null;
    savedForm.current = fresh;
    const pick = <K extends keyof Form>(k: K, cur: Form[K]) => (before && cur !== before[k] ? cur : fresh[k]);
    setName((cur) => pick("name", cur));
    setSlug((cur) => pick("slug", cur));
    setContact((cur) => {
      const next = { ...cur };
      for (const k of CONTACT_KEYS) next[k] = pick(k, cur[k]);
      return next;
    });
    if (mode === "first") {
      const saved = body.settings.portfolioTrack;
      setPortfolioTrack(saved ?? (body.track === "sys" ? "help" : body.track));
    }
  }, []);

  const load = useCallback(async (mode: "reset" | "keep" = "keep") => apply(await fetchData(), mode), [apply, fetchData]);

  useEffect(() => {
    fetchData().then((b) => apply(b, "first"));
  }, [apply, fetchData]);

  // Typed but not saved: say so by the Save button, and ask before leaving.
  const shown = data ? formOf(data.settings) : null;
  const unsaved = Boolean(shown) && (name !== shown!.name || slug !== shown!.slug || CONTACT_KEYS.some((k) => contact[k] !== shown![k]));
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  // Clips stream from a short-lived link the server signs for the owner.
  const [clipUrls, setClipUrls] = useState<Record<string, string>>({});
  const clipUrlsRef = useRef(clipUrls);
  useEffect(() => {
    clipUrlsRef.current = clipUrls;
  }, [clipUrls]);
  useEffect(() => {
    if (!data?.clips?.length) return;
    let stop = false;
    for (const c of data.clips) {
      if (clipUrlsRef.current[c.id]) continue;
      // The video, and its still frame under "<id>:poster" when it has one.
      const wants: [string, string][] = [[c.id, ""], ...(c.hasPoster ? ([[`${c.id}:poster`, "&poster=1"]] as [string, string][]) : [])];
      for (const [key, extra] of wants) {
        academyFetch(`/academy/api/proof/clip?id=${encodeURIComponent(c.id)}${extra}`)
          .then((r) => (r.ok ? (r.json() as Promise<{ url?: string }>) : null))
          .then((b) => {
            if (b?.url && !stop) setClipUrls((u) => ({ ...u, [key]: b.url! }));
          })
          .catch(() => {});
      }
    }
    return () => {
      stop = true;
    };
  }, [data]);

  // Screenshots need the Bearer token, so each one is fetched into a blob URL.
  useEffect(() => {
    if (!data) return;
    let stop = false;
    for (const s of data.shots) {
      if (urlsRef.current[s.id]) continue;
      academyFetch(`/academy/api/proof/shot?id=${encodeURIComponent(s.id)}`)
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => {
          if (b && !stop) setUrls((u) => ({ ...u, [s.id]: URL.createObjectURL(b) }));
        })
        .catch(() => {});
    }
    return () => {
      stop = true;
    };
  }, [data]);

  useEffect(() => () => Object.values(urlsRef.current).forEach((u) => URL.revokeObjectURL(u)), []);

  const avatarPath = data?.settings.avatarPath ?? null;
  useEffect(() => {
    let url: string | null = null;
    let stop = false;
    if (avatarPath) {
      academyFetch("/academy/api/proof/shot?avatar=1")
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => {
          if (!b || stop) return;
          url = URL.createObjectURL(b);
          setAvatar(url);
        })
        .catch(() => {});
    }
    return () => {
      stop = true;
      if (url) URL.revokeObjectURL(url);
      setAvatar(null);
    };
  }, [avatarPath]);

  const resumePath = data?.settings.resumePath ?? null;
  useEffect(() => {
    let url: string | null = null;
    let stop = false;
    if (resumePath) {
      academyFetch("/academy/api/proof/shot?resume=1")
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => {
          if (!b || stop) return;
          url = URL.createObjectURL(b);
          setResumeUrl(url);
        })
        .catch(() => {});
    }
    return () => {
      stop = true;
      if (url) URL.revokeObjectURL(url);
      setResumeUrl(null);
    };
  }, [resumePath]);

  async function save(patch: Partial<Settings>, done?: string) {
    if (!data) return;
    setBusy(true);
    setNote(null);
    const res = await academyFetch("/academy/api/proof", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data.settings, displayName: name, slug, ...contact, ...patch }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      say(body.error || "Could not save · Try again", true);
      return;
    }
    await load("reset");
    if (done) say(done);
  }

  async function upload(job: string, files: FileList | null) {
    if (!data || !files?.length) return;
    const room = SHOTS_PER_ITEM - data.shots.filter((s) => s.job === job).length;
    setBusy(true);
    setNote(null);
    for (const file of Array.from(files).slice(0, Math.max(0, room))) {
      const form = new FormData();
      form.append("job", job);
      form.append("file", file);
      const res = await academyFetch("/academy/api/proof", { method: "POST", body: form });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        say(body.error || "Could not upload that screenshot", true);
        break;
      }
    }
    setBusy(false);
    await load();
  }

  async function uploadFile(kind: "avatar" | "resume", file: File | null | undefined): Promise<boolean> {
    if (!file) return false;
    const what = kind === "avatar" ? "photo" : "resume";
    setBusy(true);
    const form = new FormData();
    form.append("kind", kind);
    form.append("file", file);
    const res = await academyFetch("/academy/api/proof", { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      say(body.error || `Could not save your ${what}`, true);
      return false;
    }
    await load();
    say(kind === "avatar" ? "Photo saved" : "Resume saved");
    return true;
  }

  async function removeFile(kind: "avatar" | "resume") {
    setBusy(true);
    const res = await academyFetch(`/academy/api/proof?${kind}=1`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) say(`Could not remove your ${kind === "avatar" ? "photo" : "resume"} · Try again`, true);
    await load();
  }

  async function removeClip(id: string) {
    setBusy(true);
    const res = await academyFetch(`/academy/api/proof/clip?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) say("Could not remove that clip · Try again", true);
    await load();
  }

  async function remove(id: string) {
    setBusy(true);
    const res = await academyFetch(`/academy/api/proof?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) say("Could not remove that screenshot · Try again", true);
    await load();
  }

  function toggleFeatured(job: string) {
    if (!data) return;
    const { shotsFeatured } = data.settings;
    if (shotsFeatured.includes(job)) {
      save({ shotsFeatured: shotsFeatured.filter((j) => j !== job) });
      return;
    }
    if (shotsFeatured.length >= SHOTS_FEATURED_MAX) {
      say(`Pick up to ${SHOTS_FEATURED_MAX} top picks · Unstar one first`, true);
      return;
    }
    save({ shotsFeatured: [...shotsFeatured, job] });
  }

  if (error) return <p className="pf-error">{error}</p>;
  if (!data) {
    return (
      <div className="pf-loading">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  // The portfolio is part of Range Pro. A free student sees what it is and how
  // much verified work is already waiting for it, since everything the lab
  // confirms is kept either way, but not the editor itself.
  if (data.locked) return <PortfolioLocked items={data.items} />;

  const { settings, items } = data;
  // The track the student presents as, with a toggle wherever they'd expect one
  // (Portfolio role, resume bullets, task preview). All of them save this one choice.
  const portfolioChoices = trackChoicesForItems(items);
  const pickTrack = (t: Track) => {
    setPortfolioTrack(t);
    save({ portfolioTrack: t }, "Portfolio role saved");
  };
  const clips = data.clips ?? [];
  // The portfolio has something to show employers once there is either a
  // verified fix or a recorded challenge -- clips alone are enough to open the
  // employer view, so "View portfolio" after a recording lands somewhere.
  const showcase = items.length > 0 || clips.length > 0;
  const link = `purvex.io/p/${settings.slug}`;
  const skillsText = data.skills.map((g) => `${g.group}: ${g.items.join(", ")}`).join("\n");
  const todo = openTasks(items.map((i) => i.job), (id, label) => {
    const mission = MISSION_CATALOG[id];
    const href = missionHref(id);
    if (!mission || isLockedHref(href)) return null;
    return { href, where: [CHALLENGE_LABELS[mission.challenge], label.match(/INC-\d+/)?.[0]].filter(Boolean).join(" · ") };
  });
  const todoSection = todo.length > 0 && (
    <section className="pf-sec">
      <PanelCard icon={ListTodo} title="Tasks you can still add" count={todo.length} sub="Lab fixes that join your portfolio once your lab confirms them" onOpen={() => setPanel("tasks")} />
      <SidePanel open={panel === "tasks"} title="Tasks you can still add" onClose={closePanel}>
        <PanelHero
          icon={ListTodo}
          kicker="Portfolio"
          title={`${todo.length} ${todo.length === 1 ? "task" : "tasks"} to add`}
          sub="Each one joins your portfolio once your lab confirms it"
          stats={[
            { label: "Ready now", value: todo.filter((t) => !t.locked).length, tone: "good" },
            { label: "Need a live shift", value: todo.filter((t) => t.locked).length },
            { label: "In portfolio", value: items.length },
          ]}
        />
        {portfolioChoices.length > 1 && (
          <div className="pf-seg" role="group" aria-label="Role">
            {portfolioChoices.map((c) => (
              <button key={c.track} type="button" aria-pressed={portfolioTrack === c.track} disabled={busy} onClick={() => pickTrack(c.track)}>
                {c.label}
              </button>
            ))}
          </div>
        )}
        <ul className="pf-todo">
          {todo.map((t) => (
            <li key={t.job} className={t.locked ? "pf-todo--locked" : ""}>
              <span>
                {t.locked && (
                  <svg className="pf-todo-lock" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                )}
                {taskLabel(t.bullets[portfolioTrack])}
                <small>{t.locked ? "Locked · resolve it in a live shift" : t.where}</small>
              </span>
              <Link href={t.href} className="pf-btn">
                {t.locked ? "Do it in a shift" : "Do it"}
              </Link>
            </li>
          ))}
        </ul>
      </SidePanel>
    </section>
  );

  return (
    <div className="pf rd">
      <header className="pf-head">
        <p className="rd-kicker">Portfolio</p>
        <h1>Show employers your lab work</h1>
        <p className="pf-lede">Every item is a fix your lab confirmed · Share the link when you apply</p>
      </header>

      {showcase && (
        <div className="pf-views" data-tour="pf-views" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={view === "edit"} onClick={() => setView("edit")}>
            Portfolio
          </button>
          <button type="button" role="tab" aria-selected={view === "employer"} onClick={() => setView("employer")}>
            Employer
          </button>
        </div>
      )}

      {showcase && view === "employer" ? (
        <section className="pf-preview">
          {settings.published && (
            <div className="pf-preview__bar">
              <a className="pf-btn" href={`/p/${settings.slug}`} target="_blank" rel="noreferrer">
                View as an employer
              </a>
            </div>
          )}
          <ProofPublicView
            settings={{
              ...settings,
              displayName: name || settings.displayName,
              slug: slug || settings.slug,
              contactEmail: contact.contactEmail || null,
              linkedinUrl: withScheme(contact.linkedinUrl),
              githubUrl: withScheme(contact.githubUrl),
              websiteUrl: withScheme(contact.websiteUrl),
              headline: contact.headline || null,
              location: contact.location || null,
              availability: contact.availability || null,
              workAuth: contact.workAuth || null,
              clearance: contact.clearance || null,
              updatedAt: "",
            }}
            data={{ items, skills: data.skills, roleName: data.roleName, roleNames: data.roleNames, roles: data.roles, track: data.track, certs: data.certs, lastLabCheck: data.lastLabCheck, shots: data.shots, clips: data.clips ?? [], competencies: data.competencies ?? [], rank: data.rank ?? null, ready: data.ready ?? false }}
            shotSrc={(id) => urls[id] ?? ""}
            clipSrc={(id) => clipUrls[id] ?? null}
            posterSrc={(id) => clipUrls[`${id}:poster`] ?? null}
            printable={false}
            avatarSrc={avatar}
            resumeHref={resumeUrl}
          />
        </section>
      ) : !showcase ? (
        <>
          <section className="pf-sec">
            <SecHead icon={Inbox}>Nothing to show yet</SecHead>
            <p>Your portfolio fills in as the lab confirms your work · Pick a task below</p>
          </section>
          {todoSection}
        </>
      ) : (
        <>
          <section className="pf-sec">
            <SecHead icon={Share2}>Share your portfolio</SecHead>
            <div data-tour="pf-share" className="pf-share">
              <div className="pf-vis">
                <div>
                  <b>{settings.published ? "Public" : "Private"}</b>
                  <small>
                    {settings.published
                      ? "Anyone with your link can see your portfolio"
                      : "Only you can see your portfolio"}
                  </small>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.published}
                  aria-label="Make my portfolio public"
                  className="pf-switch"
                  disabled={busy || data.locked || (!settings.published && data.blockers.length > 0)}
                  onClick={() => save({ published: !settings.published }, settings.published ? "Your portfolio is private" : "Your portfolio is public")}
                />
              </div>
              {/* Shown instead of the blockers list, not alongside it: on
                  Explore the only thing standing between them and a public
                  profile is the subscription, so listing the other work
                  first would be misleading. */}
              {data.locked && (
                <div className="pf-blockers">
                  <b>Publishing your portfolio is part of Range Pro</b>
                  <p className="pf-blockers__p">
                    Keep building it here for free · Pro adds the public link and a credential employers can check{" "}
                    <a href="/range/upgrade">Get Pro for $79 a month</a>
                  </p>
                </div>
              )}
              {!data.locked && !settings.published && data.blockers.length > 0 && (
                <div className="pf-blockers">
                  <b>Before you can make it public:</b>
                  <ul>
                    {data.blockers.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="pf-share__link">
                <div className="pf-slug">
                  <em>purvex.io/p/</em>
                  <input value={slug} maxLength={40} aria-label="Your link" onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
                  {slug !== settings.slug ? (
                    <button type="button" className="pf-slug__copy" disabled={busy || !slug} onClick={() => save({}, "Link saved")}>
                      Save
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="pf-slug__copy"
                      onClick={async () => say((await copyText(`https://${link}`)) ? (settings.published ? "Link copied" : "Link copied · It works once your portfolio is public") : "Select the link and copy it")}
                    >
                      Copy
                    </button>
                  )}
                </div>
                <a
                  className="pf-btn"
                  href={`/p/${settings.slug}/qr`}
                  download={`purvex-portfolio-${settings.slug}.png`}
                  title="A QR code that opens your portfolio from a phone camera"
                  onClick={() => say(settings.published ? "QR code downloaded" : "QR code downloaded · It works once your portfolio is public")}
                >
                  Download QR code
                </a>
              </div>
            </div>
          </section>

          <section className="pf-sec">
            <SecHead icon={UserRound}>Your details</SecHead>
            <p>Shown so an employer can reach you · Leave anything blank to hide it</p>
            <div className="pf-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {avatar ? <img src={avatar} alt="Your profile photo" /> : <span aria-hidden="true">{(name || "?").trim().charAt(0).toUpperCase()}</span>}
              <div>
                <b>Profile photo</b>
                <small>Optional · A PNG or JPEG headshot under 4 MB</small>
                <div className="pf-photo__actions">
                  <label className="pf-btn" htmlFor="pf-photo-file">
                    {settings.avatarPath ? "Change photo" : "Upload photo"}
                  </label>
                  <input id="pf-photo-file" type="file" accept="image/png,image/jpeg" hidden disabled={busy} onChange={(e) => uploadFile("avatar", e.target.files?.[0]).then(() => (e.target.value = ""))} />
                  {settings.avatarPath && (
                    <button type="button" className="pf-btn" disabled={busy} onClick={() => removeFile("avatar")}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="pf-fields">
              <label>
                <span>Name employers see</span>
                <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
              </label>
              <label>
                <span>Headline (one line, optional)</span>
                <input value={contact.headline} maxLength={120} placeholder="e.g. SOC analyst focused on Active Directory security" onChange={(e) => setContact({ ...contact, headline: e.target.value })} />
              </label>
              <label>
                <span>Email for employers</span>
                <input type="email" value={contact.contactEmail} maxLength={120} placeholder="name@example.com" onChange={(e) => setContact({ ...contact, contactEmail: e.target.value })} />
              </label>
              <label>
                <span>LinkedIn profile</span>
                <input value={contact.linkedinUrl} maxLength={200} placeholder="linkedin.com/in/your-name" onChange={(e) => setContact({ ...contact, linkedinUrl: e.target.value })} />
              </label>
              <label>
                <span>GitHub profile</span>
                <input value={contact.githubUrl} maxLength={200} placeholder="github.com/your-name" onChange={(e) => setContact({ ...contact, githubUrl: e.target.value })} />
              </label>
              <label>
                <span>Website or blog</span>
                <input value={contact.websiteUrl} maxLength={200} placeholder="yourname.com" onChange={(e) => setContact({ ...contact, websiteUrl: e.target.value })} />
              </label>
              <label>
                <span>Where you can work</span>
                <input value={contact.location} maxLength={60} placeholder="Remote or Dallas, TX" onChange={(e) => setContact({ ...contact, location: e.target.value })} />
              </label>
              <label>
                <span>When you can start</span>
                <select value={contact.availability} onChange={(e) => setContact({ ...contact, availability: e.target.value })}>
                  <option value="">Do not show</option>
                  {AVAILABILITY.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Work authorization</span>
                <select value={contact.workAuth} onChange={(e) => setContact({ ...contact, workAuth: e.target.value })}>
                  <option value="">Do not show</option>
                  {WORK_AUTH.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Security clearance</span>
                <select value={contact.clearance} onChange={(e) => setContact({ ...contact, clearance: e.target.value })}>
                  <option value="">Do not show</option>
                  {CLEARANCE.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {portfolioChoices.length > 1 && (
              <div className="pf-file">
                <div>
                  <b>Portfolio role</b>
                  <small>You have SOC Center and Help Desk work · Your portfolio, resume and bullets all render as the version you pick here</small>
                </div>
                <div className="pf-seg" role="group" aria-label="Portfolio role">
                  {portfolioChoices.map((c) => (
                    <button key={c.track} type="button" aria-pressed={portfolioTrack === c.track} disabled={busy} onClick={() => pickTrack(c.track)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="pf-file">
              <div>
                <b>Resume</b>
                <small>{settings.resumePath ? "Employers can download it from your portfolio" : "Optional · A PDF under 4 MB"}</small>
              </div>
              <div className="pf-row">
                {resumeUrl && (
                  <a className="pf-btn" href={resumeUrl} target="_blank" rel="noreferrer">
                    View
                  </a>
                )}
                <label className="pf-btn" htmlFor="pf-resume-file">
                  {settings.resumePath ? "Replace PDF" : "Upload PDF"}
                </label>
                <input id="pf-resume-file" type="file" accept="application/pdf" hidden disabled={busy} onChange={(e) => uploadFile("resume", e.target.files?.[0]).then(() => (e.target.value = ""))} />
                {settings.resumePath && (
                  <button type="button" className="pf-btn" disabled={busy} onClick={() => removeFile("resume")}>
                    Remove
                  </button>
                )}
              </div>
            </div>
            <div className="pf-certs">
              <div className="pf-certs__head">
                <div>
                  <b>Certifications</b>
                  <small>Security+ and CySA+ come from your Goals · Add others here</small>
                </div>
                <button type="button" className="pf-btn" onClick={editGoals}>
                  Update in Goals
                </button>
              </div>
              {(data.certs.length > 0 || (settings.extraCerts ?? []).length > 0) && (
                <ul>
                  {data.certs.map((c) => (
                    <li key={c.name}>
                      <span>{c.name}</span>
                      <em>{c.status}</em>
                      <small>From Goals</small>
                    </li>
                  ))}
                  {(settings.extraCerts ?? []).map((c, i) => (
                    <li key={`${c.name}-${i}`}>
                      <span>{c.name}</span>
                      <em>{certStatusText(c)}</em>
                      <button
                        type="button"
                        className="pf-link"
                        disabled={busy}
                        onClick={() => save({ extraCerts: (settings.extraCerts ?? []).filter((_, j) => j !== i) }, "Certification removed")}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="pf-certs__add">
                <input
                  list="pf-cert-suggestions"
                  value={certDraft.name}
                  maxLength={80}
                  placeholder="Add a certification like CompTIA A+"
                  aria-label="Certification name"
                  onChange={(e) => setCertDraft({ ...certDraft, name: e.target.value })}
                />
                <datalist id="pf-cert-suggestions">
                  {CERT_SUGGESTIONS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                <select aria-label="Status" value={certDraft.status} onChange={(e) => setCertDraft({ ...certDraft, status: e.target.value as ExtraCert["status"] })}>
                  {(Object.keys(CERT_STATUS_LABEL) as ExtraCert["status"][]).map((k) => (
                    <option key={k} value={k}>
                      {CERT_STATUS_LABEL[k]}
                    </option>
                  ))}
                </select>
                {certDraft.status !== "studying" && (
                  <input
                    type="date"
                    aria-label={certDraft.status === "earned" ? "Date earned" : "Exam date"}
                    value={certDraft.date ?? ""}
                    onChange={(e) => setCertDraft({ ...certDraft, date: e.target.value })}
                  />
                )}
                <button
                  type="button"
                  className="pf-btn"
                  disabled={busy || !certDraft.name.trim() || (settings.extraCerts ?? []).length >= 12}
                  onClick={async () => {
                    const next: ExtraCert = { name: certDraft.name.trim(), status: certDraft.status, ...(certDraft.date && certDraft.status !== "studying" ? { date: certDraft.date } : {}) };
                    await save({ extraCerts: [...(settings.extraCerts ?? []), next] }, "Certification added");
                    setCertDraft({ name: "", status: "earned", date: "" });
                  }}
                >
                  Add
                </button>
              </div>
            </div>
            <div className="pf-row">
              <button type="button" className="pf-btn pf-btn--primary" disabled={busy} onClick={() => save({}, "Saved")}>
                Save details
              </button>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : unsaved && <small className="pf-unsaved">Not saved yet</small>}
            </div>
          </section>

          {/* Only a floating button on the page; the tool opens in the side panel. */}
          <CareerPanel role={data.role ?? null} goalRoles={data.roles ?? []} portfolioTrack={portfolioTrack} hasResume={Boolean(settings.resumePath)} onSaveResume={(file) => uploadFile("resume", file)} />

          <section className="pf-sec">
            <PanelCard icon={FileText} title="Resume bullets" count={items.length} sub="Ready-to-copy bullets from your verified lab work, with the change and its impact" onOpen={() => setPanel("bullets")} />
            <SidePanel open={panel === "bullets"} title="Resume bullets" onClose={closePanel}>
              <PanelHero
                icon={FileText}
                kicker="Lab verified"
                title={`${items.length} ready-to-copy ${items.length === 1 ? "bullet" : "bullets"}`}
                sub="Every bullet comes from a fix your lab confirmed · Copy any into your resume"
                stats={[
                  { label: "Bullets", value: items.length, tone: "good" },
                  { label: "Skill groups", value: byGroup(items).length },
                  { label: "Written for", value: TRACK_LABEL[portfolioTrack] },
                ]}
              />
              {portfolioChoices.length > 1 && (
                <div className="pf-seg" role="group" aria-label="Role">
                  {portfolioChoices.map((c) => (
                    <button key={c.track} type="button" aria-pressed={portfolioTrack === c.track} disabled={busy} onClick={() => pickTrack(c.track)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="sp-legend" aria-label="Bullet parts">
                <span className="pf-s--s"><i /> Situation</span>
                <span className="pf-s--t"><i /> Task</span>
                <span className="pf-s--a"><i /> Action</span>
                <span className="pf-s--r"><i /> Result</span>
              </div>
              <div key={portfolioTrack} className="pf-bgroups">
                {byGroup(items).map((g) => {
                  const GroupIcon = groupIcon(g.group);
                  return (
                    <div key={g.group} className="pf-bgroup">
                      <h3 className="pf-bgroup__head">
                        <GroupIcon className="h-3.5 w-3.5" aria-hidden />
                        {g.group}
                      </h3>
                      <ul className="pf-bullets">
                        {g.items.map((it) => (
                          <li key={it.job}>
                            <p>
                              {it.bullets[portfolioTrack].map(([k, text], i) => (
                                <span key={i} className={`pf-s pf-s--${k}`}>
                                  {text}
                                  {i < it.bullets[portfolioTrack].length - 1 ? " " : ""}
                                </span>
                              ))}
                            </p>
                            <CopyBtn text={plain(it.bullets[portfolioTrack])} onDone={(ok) => say(ok ? "Bullet copied" : "Select the text and copy it")} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </SidePanel>
          </section>

          {data.skills.length > 0 && (
            <section className="pf-sec">
              <PanelCard
                icon={Sparkles}
                title="Skills section"
                count={data.skills.reduce((n, g) => n + g.items.length, 0)}
                sub={`Keywords hiring systems scan for from your Range work · ${settings.showSkills ? "Shown on your profile" : "Hidden from your profile"}`}
                onOpen={() => setPanel("skills")}
              />
              <SidePanel open={panel === "skills"} title="Skills section" onClose={closePanel}>
              <PanelHero icon={Sparkles} kicker="From your Range work" title={`${data.skills.reduce((n, g) => n + g.items.length, 0)} skills in ${data.skills.length} groups`} sub="Keywords hiring systems scan for · Copy them into your resume" />
              <label className="pf-toggle">
                <input type="checkbox" checked={settings.showSkills} disabled={busy} onChange={(e) => save({ showSkills: e.target.checked })} />
                Show on my profile
              </label>
              <div className="pf-ats">
                <dl className="pf-ats__list">
                  {data.skills.map((g) => {
                    const GroupIcon = groupIcon(g.group);
                    return (
                      <div key={g.group} className="pf-ats__row">
                        <dt><GroupIcon className="h-3.5 w-3.5 pf-ats__icon" aria-hidden />{g.group}</dt>
                        <dd>{g.items.join(", ")}</dd>
                      </div>
                    );
                  })}
                </dl>
                <div className="pf-ats__foot">
                  <CopyBtn text={skillsText} onDone={(ok) => say(ok ? "Skills copied" : "Select the text and copy it")} />
                </div>
              </div>
              </SidePanel>
            </section>
          )}

          <section className="pf-sec">
            <SecHead icon={Camera}>Screenshots</SecHead>
            <p>
              Optional. Turn them on for any lab task and add up to {SHOTS_PER_ITEM}. Star up to {SHOTS_FEATURED_MAX} as your
              top picks &mdash; those show first on your public page. Employers click through them on that task.
            </p>
            <ul className="pf-shots">
              {items.map((it) => {
                const on = settings.shotsOn.includes(it.job);
                const featured = settings.shotsFeatured.includes(it.job);
                const mine = data.shots.filter((s) => s.job === it.job);
                const inputId = `pf-shot-${it.job}`;
                return (
                  <li key={it.job} className={on ? "is-on" : ""}>
                    <div className="pf-shots__head">
                      <span>
                        {it.title}
                        <small className={on && mine.length ? "is-done" : ""}>
                          {on ? (mine.length ? `${mine.length} of ${SHOTS_PER_ITEM} screenshot${mine.length === 1 ? "" : "s"}` : "On · add a screenshot") : "Off"}
                        </small>
                      </span>
                      {on && (
                        <button
                          type="button"
                          aria-pressed={featured}
                          aria-label={featured ? `Unstar ${it.title} as a top pick` : `Star ${it.title} as a top pick`}
                          className={`pf-star${featured ? " is-on" : ""}`}
                          disabled={busy}
                          onClick={() => toggleFeatured(it.job)}
                        >
                          <Star className="h-4 w-4" fill={featured ? "currentColor" : "none"} />
                        </button>
                      )}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-label={`Screenshots for ${it.title}`}
                        className="pf-switch"
                        disabled={busy}
                        onClick={() => save({ shotsOn: on ? settings.shotsOn.filter((j) => j !== it.job) : [...settings.shotsOn, it.job] })}
                      />
                    </div>
                    {on && (
                      <div className="pf-thumbs">
                        {mine.map((s, j) => (
                          <div key={s.id} className="pf-thumb">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {urls[s.id] ? <img src={urls[s.id]} alt="" /> : <span />}
                            <button type="button" aria-label={`Remove screenshot ${j + 1}`} disabled={busy} onClick={() => remove(s.id)}>
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                        {mine.length < SHOTS_PER_ITEM && (
                          <>
                            <label className="pf-add" htmlFor={inputId}>
                              + Add
                            </label>
                            <input id={inputId} type="file" accept="image/png,image/jpeg" multiple hidden onChange={(e) => upload(it.job, e.target.files).then(() => (e.target.value = ""))} />
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="pf-sec">
            <PanelCard icon={Video} title="Case clips" count={(data.clips ?? []).length} sub="Recorded solves on your profile, each with a Verified solve stamp" onOpen={() => setPanel("clips")} />
            <SidePanel open={panel === "clips"} title="Case clips" onClose={closePanel}>
            <PanelHero icon={Video} kicker="Verified solves" title={`${(data.clips ?? []).length} ${(data.clips ?? []).length === 1 ? "clip" : "clips"} on your profile`} sub="Record a case, get a question right while recording, then choose Add to my profile when you stop" />
            {(data.clips ?? []).length > 0 && (
              <ul className="pf-shots">
                {(data.clips ?? []).map((c) => (
                  <li key={c.id}>
                    <div className="pf-shots__head">
                      <span>
                        {c.title}
                        <small className="is-done">Verified solve{c.solvedAt ? ` · ${new Date(c.solvedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</small>
                      </span>
                      <button type="button" className="pf-btn" disabled={busy} onClick={() => removeClip(c.id)}>
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            </SidePanel>
          </section>
          {todoSection}
        </>
      )}
      {note && (
        <p className={`pf-toast${note.bad ? " is-bad" : ""}`} role={note.bad ? "alert" : "status"}>
          {note.text}
        </p>
      )}
    </div>
  );
}

/** What a free student sees on Portfolio: the offer, with their own work as the reason. */
function PortfolioLocked({ items }: { items: WorkItem[] }) {
  const n = items.length;
  return (
    <div className="pf rd">
      <header className="pf-head">
        <p className="rd-kicker">Portfolio</p>
        <h1>Your portfolio is part of Range Pro</h1>
        <p className="pf-lede">
          Pro turns the work your lab confirms into one page employers can check
        </p>
      </header>
      <section className="pf-sec pf-locked">
        {n > 0 ? (
          <>
            <p className="pf-locked__count">
              <BadgeCheck className="h-5 w-5" aria-hidden />
              <span>
                <b>{n}</b> verified {n === 1 ? "fix is" : "fixes are"} already waiting for your portfolio.
              </span>
            </p>
            <ul className="pf-locked__list">
              {items.slice(0, 3).map((i) => (
                <li key={i.job}>
                  <Lock className="h-3.5 w-3.5" aria-hidden />
                  {i.title}
                </li>
              ))}
              {n > 3 && <li className="pf-locked__more">and {n - 3} more</li>}
            </ul>
          </>
        ) : (
          <p className="pf-locked__count">
            <BadgeCheck className="h-5 w-5" aria-hidden />
            <span>Every confirmed fix is kept for the day you go Pro</span>
          </p>
        )}
        <div className="pf-locked__cta">
          <a className="pf-btn pf-btn--primary" href="/range/upgrade">
            Get Pro free for 3 days
          </a>
          <span>$79 a month after the trial · Cancel in one click</span>
        </div>
      </section>
    </div>
  );
}
