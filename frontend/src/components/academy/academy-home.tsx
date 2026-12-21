"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { type PhaseDef } from "@/lib/academy-content";
import { entriesOf } from "@/lib/academy-entries";
import { READINESS_PATH, useResults } from "@/lib/academy-client";
import { LEVELS, summarize } from "@/lib/academy-score";
import { DrillCard } from "./drill-card";
import { MilestoneSeal } from "./milestone-seal";
import { currentRank } from "@/lib/academy-badges";
import { Today, partOfDay } from "./today";
import { preferredFirstName, useAcademyAccount, useAcademyGoals } from "./academy-account";
import { useAcademyProgress } from "./academy-progress";
import { isPhaseLocked } from "@/lib/academy-locks";

const PHASE_COPY: { slug: string; href: string; title: string; body: string }[] = [
  {
    slug: "phase-1",
    href: "/range/phase-1",
    title: "Fundamentals",
    body: "Name what failed then work the directory yourself",
  },
  {
    slug: "phase-2",
    href: "/range/phase-2",
    title: "Threat Detection & Log Analysis",
    body: "Follow one intrusion through the kill chain in your own lab",
  },
  {
    slug: "phase-3",
    href: "/range/phase-3",
    title: "Incident Response",
    body: "Triage and contain then write it up",
  },
];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function AcademyHome({ phases }: { phases: PhaseDef[] }) {
  const { isComplete, isPhaseComplete, completedCount, lastStop, steps } = useAcademyProgress();
  const results = useResults();
  const readiness = summarize(results);
  const firstName = preferredFirstName(useAcademyAccount(), useAcademyGoals().profile);
  const returning = Boolean(lastStop || completedCount > 0 || readiness.finished > 0);
  // A returning student is greeted by the time of day on their own clock,
  // read after the page arrives so the server's clock never shows through.
  const [dayPart, setDayPart] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setDayPart(partOfDay()), []);
  const greeting = returning ? (dayPart ? `Good ${dayPart}` : "Welcome back") : "Welcome";

  // How far Readiness climbed since this browser last saw it. The score only
  // ever gains, so a positive number is real progress -- the momentum cue that
  // makes a return visit feel like it moved, not like starting over.
  const [gain, setGain] = useState(0);
  useEffect(() => {
    if (readiness.finished === 0) return;
    try {
      // Only a real prior visit counts: a missing value is a first look, not a
      // jump from zero, so the badge stays hidden until the score actually moves.
      const raw = localStorage.getItem("pvx-readiness-seen");
      const prev = raw === null ? null : Number(raw);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (prev !== null && Number.isFinite(prev) && readiness.overall > prev) setGain(readiness.overall - prev);
      localStorage.setItem("pvx-readiness-seen", String(readiness.overall));
    } catch {}
  }, [readiness.overall, readiness.finished]);

  let firstOpen: { href: string; title: string; phaseSlug: string; entrySlug: string } | null = null;
  for (const copy of PHASE_COPY) {
    const phase = phases.find((p) => p.slug === copy.slug);
    if (isPhaseLocked(copy.slug)) continue;
    for (const entry of entriesOf(phase)) {
      if (entry.sections.length > 0 && phase && !isComplete(phase.slug, entry.slug)) {
        firstOpen = { href: `/range/${phase.slug}/${entry.slug}`, title: entry.title, phaseSlug: phase.slug, entrySlug: entry.slug };
        break;
      }
    }
    if (firstOpen) break;
  }

  const lastPhase = lastStop && !isPhaseLocked(lastStop.phaseSlug) ? phases.find((p) => p.slug === lastStop.phaseSlug) : undefined;
  const lastEntry = lastPhase ? entriesOf(lastPhase).find((e) => e.slug === lastStop?.entrySlug && e.sections.length > 0) : undefined;
  // The last stop is where they stopped, and it wins.
  //
  // It used to be ignored until a student had finished something, because
  // the stop was a localStorage note of the last link clicked in this
  // browser -- a drive-by click counted, and someone who glanced at the
  // home lab once was sent back to it forever with week 1 never offered.
  // It now comes from the account, written after a tab has been open a
  // second and a half, so it is somewhere they actually were. Sending them
  // back to it is the point.
  const resumeEntry = lastEntry;
  // The tab too, so they land on what they were reading rather than the top
  // of the page it was on.
  const lastHash = lastStop?.tabSlug ? `#${lastStop.tabSlug}` : "";
  // Name the place, not the kind of thing it is. The tab on its own said
  // "Ticket Queue", which is a category and could be any of fifteen tickets
  // in any of three lessons; the lesson on its own does not say which tab
  // they had open. Both, when they differ.
  const lastTab = lastStop?.tabLabel;
  const pinTitle = resumeEntry ? (lastTab && lastTab !== resumeEntry.title ? `${resumeEntry.title} · ${lastTab}` : resumeEntry.title) : "";
  const pin = resumeEntry && lastPhase
    ? { href: `/range/${lastPhase.slug}/${resumeEntry.slug}${lastHash}`, title: pinTitle, phaseSlug: lastPhase.slug, entrySlug: resumeEntry.slug, kind: "last" as const }
    : firstOpen
      ? { ...firstOpen, kind: "start" as const }
      : lastEntry && lastPhase
        ? { href: `/range/${lastPhase.slug}/${lastEntry.slug}`, title: lastEntry.title, phaseSlug: lastPhase.slug, entrySlug: lastEntry.slug, kind: "last" as const }
        : null;

  return (
    <div className="rd ax-home">
      <MilestoneSeal rank={currentRank(results)} />
      <header className="rd-mast">
        <div className="ax-welcome">
          <div className="ax-titleblock">
            <h1>{firstName ? `${greeting} ${firstName}` : greeting}</h1>
            <p>Work the same problems a new hire sees</p>
          </div>
          <Link href={READINESS_PATH} className="ax-status__score" data-tour="readiness">
            <span className="rd-kicker">Readiness</span>
            <strong>
              {readiness.finished === 0 ? "––" : readiness.overall}
              <small>/100</small>
              {gain > 0 && <span className="ax-status__gain" title="Since your last visit">↑{gain}</span>}
            </strong>
            <em>{LEVELS[readiness.level].label}</em>
          </Link>
        </div>
      </header>

      {!returning && firstOpen && (
        <Link href={firstOpen.href} className="ax-first-step" data-tour="start">
          <span className="ax-continue__ic" aria-hidden>
            <Play className="h-5 w-5" />
          </span>
          <span className="ax-first-step__copy">
            <span className="rd-kicker">Start here · Your first week</span>
            <strong>{firstOpen.title}</strong>
            <span>Start with this week, then work through the course in order. Desk tickets are extra practice.</span>
          </span>
          <span className="ax-first-step__go">Start the week <ArrowRight className="h-4 w-4" /></span>
        </Link>
      )}

      {pin?.kind === "last" && (
        <Link href={pin.href} className="ax-continue ax-rise" style={{ ["--ax-i" as string]: 0 }}>
          <span className="ax-continue__ic" aria-hidden>
            <Play className="h-5 w-5" />
          </span>
          <span className="ax-continue__text">
            <span className="rd-kicker">Pick up where you left off</span>
            <strong>{pin.title}</strong>
          </span>
          <span className="ax-continue__go">
            Continue <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      )}

      <div className="ax-rise" style={{ ["--ax-i" as string]: 1 }} data-tour="drills">
        <DrillCard />
      </div>

      <div className="ax-rise" style={{ ["--ax-i" as string]: 2 }}>
        <Today />
      </div>

      <ol className="ax-path" data-tour="path">
        {PHASE_COPY.map((copy, i) => {
          const phase = phases.find((p) => p.slug === copy.slug);
          const entries = entriesOf(phase);
          const live = entries.filter((e) => e.sections.length > 0);
          const tally = phase
            ? live.reduce((t, e) => { const s = steps(phase.slug, e.slug); return { done: t.done + s.done, total: t.total + s.total }; }, { done: 0, total: 0 })
            : { done: 0, total: 0 };
          const locked = isPhaseLocked(copy.slug);
          const soon = live.length === 0 || locked;
          const here = Boolean(pin && phase && pin.phaseSlug === phase.slug);
          const href = here ? pin!.href : copy.href;
          const row = (
            <>
              <span className="ax-path__n">{pad(i + 1)}</span>
              <span className="ax-path__main">
                <span className="ax-path__title">
                  {copy.title}
                  {locked ? (
                    <em className="ax-tag">{copy.slug === "phase-2" ? "Preview" : "Coming soon"}</em>
                  ) : soon ? (
                    <em className="ax-tag">In preparation</em>
                  ) : phase && isPhaseComplete(phase.slug) ? (
                    <em className="ax-tag ax-tag--good">Complete</em>
                  ) : here ? (
                    <em className="ax-tag ax-tag--here">Here</em>
                  ) : null}
                </span>
                {/* The Continue card above already names the exact stop, so the
                    "Here" row shows the phase's own description instead of
                    repeating it; it still names the stop when there is no card. */}
                <span className="ax-path__body">{here && pin && pin.kind !== "last" ? pin.title : copy.body}</span>
                {!soon && phase && (
                  <span className="ax-segs" aria-label={`${tally.done} of ${tally.total} steps complete`}>
                    {live.map((e) => (
                      <i
                        key={e.slug}
                        className={
                          isComplete(phase.slug, e.slug)
                            ? "rd-tone-good"
                            : steps(phase.slug, e.slug).done > 0
                              ? "rd-tone-part"
                              : here && pin?.entrySlug === e.slug
                                ? "rd-tone-live"
                                : "rd-tone-none"
                        }
                        title={e.title}
                      />
                    ))}
                  </span>
                )}
              </span>
              <span className="ax-path__count">
                {soon ? "—" : `${tally.done}/${tally.total}`}
                {!soon && <ArrowRight className="h-4 w-4" />}
              </span>
            </>
          );
          return (
            <li key={copy.slug} className="ax-rise" style={{ ["--ax-i" as string]: i + 1 }}>
              {locked ? (
                // A coming-soon phase still opens its page, which offers the email.
                <Link href={copy.href} className={`ax-path__row ax-path__row--soon${copy.slug === "phase-2" ? " ax-path__row--preview" : ""}`}>
                  {row}
                </Link>
              ) : soon ? (
                <div className="ax-path__row ax-path__row--soon">{row}</div>
              ) : (
                <Link href={href} className={`ax-path__row${here ? " ax-path__row--here" : ""}`}>
                  {row}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
