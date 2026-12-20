"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Check, ChevronDown, Flag, Hammer, Lock, MessagesSquare, Sparkles, Swords } from "lucide-react";
import { type PhaseDef } from "@/lib/academy-content";
import { entriesOf } from "@/lib/academy-entries";
import { slugify, useAcademyProgress } from "./academy-progress";
import { isPhaseLocked } from "@/lib/academy-locks";
import { SOC_STAGES, socCaseHash } from "./soc-outline";

// Heads the challenges that come from the Home Lab sittings, in the Challenges
// list. Not "Home Lab", which already names the list of sittings themselves.
const LAB_CHALLENGES_HEADING = "Directory & Help Desk";
const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

export function AcademySidebar({ phases, onNavigate, discord = false }: { phases: PhaseDef[]; onNavigate?: () => void; discord?: boolean }) {
  const pathname = usePathname();
  // The hash picks a case on the SOC Center page, so the rail can light it.
  const [hash, setHash] = useState("");
  useEffect(() => {
    const read = () => setHash(window.location.hash.replace(/^#/, ""));
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener("purvex:locationchange", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("purvex:locationchange", read);
    };
  }, [pathname]);
  const { isComplete, isPhaseComplete, requirements, stepsDone, stepsTotal } = useAcademyProgress();
  // What the reader chose for each group (a phase or a Home Lab list): open
  // or closed. A group with no choice follows the page, open when you are
  // inside it. This used to store "the opposite of the default", so a phase
  // opened by hand from elsewhere flipped shut the moment you went into it.
  // Now a choice is a plain open or closed.
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const openOf = (key: string, inside: boolean) => (key in chosen ? chosen[key] : inside);
  const toggle = (key: string, isOpen: boolean) => setChosen((prev) => ({ ...prev, [key]: !isOpen }));
  // Moving to another page keeps what you opened, and forgets what you closed,
  // so the section you just went into is never left shut.
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setChosen((prev) => Object.fromEntries(Object.entries(prev).filter(([, open]) => open)));
  }

  return (
    <nav className="ax-scroll flex h-full flex-col gap-6 overflow-y-auto px-5 py-6">
      {/* Counted in steps (each quiz and challenge), not whole weeks: a week
          only counted once every part was done, so real work still read 0. */}
      <div className="ax-prog">
        <p className="ax-prog__row">
          <span>Course progress</span>
          <em>
            {stepsDone}
            <i>/{stepsTotal}</i>
          </em>
        </p>
        <span
          className="ax-prog__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={stepsTotal}
          aria-valuenow={stepsDone}
          aria-label={`${stepsDone} of ${stepsTotal} steps complete`}
        >
          <i style={{ width: `${stepsTotal ? (stepsDone / stepsTotal) * 100 : 0}%` }} />
        </span>
      </div>

      {/* The SOC Center's rail heading. Negative margin pulls it to the list. */}
      <p className="ax-railabel">Your training</p>

      {phases.map((phase) => {
        const entries = entriesOf(phase);
        // /academy/${phase.slug} redirects straight into a week, so that
        // exact path is never actually the current pathname -- highlight
        // the phase header instead whenever any of its own weeks is active.
        const phaseActive = entries.some((entry) => pathname === `/range/${phase.slug}/${entry.slug}`);
        // A phase with weeks planned but none published yet (Phase 2) has
        // no real destination -- its route just redirects straight back to
        // wherever you already were. A phase with no week structure at all
        // (Phase 3) still has its own "still being written" page, so that
        // one stays a real link.
        const hasDestination = entries.some((e) => e.sections.length > 0) || phase.weeks.length === 0;
        // The chevron flips whichever default applies, so the phase you are in
        // can be closed and one you are not in can be opened. ORing the two
        // meant the phase you were reading could never be collapsed.
        const phaseOpen = openOf(phase.slug, phaseActive);
        const phaseDone = isPhaseComplete(phase.slug);
        const headerContent = (
          <span className="flex min-w-0 items-center gap-2">
            {phaseDone ? (
              <Check className="ax-phaseic ax-phaseic--done h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-label={`${phase.label} complete`} />
            ) : (
              <ChevronDown className={`ax-phaseic h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${phaseOpen ? "" : "-rotate-90"}`} aria-hidden />
            )}
            <span className="ax-phasename">{phase.label} · {phase.title}</span>
          </span>
        );
        if (phase.slug === "phase-2" && isPhaseLocked(phase.slug)) {
          // Phase 2 in preview: the name opens its list here in the rail, the
          // way Phase 1 lists its weeks. The SOC Center opens inside the
          // portal; Case 1 plays on sample data, the rest say when they open.
          const socHref = `/range/${phase.slug}`;
          const onSoc = pathname === socHref;
          const socOpen = openOf(phase.slug, onSoc);
          const lockedRow = (key: string, label: string) => (
            <li key={key}>
              <span className="ax-week ax-week--soon" title="Opens with Phase 2">
                <span className="ax-week__ic" aria-hidden>
                  <Lock className="h-3 w-3" />
                </span>
                <span className="ax-week__name truncate">{label}</span>
              </span>
            </li>
          );
          return (
            <div key={phase.slug}>
              <span className="ax-phaserow" data-tour="rail-phase-2">
                <button
                  type="button"
                  onClick={() => toggle(phase.slug, socOpen)}
                  aria-expanded={socOpen}
                  className={`flex min-w-0 flex-1 items-center gap-2 text-left text-[14px] font-semibold transition ${
                    onSoc ? "text-[var(--rd-ink)]" : "text-[var(--rd-ink-2)] hover:text-[var(--rd-accent)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <ChevronDown className={`ax-phaseic h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${socOpen ? "" : "-rotate-90"}`} aria-hidden />
                    <span className="ax-phasename">{phase.label} · {phase.title}</span>
                  </span>
                </button>
                <span className="shrink-0 rounded-full border border-[var(--rd-line)] px-1.5 py-px text-[10px] tracking-[0.06em] text-[var(--rd-ink-3)]">Preview</span>
              </span>
              <div
                className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${
                  socOpen ? "mt-2.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="flex min-h-0 flex-col overflow-hidden">
                  <ul className="ax-list flex flex-col">
                    <li>
                      <Link href={socHref} onClick={onNavigate} className={`ax-week${onSoc && hash === "" ? " ax-week--on" : ""}`}>
                        <span className="ax-week__ic" aria-hidden>
                          <Swords className="h-3 w-3" />
                        </span>
                        <span className="ax-week__name truncate">SOC Center</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={`${socHref}#${socCaseHash(1)}`}
                        onClick={onNavigate}
                        className={`ax-week${onSoc && hash === socCaseHash(1) ? " ax-week--on" : ""}`}
                      >
                        <span className="ax-week__ic" aria-hidden>1</span>
                        <span className="ax-week__name truncate">Case 1 · {SOC_STAGES[0]}</span>
                        <em className="ax-week__tag">Try it</em>
                      </Link>
                    </li>
                    {SOC_STAGES.slice(1).map((stage, k) => lockedRow(stage, `Case ${k + 2} · ${stage}`))}
                    {lockedRow("solo-cases", "Solo Cases")}
                  </ul>
                </div>
              </div>
            </div>
          );
        }
        if (isPhaseLocked(phase.slug)) {
          // Coming soon: one link to the phase page, which says what it covers
          // and offers to email the student the day it opens.
          return (
            <Link
              key={phase.slug}
              href={`/range/${phase.slug}`}
              onClick={onNavigate}
              className="ax-phaselock flex items-center justify-between gap-2 text-[14px] font-medium text-[var(--rd-ink-3)] transition hover:text-[var(--rd-ink)]"
              title={phase.slug === "phase-2" ? "Preview · Try the SOC Center on sample data" : "Coming soon · Get an email when it opens"}
            >
              <span className="flex min-w-0 items-center gap-2">
                {phase.slug === "phase-2" ? <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                <span className="ax-phasename">{phase.label} · {phase.title}</span>
              </span>
              {/* Phase 2 opens as a playable preview of the SOC Center (see app/academy/phase-2/page.tsx). */}
              <span className="shrink-0 rounded-full border border-[var(--rd-line)] px-1.5 py-px text-[10px] tracking-[0.06em]">{phase.slug === "phase-2" ? "Preview" : "Soon"}</span>
            </Link>
          );
        }
        // Challenges reads as its own kind of work, not one more sitting in
        // the Home Lab list, so it gets its own section rather than being the
        // last row in this one. Detected by content (every section labeled
        // "Challenge: ...") rather than a fixed slug, so a phase whose
        // homeLabs is entirely a capstone -- Phase 2 has no "home lab"
        // sittings at all, just the one capstone entry -- still gets routed
        // into Challenges instead of showing up under "The Company".
        const allHomeLabs = phase.homeLabs ?? [];
        const isChallengesEntry = (l: PhaseDef["weeks"][number]) => l.sections.length > 0 && l.sections.every((s) => s.label.startsWith("Challenge:"));
        const labs = allHomeLabs.filter((l) => !isChallengesEntry(l));
        const challenges = allHomeLabs.find((l) => isChallengesEntry(l)) ?? null;
        // A grouped Challenges entry reads as sub-sections (a storyline, a
        // review) rather than one long flat list. Grouped by each section's
        // own `group`, not by where it sits in the array, so two items
        // sharing a group still land together even when something else's
        // entries sit between them in the page's own reading order.
        // Ungrouped sections (none of today's Phase 2 entries lack a group,
        // but earlier phases' Challenges entries do) fall into one group
        // with no heading.
        type ChallengeLink = { key: string; label: string; href: string };
        const challengeGroups: { label: string | null; items: ChallengeLink[] }[] = [];
        // Each week's challenges come first, in course order, under the week
        // they belong to. They still live as pills on the week's own page; these
        // are links to them, so a student can see every challenge in one list.
        // "Week 2 -- Encryption & Hashing" is cut at the dash, as the Labs list does.
        for (const week of phase.weeks) {
          const items = week.sections
            .filter((s) => s.label.startsWith("Challenge:"))
            .map((s) => {
              const label = s.label.replace(/^Challenge:\s*/, "");
              return { key: `${week.slug}:${s.label}`, label, href: `/range/${phase.slug}/${week.slug}#${slugify(label)}` };
            });
          if (items.length) challengeGroups.push({ label: week.title.split("—")[0].trim() || week.title, items });
        }
        const weekGroupCount = challengeGroups.length;
        // A Home Lab sitting that ends in a challenge of its own (The Directory,
        // Working the Desk) lists it too, under the Home Lab heading, ahead of
        // the Challenges entry's rows in course order.
        for (const lab of labs) {
          for (const s of lab.sections.filter((x) => x.label.startsWith("Challenge:"))) {
            const short = s.label.replace(/^Challenge:\s*/, "");
            const label = weekGroupCount ? LAB_CHALLENGES_HEADING : null;
            const item = { key: `${lab.slug}:${s.label}`, label: short, href: `/range/${phase.slug}/${lab.slug}#${slugify(short)}` };
            const existing = challengeGroups.slice(weekGroupCount).find((g) => g.label === label);
            if (existing) existing.items.push(item);
            else challengeGroups.push({ label, items: [item] });
          }
        }
        if (challenges) {
          for (const s of challenges.sections) {
            // With the weeks listed above it, an ungrouped Home Lab entry needs
            // its own heading, or its rows read as part of the last week.
            const label = s.group ?? (weekGroupCount ? LAB_CHALLENGES_HEADING : null);
            // phase-entry.tsx strips "Challenge: " before SectionTabs ever sees
            // the label, so the hash is the slug of the stripped form.
            const short = s.label.replace(/^Challenge:\s*/, "");
            const item = { key: s.label, label: short, href: `/range/${phase.slug}/${challenges.slug}#${slugify(short)}` };
            const last = challengeGroups[challengeGroups.length - 1];
            if (challengeGroups.length > weekGroupCount && last && last.label === label) last.items.push(item);
            else {
              const existing = label !== null ? challengeGroups.slice(weekGroupCount).find((g) => g.label === label) : undefined;
              if (existing) existing.items.push(item);
              else challengeGroups.push({ label, items: [item] });
            }
          }
        }
        const labsKey = `${phase.slug}:labs`;
        // Open when you are inside one of them, or when you have opened it by
        // hand. Collapsed otherwise, so four sittings do not crowd the weeks.
        const labsOpen = openOf(labsKey, labs.some((l) => pathname === `/range/${phase.slug}/${l.slug}`));
        const row = (entry: PhaseDef["weeks"][number], n: number) => {
          const href = `/range/${phase.slug}/${entry.slug}`;
          // Each sitting is titled "Home Lab — X". The group heading carries
          // the prefix so the row keeps only the part that differs.
          // The tile carries the number now, so "Week 2 —" goes from the name.
          const label = entry.title.replace(/^Home Lab\s*[—-]\s*/, "").replace(/^Week\s+\d+\s*[—–-]\s*/, "");
          const active = pathname === href;
          const done = isComplete(phase.slug, entry.slug);
          // What the week actually asks of you: its quiz, labs and challenges.
          // A count of reading tabs would say eleven and mean nothing.
          const reqs = requirements(phase.slug, entry.slug);
          const met = reqs.filter((q) => q.done).length;
          const soon = entry.sections.length === 0;
          return (
            <li key={entry.slug}>
              {soon ? (
                <span className="ax-week ax-week--soon">
                  <span className="ax-week__ic" aria-hidden>
                    <Lock className="h-3 w-3" />
                  </span>
                  <span className="ax-week__name truncate">{label}</span>
                  <em className="ax-week__tag">Soon</em>
                </span>
              ) : (
                <Link
                  href={href}
                  onClick={onNavigate}
                  className={`ax-week${active ? " ax-week--on" : ""}${done ? " ax-week--done" : ""}`}
                >
                  {active && <span className="ax-week__bar" aria-hidden />}
                  <span className={`ax-week__ic${done ? " is-done" : ""}`} aria-hidden>
                    {done ? <Check className="h-3 w-3" strokeWidth={3} /> : n + 1}
                  </span>
                  <span className="ax-week__name truncate">{label}</span>
                  {done ? (
                    <span className="sr-only">Complete</span>
                  ) : reqs.length > 0 ? (
                    <em className="ax-week__count">
                      {met}<span>/{reqs.length}</span>
                    </em>
                  ) : null}
                </Link>
              )}
            </li>
          );
        };
        const labSection = labs.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => toggle(labsKey, labsOpen)}
              aria-expanded={labsOpen}
              className={`ax-subhead flex w-full items-center justify-between gap-2 text-[13px] font-semibold transition ${
                labsOpen ? "text-[var(--rd-accent)]" : "text-[var(--rd-ink-3)] hover:text-[var(--rd-accent)]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Hammer className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">The Company</span>
              </span>
              <ChevronDown className={`h-3 w-3 shrink-0 transition-transform duration-300 ${labsOpen ? "" : "-rotate-90"}`} />
            </button>
            <div
              className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${
                labsOpen ? "mt-2.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <ul className="ax-list flex flex-col overflow-hidden">
                {labs.map((l, i) => row(l, i))}
              </ul>
            </div>
          </div>
        );

        const challengesKey = `${phase.slug}:challenges`;
        const challengesOpen = openOf(challengesKey, challenges !== null && pathname === `/range/${phase.slug}/${challenges.slug}`);
        const challengesSection = challengeGroups.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => toggle(challengesKey, challengesOpen)}
              aria-expanded={challengesOpen}
              className={`ax-subhead flex w-full items-center justify-between gap-2 text-[13px] font-semibold transition ${
                challengesOpen ? "text-[var(--rd-accent)]" : "text-[var(--rd-ink-3)] hover:text-[var(--rd-accent)]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Flag className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">Cases</span>
              </span>
              <ChevronDown className={`h-3 w-3 shrink-0 transition-transform duration-300 ${challengesOpen ? "" : "-rotate-90"}`} />
            </button>
            <div
              className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${
                challengesOpen ? "mt-2.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="min-h-0 overflow-hidden">
              {challengeGroups.map((g, i) => (
              <Fragment key={g.label ?? `_${i}`}>
              {g.label && <p className="ax-labweek">{g.label}</p>}
              <ul className="ax-list flex flex-col overflow-hidden">
                {g.items.map((item) => (
                  <li key={item.key}>
                    <Link href={item.href} onClick={onNavigate} className="ax-week">
                      <span className="ax-week__ic" aria-hidden>
                        <Flag className="h-3 w-3" />
                      </span>
                      <span className="ax-week__name truncate">{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              </Fragment>
              ))}
              </div>
            </div>
          </div>
        );

        return (
          <Fragment key={phase.slug}>
          <div>
            <span className="ax-phaserow">
              {/* The name opens and closes the phase, the way a panel is
                  expected to. It used to be a link, so clicking it to expand
                  took the reader to another page. The phase page is still
                  one small arrow away. */}
              <button
                type="button"
                onClick={() => toggle(phase.slug, phaseOpen)}
                aria-expanded={phaseOpen}
                className={`flex min-w-0 flex-1 items-center gap-2 text-left text-[14px] font-semibold transition ${
                  phaseActive ? "text-[var(--rd-ink)]" : "text-[var(--rd-ink-2)] hover:text-[var(--rd-accent)]"
                }`}
              >
                {headerContent}
              </button>
              {hasDestination && (
                <Link
                  href={`/range/${phase.slug}`}
                  onClick={onNavigate}
                  className="ax-phasego"
                  aria-label={`Open the ${phase.label} overview`}
                  title={`${phase.label} overview`}
                >
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              )}
            </span>
            {/* Week lists stay collapsed for every phase you're not
                currently in (or haven't manually opened) -- otherwise the
                sidebar dumps all four phases' weeks on screen at once
                before you've picked one. */}
            <div
              className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${
                phaseOpen ? "mt-2.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              {/* One child, so the row animation has a single thing to
                  measure. The weeks, Company and Challenges all sit in it,
                  spaced by this flex gap rather than each section's own
                  margin, so they read as evenly spaced whichever of them is
                  actually present for a given phase. */}
              <div className="flex min-h-0 flex-col gap-[10px] overflow-hidden">
                <ul className="ax-list flex flex-col">
                  {phase.weeks.map((w, i) => row(w, i))}
                </ul>
                {labSection}
                {challengesSection}
              </div>
            </div>
          </div>
          </Fragment>
        );
      })}

      {DISCORD_URL && discord && (
        <a
          href={DISCORD_URL}
          target="_blank"
          rel="noreferrer"
          onClick={onNavigate}
          className="flex items-center gap-2 text-[14px] font-semibold text-[var(--rd-ink-3)] transition hover:text-[var(--rd-accent)]"
        >
          <MessagesSquare className="h-3 w-3 shrink-0" />
          <span className="truncate">Community — Discord</span>
          <ArrowUpRight className="h-3 w-3 shrink-0" />
        </a>
      )}
    </nav>
  );
}
