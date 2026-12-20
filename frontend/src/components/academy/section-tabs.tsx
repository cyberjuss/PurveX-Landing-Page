"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import "./lesson-console.css";
import { WeekBar, WeekMap, type WeekStep } from "./week-nav";
import { Markdown } from "@/lib/markdown";
import { CHALLENGE_PATHS, HANDS_ON_CHALLENGES, MISSION_CATALOG, challengeAt } from "@/lib/academy-missions";
import { QuizBlock } from "./quiz";
import { MissionPager } from "./mission-pager";
import { ResourcesView } from "./resources-view";
import { DECK_PROGRESS_EVENT, LessonDeck } from "./lesson-deck";
import { isDeckable } from "@/lib/lesson-deck";
import { LessonBanner } from "./lesson-banner";
import { weekScenes } from "./slide-art";
import { TrailDock, type TrailLink } from "./trail-dock";
import { useCoach } from "./coach-context";
import { HostedLabSetupNote } from "./hosted-lab-button";
import { lessonMeta, bannerForTab } from "@/lib/academy-lesson-meta";
import { bannerIdentity } from "./banner-glyphs";

// Clicking a sidebar link to a different tab on this same page (the
// Challenges rail, "Continue" on the readiness page) only ever changes the
// URL's hash, so Next's <Link> routes it through history.pushState instead
// of a real navigation. pushState never fires the browser's own hashchange
// event, which is the only thing the tab-sync effect below listens for, so
// the tab silently never switched even though the address bar did. Patched
// once, module-level, so every same-page hash jump fires a real signal.
if (typeof window !== "undefined") {
  const w = window as typeof window & { __purvexHistoryPatched?: boolean };
  if (!w.__purvexHistoryPatched) {
    w.__purvexHistoryPatched = true;
    const announce = () => window.dispatchEvent(new Event("purvex:locationchange"));
    const originalPush = history.pushState.bind(history);
    const originalReplace = history.replaceState.bind(history);
    history.pushState = (...args: Parameters<typeof originalPush>) => {
      originalPush(...args);
      announce();
    };
    history.replaceState = (...args: Parameters<typeof originalReplace>) => {
      originalReplace(...args);
      announce();
    };
    window.addEventListener("popstate", announce);
  }
}

// Home Lab tabs about building your own server. A hosted student skips them.
const HOSTED_SETUP_TABS = new Set(["Set Up the Lab", "Install the Domain", "Build the Environment", "Check the Build"]);
import { academyFetch } from "@/lib/academy-client";
import { slugify, useAcademyProgress } from "./academy-progress";
import type { Quiz } from "@/content/academy/quizzes";

type WeekLink = { label: string; href: string };

interface TabSection {
  label: string;
  markdown: string;
}

type Item =
  | { kind: "section"; label: string; markdown: string }
  | { kind: "quiz"; label: string }
  | { kind: "challenge"; label: string; markdown: string }
  | { kind: "troubleshooting"; label: string; markdown: string };

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** The ids a section's ## and ### headings get when rendered, as the markdown renderer spells them. */
function headingIds(markdown: string): string[] {
  return [...markdown.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => slugify(m[1].replace(/\*\*/g, "")));
}

function indexForHash(hash: string, items: Item[]): number {
  const raw = decodeURIComponent(hash.replace(/^#/, "")).toLowerCase();
  if (!raw) return 0;
  const mission = MISSION_CATALOG[raw];
  const want = mission ? CHALLENGE_PATHS[mission.challenge].tab : raw;
  const i = items.findIndex((it) => slugify(it.label) === want);
  if (i >= 0) return i;
  // A link to a heading inside a tab: open the tab that holds it.
  const h = items.findIndex((it) => "markdown" in it && headingIds(it.markdown).includes(raw));
  return h >= 0 ? h : 0;
}

// A lab used to render as its own always-visible card below this panel --
// present on the page no matter which section you were actually reading.
// Folding it into the same switcher means it only takes up room once you
// pick it, same as every other section. Numbered items (sections + the
// quiz) count toward the "05/08" progress line; labs sit below a divider,
// icon-marked instead of numbered, since picking up a lab isn't the same
// kind of step as reading the next section.
export function SectionTabs({
  phaseSlug,
  entrySlug,
  sections,
  quiz,
  challenges,
  troubleshooting,
  prevWeek,
  nextWeek,
  essentialQuestion,
}: {
  phaseSlug: string;
  entrySlug: string;
  sections: TabSection[];
  quiz?: Quiz;
  challenges?: TabSection[];
  troubleshooting?: TabSection[];
  prevWeek?: WeekLink | null;
  nextWeek?: WeekLink | null;
  /** The week's essential question. It opens the first section's slides. */
  essentialQuestion?: string | null;
}) {
  const numberedItems: Item[] = [
    ...sections.map((s): Item => ({ kind: "section", label: s.label, markdown: s.markdown })),
    ...(quiz ? [{ kind: "quiz", label: "Quiz" } as Item] : []),
  ];
  const challengeItems: Item[] = (challenges ?? []).map((c) => ({ kind: "challenge", label: c.label, markdown: c.markdown }));
  const troubleshootingItems: Item[] = (troubleshooting ?? []).map((t) => ({ kind: "troubleshooting", label: t.label, markdown: t.markdown }));
  const items = [...numberedItems, ...challengeItems, ...troubleshootingItems];

  const router = useRouter();
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [quizFoot, setQuizFoot] = useState<HTMLElement | null>(null);
  const [challengeFoot, setChallengeFoot] = useState<HTMLElement | null>(null);
  const current = items[active];
  const currentChallenge =
    current.kind === "challenge" ? challengeAt(`/range/${phaseSlug}/${entrySlug}`, slugify(current.label.replace(/^Challenge:\s*/, ""))) : null;
  // The week's reading sections run as one long page; the quiz, challenges and
  // troubleshooting still open on their own. The view only changes between
  // those, never while the reader scrolls from one section to the next.
  const reading = current.kind === "section";
  const viewKey = reading ? "read" : `item:${active}`;
  const pendingScroll = useRef<number | null>(null);
  // Which sections they have read to the end, for the ticks. Finished sections are remembered per week in this browser.
  const doneKey = `academy-tabs-done:${phaseSlug}/${entrySlug}`;
  const [done, setDone] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    try {
      setDone(new Set(JSON.parse(window.localStorage.getItem(doneKey) || "[]") as string[]));
    } catch {}
  }, [doneKey]);
  useEffect(() => {
    const onProgress = (e: Event) => {
      const { label, index, total } = (e as CustomEvent<{ label: string; index: number; total: number }>).detail;
      if (index < total - 1) return;
      setDone((prev) => {
        if (prev.has(label)) return prev;
        const next = new Set(prev).add(label);
        try {
          window.localStorage.setItem(doneKey, JSON.stringify([...next]));
        } catch {}
        return next;
      });
    };
    window.addEventListener(DECK_PROGRESS_EVENT, onProgress);
    return () => window.removeEventListener(DECK_PROGRESS_EVENT, onProgress);
  }, [doneKey]);

  // Drawings for every slide tab in the week, chosen in tab order with one
  // memory, so a picture shown in one tab does not come back in the next.
  const deckTabs = useMemo(() => sections.filter((s) => s.label !== "Resources" && isDeckable(s.markdown)), [sections]);
  const scenesByTab = useMemo(() => weekScenes(deckTabs), [deckTabs]);
  const { setPlace } = useCoach();
  const { setLastStop } = useAcademyProgress();
  useEffect(() => {
    setPlace(current.kind === "challenge" ? { kind: current.kind, title: current.label } : null);
    return () => setPlace(null);
  }, [current.kind, current.label, setPlace]);
  // The same tab, told to the progress store, so the home page's last stop
  // is the tab and not just the page it was on. The account hears about it
  // below; this is so it is right before the next reload too.
  useEffect(() => {
    setLastStop(phaseSlug, entrySlug, current.label);
  }, [phaseSlug, entrySlug, current.label, setLastStop]);

  // Report the open tab, and the lab step when they switch away (often to
  // their own AI assistant), so Coach and MCP clients know where they are.
  useEffect(() => {
    const report = (keepalive: boolean) => {
      const place = { phase: phaseSlug, entry: entrySlug, tab: current.label, kind: current.kind };
      academyFetch("/academy/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place }),
        keepalive,
      }).catch(() => {});
    };
    const settle = window.setTimeout(() => report(false), 1500);
    // Blur and hide often fire together. One report is enough.
    let last = 0;
    const leave = () => {
      if (Date.now() - last < 1000) return;
      last = Date.now();
      report(true);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") leave();
    };
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [phaseSlug, entrySlug, current.kind, current.label]);
  // The week's chapters, for the pinned bar and the map: reading time for a
  // section, the question count for the quiz.
  const steps: WeekStep[] = items.map((it) => ({
    label: it.label,
    kind: it.kind,
    done: done.has(it.label),
    meta:
      it.kind === "quiz"
        ? `${quiz?.questions.length ?? 0} questions`
        : it.kind === "challenge"
          ? "Hands-on"
          : it.kind === "troubleshooting"
            ? "Fixes"
            : `${Math.max(1, Math.round(it.markdown.split(/\s+/).length / 200))} min`,
  }));

  const prevItem = active > 0 ? items[active - 1] : null;
  const nextItem = active < items.length - 1 ? items[active + 1] : null;

  function goTo(i: number) {
    if (items[i]?.kind === "section") {
      // A reading section: scroll to it on the long page, opening the page first
      // when the quiz or a challenge was showing.
      setActive(i);
      const { pathname, search } = window.location;
      window.history.replaceState(window.history.state, "", i === 0 ? pathname + search : `${pathname}${search}#${slugify(items[i].label)}`);
      if (reading) scrollToPart(i);
      else pendingScroll.current = i;
      return;
    }
    setDir(i >= active ? 1 : -1);
    setActive(i);
    // Keep the tab in the URL so a refresh or shared link reopens it.
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", i === 0 ? pathname + search : `${pathname}${search}#${slugify(items[i].label)}`);
  }

  const prevTrail: TrailLink | null = prevItem
    ? { label: prevItem.label, go: () => goTo(active - 1) }
    : prevWeek
      ? { label: prevWeek.label, go: () => router.push(prevWeek.href) }
      : null;
  const nextTrail: TrailLink | null = nextItem
    ? { label: nextItem.label, go: () => goTo(active + 1) }
    : nextWeek
      ? { label: nextWeek.label, go: () => router.push(nextWeek.href) }
      : null;
  useEffect(() => {
    // A link to a challenge on another week changes the URL while this page is
    // still on screen, fading out. Its hash matches none of these tabs, so
    // reading it here flipped the page you were leaving to its first tab.
    const here = window.location.pathname;
    const apply = () => {
      if (window.location.pathname !== here) return;
      const i = indexForHash(window.location.hash, items);
      setActive(i);
      // A link to a later reading section lands on the long page at that section.
      if (i > 0 && items[i]?.kind === "section") pendingScroll.current = i;
    };
    apply();
    // A cross-page link to a challenge (the sidebar's Challenges list) lands on
    // this page with the hash sometimes set a frame after the tabs mount, so
    // the first read above saw an empty hash and fell back to the Overview tab.
    // Re-reading on the next frame catches the hash once the router has set it,
    // which is why clicking a challenge used to open the week's first tab.
    const raf = requestAnimationFrame(apply);
    window.addEventListener("hashchange", apply);
    // Covers the same-page tab links that only ever change the hash through
    // Next's router, which history.pushState never announces with a real
    // hashchange event on its own. See the module-level patch above.
    window.addEventListener("purvex:locationchange", apply);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", apply);
      window.removeEventListener("purvex:locationchange", apply);
    };
    // items is rebuilt each render from the same labels; hash is the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (prevWeek) router.prefetch(prevWeek.href);
    if (nextWeek) router.prefetch(nextWeek.href);
  }, [prevWeek, nextWeek, router]);

  const skipScroll = useRef(true);
  const bodyRef = useRef<HTMLDivElement>(null);
  // Scrolling the long page to a section. The spy below stands down while the
  // scroll is under way, so the panel does not flicker through the sections
  // the page passes on its way.
  const spyHold = useRef(0);
  function scrollToPart(i: number) {
    const el = document.querySelector<HTMLElement>(`.ax-longread [data-step="${i}"]`);
    if (!el) return;
    // A short way glides; a long way jumps, as a glide across a long week
    // takes seconds and reads as the section being slow to arrive.
    const far = Math.abs(el.getBoundingClientRect().top) > window.innerHeight * 2;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    spyHold.current = Date.now() + (far || reduce ? 150 : 900);
    if (far || reduce) {
      // "instant", not "auto": the page sets scroll-behavior: smooth, and auto would follow it.
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - margin, behavior: "instant" });
    } else el.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  // Opening the long page from the quiz or a challenge, or from a link, lands on the section asked for.
  // No cleanup on purpose: the spy re-rendering the page must not cancel the jump.
  const skipHead = useRef(false);
  useEffect(() => {
    if (!reading || pendingScroll.current === null) return;
    const i = pendingScroll.current;
    pendingScroll.current = null;
    spyHold.current = Date.now() + 1500;
    skipHead.current = true;
    window.setTimeout(() => scrollToPart(i), 80);
    // scrollToPart reads only the DOM.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, active]);
  // The section in view is the current one, so the panel follows the reader.
  useEffect(() => {
    if (!reading) return;
    let raf = 0;
    let retry = 0;
    const spy = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        // Held while a jump is under way; look again once it has settled.
        const wait = spyHold.current - Date.now();
        if (wait > 0) {
          window.clearTimeout(retry);
          retry = window.setTimeout(spy, wait + 40);
          return;
        }
        const parts = Array.from(document.querySelectorAll<HTMLElement>(".ax-longread [data-step]"));
        if (parts.length === 0) return;
        const line = 180;
        let at = Number(parts[0].dataset.step);
        for (const part of parts) if (part.getBoundingClientRect().top <= line) at = Number(part.dataset.step);
        // At the very bottom the last section is current, however short it is.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) at = Number(parts[parts.length - 1].dataset.step);
        setActive((prev) => (prev === at ? prev : at));
      });
    };
    window.addEventListener("scroll", spy, { passive: true });
    spy();
    return () => {
      window.removeEventListener("scroll", spy);
      cancelAnimationFrame(raf);
      window.clearTimeout(retry);
    };
  }, [reading]);
  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false;
      return;
    }
    if (skipHead.current) {
      skipHead.current = false;
      return;
    }
    const head = document.querySelector(".ax-entryhead");
    if (!head) return;
    // Already in view: nothing to do. A short way up glides; a long way up
    // jumps, because a smooth scroll across a long lesson takes most of a
    // second and reads as the new section being slow to arrive.
    const top = head.getBoundingClientRect().top;
    if (top >= 0 && top < window.innerHeight * 0.5) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const far = Math.abs(top) > window.innerHeight;
    head.scrollIntoView({ block: "start", behavior: reduce || far ? "auto" : "smooth" });
     
  }, [viewKey]);

  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    if (!MISSION_CATALOG[id]) return;
    const jump = () => {
      document
        .querySelector<HTMLElement>(`.ad-mission[data-id="${CSS.escape(id)}"]`)
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
    };
    const t = window.setTimeout(jump, 60);
    return () => window.clearTimeout(t);
  }, [active]);

  const banner = bannerForTab(phaseSlug, entrySlug, active);
  const bannerId = bannerIdentity(entrySlug, current.label);
  // What follows a section on the long page: the next chapter, the quiz or
  // challenge after the last one, or else the next week.
  const upNext = (i: number) => {
    const it = items[i + 1];
    if (it)
      return {
        kicker: it.kind === "section" ? `Chapter ${pad(i + 2)}` : it.kind === "quiz" ? "Quiz" : it.kind === "challenge" ? "Case" : "Troubleshooting",
        label: it.label,
        meta: steps[i + 1].meta,
        image: it.kind === "section" ? bannerForTab(phaseSlug, entrySlug, i + 1).image : undefined,
        go: () => goTo(i + 1),
      };
    if (nextWeek) return { kicker: "Next week", label: nextWeek.label, meta: "", image: undefined, go: () => router.push(nextWeek.href) };
    return null;
  };
  const map = <WeekMap steps={steps} active={active} onGo={goTo} />;
  const longRead = (
    <div className="ax-longread">
      {sections.map((sec, i) => {
        const deck = sec.label !== "Resources" && isDeckable(sec.markdown);
        const bn = bannerForTab(phaseSlug, entrySlug, i);
        const bid = bannerIdentity(entrySlug, sec.label);
        const meta = lessonMeta(phaseSlug, entrySlug, sec.label);
        // The first section opens on the week's question as a photo card; the map follows it.
        const heroFirst = i === 0 && deck && Boolean(essentialQuestion) && Boolean(bn.image);
        const kicker = (
          <>
            <span className="ax-chip">Chapter {pad(i + 1)}</span>
            <span className="ax-chip">{steps[i].meta}</span>
            {done.has(sec.label) && <span className="ax-chip ax-chip--done">Done</span>}
          </>
        );
        const nx = upNext(i);
        return (
          <section key={sec.label} data-step={i} className="ax-longread__part" aria-label={sec.label}>
            {/* The map sits under the week's question; with no question, it leads. */}
            {i === 0 && !heroFirst && map}
            {HOSTED_SETUP_TABS.has(sec.label) && <HostedLabSetupNote />}
            {deck ? (
              <LessonDeck
                scroll
                bannerImage={bn.image}
                bannerCredit={bn.credit}
                bannerId={bid}
                objectives={meta?.objectives}
                interactive={meta?.interactive}
                weekScenes={scenesByTab[deckTabs.findIndex((d) => d.label === sec.label)]}
                question={i === 0 ? essentialQuestion ?? undefined : undefined}
                afterQuestion={i === 0 ? map : undefined}
                label={sec.label}
                markdown={sec.markdown}
                storageKey={sec.label}
                bannerKicker={kicker}
              />
            ) : (
              <>
                <LessonBanner label={sec.label} bannerImage={bn.image} bannerCredit={bn.credit} id={bid} kicker={kicker} />
                {sec.label === "Resources" ? (
                  <ResourcesView markdown={sec.markdown} fallback={<Markdown content={sec.markdown} />} />
                ) : (
                  <Markdown content={sec.markdown} />
                )}
              </>
            )}
            {nx && (
              <button type="button" className={`ax-upnext${nx.image ? " has-img" : ""}`} onClick={nx.go} data-tour="up-next">
                {nx.image && <img className="ax-upnext__img" src={nx.image} alt="" loading="lazy" referrerPolicy="no-referrer" aria-hidden />}
                <span className="ax-upnext__k">Up next · {nx.kicker}</span>
                <span className="ax-upnext__t">{nx.label}</span>
                {nx.meta && <span className="ax-upnext__m">{nx.meta}</span>}
                <ChevronRight className="ax-upnext__go" aria-hidden />
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
  const panel = reading ? (
    longRead
  ) : current.kind === "quiz" ? (
      <QuizBlock quiz={quiz!} actionHost={quizFoot} nextBeyond={nextTrail} />
    ) : (
      <>
        {/* Non-deck pages (challenges, resources, mission briefs) carry the
            same titled banner as the lessons, so every page wears one header. */}
        <LessonBanner
          label={current.label}
          bannerImage={banner.image}
          bannerCredit={banner.credit}
          id={bannerId}
        />
        <MissionPager
          key={current.label}
          prevSection={prevTrail}
          nextSection={nextTrail}
          actionHost={current.kind === "challenge" ? challengeFoot : undefined}
          recordLabel={currentChallenge && HANDS_ON_CHALLENGES.has(currentChallenge) ? current.label.replace(/^Challenge:\s*/, "") : undefined}
          recordChallenge={currentChallenge}
        >
          <Markdown content={current.markdown} />
        </MissionPager>
      </>
    );


  return (
    <div className="ax-lesson ax-lesson--console">
      <WeekBar steps={steps} active={active} onGo={goTo} prev={prevTrail} next={nextTrail} />

      <div className="ax-console">
      <div className="ax-lessbody" ref={bodyRef}>
      <div className="ax-panel">
        <div className="overflow-hidden py-2 sm:py-4">
          <div key={viewKey} className={dir === 1 ? "ax-enter-fwd" : "ax-enter-back"}>
            {panel}
          </div>
        </div>

        {/* Lets you read straight through a lesson without dropping back to
            the sidebar after every section -- and, once it reaches the labs,
            the same control that was previously only reachable by clicking
            a sidebar link. */}
        {current.kind === "quiz" ? (
          <div ref={setQuizFoot} />
        ) : current.kind === "challenge" ? (
          <div ref={setChallengeFoot} />
        ) : reading ? null : (
          <TrailDock
            prev={prevTrail ? { go: prevTrail.go } : null}
            next={nextTrail ? { go: nextTrail.go } : null}
            center={<span className="ax-panel__count">{`${pad(active + 1)} / ${pad(items.length)}`}</span>}
          />
        )}
      </div>
      </div>
      </div>
    </div>
  );
}
