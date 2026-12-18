"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Loader2, Target, X } from "lucide-react";
import { PanelHero } from "@/components/academy/side-panel";
import {
  CERT_IDS,
  CERT_STATUSES,
  CERTS,
  DONE,
  HELP_STYLES,
  HOURS,
  TIMELINES,
  type Hours,
  type HelpStyle,
  type Timeline,
  MAX_ROLES,
  ROLES,
  START_LEVELS,
  type CertGoal,
  type CertId,
  type RoleId,
  type StartLevel,
  type StudentProfile,
} from "@/lib/academy-certs";
import { academyFetch } from "@/lib/academy-client";
import { DiscordConnect } from "@/components/academy/discord-connect";
import { daysUntil, passedExamDates, todayLocal } from "@/lib/academy-goals";

const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;


// Every intake answer on one screen, so changing an exam date is one edit,
// not a walk through all four intake questions. The first-time intake stays
// a step-by-step flow.
export function GoalsPanel({
  profile,
  accountName,
  discord = false,
  onClose,
  onSaved,
}: {
  profile: StudentProfile;
  /** What the greeting says today, so the field can offer it rather than sit empty. */
  accountName?: string | null;
  /** Class students have no Discord. */
  discord?: boolean;
  onClose: () => void;
  onSaved: (profile: StudentProfile) => void;
}) {
  const [certs, setCerts] = useState<Record<CertId, CertGoal>>(profile.certs);
  const [roles, setRoles] = useState<RoleId[]>(profile.roles);
  const [start, setStart] = useState<StartLevel>(profile.start);
  const [background, setBackground] = useState(profile.background);
  const [callMe, setCallMe] = useState(profile.callMe ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chrome] = useState(() => {
    const root = document.querySelector(".academy-bg");
    const header = root?.querySelector("header");
    return {
      theme: root?.getAttribute("data-academy-theme") === "dark" ? "dark" : "light",
      top: header ? Math.round(header.getBoundingClientRect().bottom) : 0,
    };
  });
  const closeRef = useRef<HTMLButtonElement>(null);
  const ex = profile.extras ?? {};
  const [timeline, setTimeline] = useState<Timeline | undefined>(ex.timeline);
  const [hours, setHours] = useState<Hours | undefined>(ex.hours);
  const [done, setDone] = useState<string[]>(ex.done ?? []);
  const [help, setHelp] = useState<HelpStyle | undefined>(ex.help);
  const [notes, setNotes] = useState(ex.notes ?? "");
  const [shareWins, setShareWins] = useState(ex.shareWins === true);
  const today = todayLocal();
  const overdue = passedExamDates({ ...profile, certs }, today);

  useEffect(() => {
    // Lock <html> only, as the Coach does, so the sticky header stays put.
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const changed =
    JSON.stringify(certs) !== JSON.stringify(profile.certs) ||
    roles.join() !== profile.roles.join() ||
    start !== profile.start ||
    background.trim() !== profile.background ||
    callMe.trim() !== (profile.callMe ?? "") ||
    timeline !== ex.timeline ||
    hours !== ex.hours ||
    [...done].sort().join() !== [...(ex.done ?? [])].sort().join() ||
    help !== ex.help ||
    notes.trim() !== (ex.notes ?? "") ||
    shareWins !== (ex.shareWins === true);

  function toggleRole(id: RoleId) {
    setRoles((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : prev.length >= MAX_ROLES ? [prev[1], id] : [...prev, id]));
  }

  function toggleDone(id: string) {
    setDone((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]));
  }

  function setCert(id: CertId, next: CertGoal) {
    setCerts((prev) => ({ ...prev, [id]: next.status === "studying" || next.status === "earned" ? next : { status: next.status } }));
  }

  async function save() {
    if (busy || !roles.length || !changed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await academyFetch("/academy/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        // The screening answers ride along, keeping the quick check, which is
        // a first-day read and not something to edit.
        body: JSON.stringify({
          profile: {
            certs,
            otherCerts: profile.otherCerts,
            roles,
            start,
            background,
            callMe,
            extras: { ...ex, timeline, hours, done: ex.done || done.length ? done : undefined, help, notes: notes.trim() || undefined, shareWins: shareWins || undefined },
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { profile?: StudentProfile; error?: string };
      if (!res.ok || !data.profile) throw new Error(data.error || "Could not save your goals · Try again");
      onSaved(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your goals · Try again");
      setBusy(false);
    }
  }

  return createPortal(
    <div className="ad-drawer-root" data-academy-theme={chrome.theme} style={{ ["--dr-top"]: `${chrome.top}px` } as CSSProperties}>
      <div className="ad-drawer__backdrop" onClick={onClose} />
      <aside className="ad-drawer" role="dialog" aria-modal="true" aria-label="Goals">
        <div className="ad-drawer__head">
          <span className="ad-drawer__title">Goals</span>
          <button ref={closeRef} type="button" className="ad-drawer__close" aria-label="Close" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="ad-drawer__body gp">
          <PanelHero
            icon={Target}
            kicker="Your plan"
            title="Goals"
            sub="Coach, lessons and your weekly plan follow these"
            stats={[
              { label: "Target roles", value: roles.length || "None" },
              { label: "Certified", value: CERT_IDS.filter((id) => certs[id].status === "earned").length, tone: "good" },
              {
                label: "Next exam",
                value: (() => {
                  const next = CERT_IDS.map((id) => certs[id])
                    .filter((g) => g.status === "studying" && g.examDate && g.examDate >= today)
                    .map((g) => daysUntil(g.examDate as string, today))
                    .sort((a, b) => a - b)[0];
                  return next === undefined ? "Not set" : `${next}d`;
                })(),
              },
            ]}
          />

          <section className="gp-sec">
            <h3>Target role</h3>
            <p className="gp-hint">Choose up to two</p>
            <div className="gp-chips">
              {ROLES.map((r) => (
                <button key={r.id} type="button" role="checkbox" aria-checked={roles.includes(r.id)} className="gp-chip" onClick={() => toggleRole(r.id)}>
                  {r.label}
                </button>
              ))}
            </div>
          </section>

          {CERT_IDS.map((id) => {
            const goal = certs[id];
            const late = overdue.includes(id);
            return (
              <section key={id} className="gp-sec">
                <div className="gp-sec__head">
                  <h3>{CERTS[id].full}</h3>
                  {goal.status === "studying" && goal.examDate && goal.examDate >= today && (
                    <span className="gp-count">
                      <b>{daysUntil(goal.examDate, today)}</b> {daysUntil(goal.examDate, today) === 1 ? "day left" : "days left"}
                    </span>
                  )}
                  {goal.status === "earned" && (
                    <span className="gp-count gp-count--done">
                      {goal.earnedDate ? `Certified · ${new Date(`${goal.earnedDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : "Certified"}
                    </span>
                  )}
                </div>
                {late && (
                  <div className="gp-late" role="status">
                    <p>
                      Your exam date, {new Date(`${goal.examDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}, has passed. How did it go?
                    </p>
                    <div className="gp-late__actions">
                      <button type="button" onClick={() => setCert(id, { status: "earned" })}>
                        I passed
                      </button>
                      <button type="button" onClick={() => setCert(id, { status: "studying" })}>
                        Set a new date
                      </button>
                      <button type="button" onClick={() => setCert(id, { status: "planning" })}>
                        Not taken yet
                      </button>
                    </div>
                  </div>
                )}
                <div className="gp-chips" role="radiogroup" aria-label={CERTS[id].full}>
                  {CERT_STATUSES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={goal.status === s.id}
                      className="gp-chip"
                      onClick={() => setCert(id, { status: s.id, examDate: s.id === "studying" ? goal.examDate : undefined, earnedDate: s.id === "earned" ? goal.earnedDate : undefined })}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                {goal.status === "studying" && (
                  <label className="gp-field">
                    <span>Exam date · Optional</span>
                    <input
                      type="date"
                      min={today}
                      value={goal.examDate && goal.examDate >= today ? goal.examDate : ""}
                      onChange={(e) => setCert(id, { status: "studying", examDate: e.target.value || undefined })}
                    />
                  </label>
                )}
                {goal.status === "earned" && (
                  <label className="gp-field">
                    <span>Date earned · Optional</span>
                    <input
                      type="date"
                      max={today}
                      value={goal.earnedDate ?? ""}
                      onChange={(e) => setCert(id, { status: "earned", earnedDate: e.target.value || undefined })}
                    />
                  </label>
                )}
              </section>
            );
          })}

          <section className="gp-sec">
            <h3>Starting point</h3>
            <div className="gp-chips" role="radiogroup" aria-label="Starting point">
              {START_LEVELS.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={start === s.id} className="gp-chip" onClick={() => setStart(s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
            <label className="gp-field">
              <span>Current role · Optional</span>
              <input type="text" maxLength={280} placeholder="e.g. Retail manager, student, veteran" value={background} onChange={(e) => setBackground(e.target.value)} />
            </label>
            {/* The one thing on this page that is not about the job they
                want. It is here because this is the page that asks about
                them, and because the name Range greets people with came
                from whatever the sign-up form said and could not be
                changed anywhere. */}
            <label className="gp-field">
              <span>What should we call you? · Optional</span>
              <input
                type="text"
                maxLength={40}
                placeholder={accountName ? `We use ${accountName} today` : "e.g. Justin"}
                value={callMe}
                onChange={(e) => setCallMe(e.target.value)}
              />
            </label>
          </section>

          <section className="gp-sec">
            <h3>Timeline</h3>
            <div className="gp-chips" role="radiogroup" aria-label="Timeline">
              {TIMELINES.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={timeline === o.id} className="gp-chip" onClick={() => setTimeline(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          </section>
          <section className="gp-sec">
            <h3>Hours per week</h3>
            <div className="gp-chips" role="radiogroup" aria-label="Hours per week">
              {HOURS.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={hours === o.id} className="gp-chip" onClick={() => setHours(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          </section>
          <section className="gp-sec">
            <h3>Experience</h3>
            <p className="gp-hint">Select all that apply</p>
            <div className="gp-chips">
              {DONE.map((o) => (
                <button key={o.id} type="button" role="checkbox" aria-checked={done.includes(o.id)} className="gp-chip" onClick={() => toggleDone(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          </section>
          <section className="gp-sec">
            <h3>Preferred help</h3>
            <div className="gp-chips" role="radiogroup" aria-label="Preferred help">
              {HELP_STYLES.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={help === o.id} className="gp-chip" onClick={() => setHelp(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          </section>
          <section className="gp-sec">
            <label className="gp-field">
              <span>Anything else we should know? · Optional</span>
              <input type="text" maxLength={200} placeholder="e.g. English is my second language, keep answers short" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
          </section>
          {DISCORD_URL && discord && (
            <section className="gp-sec">
              <h3>Community</h3>
              <ul className="gp-points">
                <li>
                  <div>
                    <strong>Join the PurveX Discord</strong>
                    <span>Ask questions and meet other students</span>
                  </div>
                  <a className="gp-mini" href={DISCORD_URL} target="_blank" rel="noreferrer">
                    Join
                  </a>
                </li>
                <DiscordConnect />
                <li>
                  <label className="gp-check">
                    <input type="checkbox" checked={shareWins} onChange={(e) => setShareWins(e.target.checked)} />
                    <span>
                      <strong>Post my finished challenges</strong>
                      <span>First name and challenge only</span>
                    </span>
                  </label>
                </li>
              </ul>
            </section>
          )}
        </div>

        <div className="gp-foot">
          {error && (
            <p className="gp-error" role="alert">
              {error}
            </p>
          )}
          {!roles.length && <p className="gp-error">Choose at least one target role</p>}
          <div className="gp-foot__row">
            <button type="button" className="gp-btn" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="gp-btn gp-btn--primary" onClick={() => void save()} disabled={busy || !changed || !roles.length}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save goals"}
            </button>
          </div>
        </div>
      </aside>
    </div>,
    document.body
  );
}
