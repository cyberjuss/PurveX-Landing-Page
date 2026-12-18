"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { academyFetch, READINESS_PATH, RESULTS_CHANGED_EVENT, RESULTS_UPDATED_EVENT } from "@/lib/academy-client";
import { useIsRangePro } from "./use-range-plan";
import { loadResults, saveResults, type MissionResult } from "@/lib/academy-score";
import { flushSaved, updateSaved } from "@/lib/academy-saved-client";
import { useHostedLab } from "./hosted-lab-button";
import { TrailDock } from "./trail-dock";
import { ChallengeRecorder } from "./challenge-recorder";

type Neighbor = { label: string; go: () => void };

// Challenge lessons are authored as a stack of .ad-mission blocks. This
// shows one at a time: a question strip above it (where you are, which are
// solved) and one trail below it. On the first and last ticket the same
// trail steps into the neighboring section, so the page does not grow a
// second Previous / Next bar.
export function MissionPager({
  children,
  prevSection,
  nextSection,
  actionHost,
  recordLabel,
  recordChallenge,
}: {
  children: ReactNode;
  prevSection?: Neighbor | null;
  nextSection?: Neighbor | null;
  actionHost?: HTMLElement | null;
  /** Set only for challenge content. Shows the Record Your Challenge control, named for the download. */
  recordLabel?: string;
  /** The challenge being recorded, so a finished recording can go on the student's profile. */
  recordChallenge?: string | null;
}) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const prevAt = useRef(0);
  const prevBrief = useRef(false);
  const [step, setStep] = useState(0);
  const [solved, setSolved] = useState<boolean[]>([]);
  const [flagged, setFlagged] = useState<boolean[]>([]);
  // Whether each ticket is worth recording: a challenge can mix a judgment
  // call, answerable from the text on screen, with tickets that send the
  // student into the lab's files or tools. A mission opts out with
  // data-hands-on="false"; anything else in a hands-on challenge defaults in.
  const [handsOn, setHandsOn] = useState<boolean[]>([]);
  // Whether each ticket has anything saved (an answer, a wrong guess, a flag),
  // so "Reset this ticket" only shows where there is something to reset.
  const [touched, setTouched] = useState<boolean[]>([]);
  const [strip, setStrip] = useState<HTMLElement | null>(null);
  const [started, setStarted] = useState(false);
  // A hosted lab starts from the brief, so it boots while the student reads question 1.
  const lab = useHostedLab();
  // Explore can't publish a Proof Profile, so recording toward one is a dead
  // end for them -- the control shows for Pro only, same gate as the clip
  // upload itself already enforces server-side.
  const isPro = useIsRangePro();

  const missions = useCallback(() => Array.from(root.current?.querySelectorAll<HTMLElement>(".ad-mission") ?? []), []);
  const brief = useCallback(() => root.current?.querySelector<HTMLElement>(".ad-brief") ?? null, []);
  const [onBrief, setOnBrief] = useState(false);
  // Whether the section has a brief, read from the page when it is measured
  // rather than during render, where the ref can be out of date.
  const [hasBrief, setHasBrief] = useState(false);

  const measure = useCallback(() => {
    const list = missions();
    const stored = loadResults();
    const marks = list.length < 2 ? [] : list.map((m) => m.classList.contains("ad-mission--solved"));
    const flags = list.length < 2 ? [] : list.map((m) => Boolean(stored[m.getAttribute("data-id") || ""]?.flagged) && !m.classList.contains("ad-mission--solved"));
    const hands = list.length < 2 ? [] : list.map((m) => m.getAttribute("data-hands-on") !== "false");
    setSolved((prev) => (prev.length === marks.length && prev.every((v, i) => v === marks[i]) ? prev : marks));
    setFlagged((prev) => (prev.length === flags.length && prev.every((v, i) => v === flags[i]) ? prev : flags));
    setHandsOn((prev) => (prev.length === hands.length && prev.every((v, i) => v === hands[i]) ? prev : hands));
    const marked = list.map((m) => Boolean(stored[m.getAttribute("data-id") || ""]) || m.classList.contains("ad-mission--solved"));
    setTouched((prev) => (prev.length === marked.length && prev.every((v, i) => v === marked[i]) ? prev : marked));
    const any = list.some((m) => Boolean(stored[m.getAttribute("data-id") || ""]));
    setStarted((prev) => (prev === any ? prev : any));
    const b = Boolean(brief());
    setHasBrief((prev) => (prev === b ? prev : b));
  }, [missions, brief]);

  // Give each ticket its SOC-ticket shape, once: split the meta line into tag
  // pills, mark the scenario message and the task line, so the CSS can lay them
  // out as a header strip, a message panel and a task callout. Content-agnostic,
  // so it works across every challenge without touching the authored markdown.
  const decorate = useCallback(() => {
    missions().forEach((m) => {
      if (m.dataset.decorated) return;
      m.dataset.decorated = "1";
      const num = m.querySelector<HTMLElement>(".ad-mission__num");
      if (num && !num.querySelector(".ad-tag")) {
        const parts = (num.textContent || "").split("·").map((s) => s.trim()).filter(Boolean);
        if (parts.length) {
          num.textContent = "";
          parts.forEach((p, i) => {
            const span = document.createElement("span");
            const sev = /^(low|medium|high|critical)$/i.test(p) ? ` ad-tag--sev-${p.toLowerCase()}` : "";
            span.className = "ad-tag" + (i === 0 ? " ad-tag--n" : /^(INC|TICKET|CASE)[-\s]/i.test(p) ? " ad-tag--id" : sev);
            span.textContent = p;
            num.appendChild(span);
          });
        }
      }
      const ps = Array.from(m.querySelectorAll<HTMLElement>(":scope > p"));
      let scened = false;
      for (const p of ps) {
        const t = (p.textContent || "").trim();
        if (/^task\b/i.test(t)) p.classList.add("ad-mission__task");
        else if (!scened && !p.classList.contains("ad-guess__feedback")) {
          p.classList.add("ad-mission__scene");
          scened = true;
        }
      }
    });
  }, [missions]);

  // Follow mission blocks as they render, restore, or become solved.
  // Layout effect so a section jump (new key) sees the tickets on the
  // same paint, not after a frame that can miss the first measure.
  useLayoutEffect(() => {
    decorate();
    root.current?.querySelectorAll(".ad-guess__feedback, .ad-win__copy").forEach((el) => {
      if (/ticket is closed|Nice work/i.test(el.textContent || "")) el.remove();
    });
    // Reading the rendered tickets is the point of this effect: the page is the
    // external system, and its state is only known once it has painted.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    measure();
    const el = root.current;
    const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
    const jump = hash && missions().some((m) => m.getAttribute("data-id") === hash);
    if (brief() && !jump) setOnBrief(true);
    const obs = new MutationObserver(measure);
    if (el) obs.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, [measure, brief, missions, decorate]);

  // The question strip sits directly above the first mission.
  const total = solved.length;
  useEffect(() => {
    if (total < 2 || onBrief) return;
    const host = document.createElement("div");
    host.className = "ad-steps-host";
    missions()[0]?.before(host);
    const frame = window.requestAnimationFrame(() => setStrip(host));
    return () => {
      window.cancelAnimationFrame(frame);
      host.remove();
      setStrip(null);
    };
  }, [total, missions, onBrief]);

  // A #tq-03 style link opens that mission.
  useEffect(() => {
    const go = () => {
      const id = window.location.hash.replace(/^#/, "");
      const at = id ? missions().findIndex((m) => m.getAttribute("data-id") === id) : -1;
      if (at >= 0) {
        setOnBrief(false);
        setStep(at);
      }
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [missions, total]);

  const at = Math.min(step, Math.max(0, total - 1));
  const done = solved.filter(Boolean).length;
  const isLast = at === total - 1;
  const paging = total >= 2;
  const showRecord = isPro && Boolean(recordLabel) && (handsOn[at] ?? true);

  // Leaving an unsolved question going forward flags it for Coach. Going
  // back does not. Solving later clears the flag.
  const flagCurrent = useCallback(() => {
    const el = missions()[at];
    if (!el || el.classList.contains("ad-mission--solved")) return;
    const id = el.getAttribute("data-id");
    if (!id) return;
    const all = loadResults();
    const base: MissionResult = all[id] ?? { solved: false, wrong: 0, hint: false };
    if (base.solved || base.flagged) return;
    all[id] = { ...base, flagged: true, at: new Date().toISOString() };
    saveResults(all);
    window.dispatchEvent(new Event(RESULTS_UPDATED_EVENT));
    academyFetch("/academy/api/progress", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ results: all }),
    }).catch(() => {});
    setFlagged((prev) => prev.map((v, i) => (i === at ? true : v)));
  }, [at, missions]);

  const goForward = useCallback(
    (next: number) => {
      if (next > at) flagCurrent();
      setStep(next);
    },
    [at, flagCurrent]
  );

  useEffect(() => {
    const briefing = brief();
    briefing?.classList.toggle("ad-brief--off", total >= 2 && !onBrief);
    missions().forEach((m, i) => {
      m.setAttribute("data-n", String(i + 1).padStart(2, "0"));
      m.classList.toggle("ad-mission--off", total >= 2 && (onBrief || i !== at));
    });
    if (first.current) {
      first.current = false;
      prevAt.current = at;
      prevBrief.current = onBrief;
      return;
    }
    const shown = onBrief ? briefing : missions()[at];
    const enter =
      onBrief !== prevBrief.current
        ? onBrief
          ? "ax-enter-back"
          : "ax-enter-fwd"
        : at >= prevAt.current
          ? "ax-enter-fwd"
          : "ax-enter-back";
    prevAt.current = at;
    prevBrief.current = onBrief;
    if (shown) {
      shown.classList.remove("ax-enter", "ax-enter-fwd", "ax-enter-back");
      void shown.offsetWidth;
      shown.classList.add(enter);
    }
    if (total >= 2) strip?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [at, total, onBrief, brief, missions, strip]);

  // Clears the saved results for the given tickets, then reloads. With
  // reopen set, the reload lands back on that ticket instead of the brief.
  const resetTickets = useCallback((ids: string[], reopen?: string) => {
    if (!ids.length) return;
    const all = loadResults();
    ids.forEach((id) => {
      delete all[id];
    });
    saveResults(all);
    // Clear the typed answer too. The result (solved/tries) and the draft (what
    // they last typed) are stored separately, and a reset that cleared only the
    // result left the student's previous answer sitting in the box -- so the
    // ticket "reopened" with its answer already filled in.
    updateSaved({ drafts: Object.fromEntries(ids.map((id) => [id, null])) });
    window.dispatchEvent(new Event(RESULTS_CHANGED_EVENT));
    // Wait for BOTH the reset and the cleared draft to reach the server before
    // reloading: on reload the server copy wins, so an un-flushed draft (800ms
    // debounce) would otherwise come straight back.
    Promise.allSettled([
      academyFetch("/academy/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ results: all, reset: ids }),
      }),
      flushSaved(),
    ]).finally(() => {
      if (reopen) window.history.replaceState(null, "", `#${reopen}`);
      window.location.reload();
    });
  }, []);

  const resetChallenge = useCallback(() => {
    const ids = missions()
      .map((m) => m.getAttribute("data-id"))
      .filter((id): id is string => Boolean(id));
    if (!ids.length) return;
    if (!window.confirm("Reset this challenge? Every ticket in it starts over · Your lab is not changed")) return;
    resetTickets(ids);
  }, [missions, resetTickets]);

  // Only the ticket on screen starts over. The others keep their results, so
  // a student can redo one ticket for a recording without resubmitting the rest.
  const resetTicket = useCallback(() => {
    const id = missions()[at]?.getAttribute("data-id");
    if (!id) return;
    if (!window.confirm(`Reset ticket ${at + 1}? Only this ticket starts over · Your other tickets and your lab are not changed`)) return;
    resetTickets([id], id);
  }, [at, missions, resetTickets]);

  const showTicketReset = paging ? Boolean(touched[at]) : started;

  const nav =
    paging && !onBrief ? (
      <TrailDock
        prev={{
          go: () => (at > 0 ? setStep(at - 1) : brief() ? setOnBrief(true) : prevSection?.go()),
          disabled: at === 0 && !hasBrief && !prevSection,
        }}
        next={{
          go: () => {
            if (!isLast) {
              goForward(at + 1);
              return;
            }
            flagCurrent();
            if (nextSection) nextSection.go();
            else router.push(READINESS_PATH);
          },
        }}
        center={
          <span className="ax-panel__count">
            {String(at + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        }
      />
    ) : null;

  return (
    <div ref={root}>
      {children}
      {strip && !onBrief &&
        createPortal(
          <div className="ad-steps">
            <span className="ad-steps__summary" role="status" aria-live="polite">
              {done === total ? `Challenge complete · ${done} of ${total} solved` : `${done} of ${total} solved`}
            </span>
            <span className="ad-steps__chips" role="tablist" aria-label={`Question ${at + 1} of ${total}, ${done} solved`}>
              {solved.map((ok, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={!onBrief && i === at}
                  aria-label={`Question ${i + 1}${ok ? ", solved" : flagged[i] ? ", flagged" : ""}`}
                  className={`ad-steps__chip${ok ? " is-done" : ""}${flagged[i] ? " is-flagged" : ""}${!onBrief && i === at ? " is-here" : ""}`}
                  onClick={() => {
                    setOnBrief(false);
                    if (!onBrief && i > at) goForward(i);
                    else setStep(i);
                  }}
                >
                  {ok ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </button>
              ))}
            </span>
          </div>,
          strip
        )}
      {paging && onBrief ? (
        <div className="ad-brief-start">
          <div className="ad-brief-start__row">
            {lab.available && (lab.state === "none" || lab.state === "stopped") ? (
              <button
                type="button"
                className="rd-cta"
                onClick={() => {
                  lab.primary();
                  setOnBrief(false);
                }}
              >
                {lab.state === "stopped" ? "Resume lab & begin" : "Start lab & begin"} <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" className="rd-cta" onClick={() => setOnBrief(false)}>
                Get Started <ArrowRight className="h-4 w-4" />
              </button>
            )}
            {started ? (
              <button type="button" className="ad-challenge-reset" onClick={resetChallenge}>
                Reset all tickets
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {nav && actionHost ? createPortal(nav, actionHost) : nav}
      {/* Reset and Record share one row under the question, never on the
          brief itself. Recording can only start once the student has left
          the brief, so there is no in-progress recording this could cut off. */}
      {!onBrief && (showTicketReset || showRecord || (paging && !hasBrief && started)) ? (
        <div className="ad-challenge-actions">
          {showTicketReset ? (
            <button type="button" className="ad-challenge-reset" onClick={paging ? resetTicket : resetChallenge}>
              {paging ? "Reset this ticket" : "Reset challenge"}
            </button>
          ) : null}
          {/* The whole-challenge reset lives on the brief. A challenge with no
              brief keeps it here so it is never out of reach. */}
          {paging && !hasBrief && started ? (
            <button type="button" className="ad-challenge-reset" onClick={resetChallenge}>
              Reset all tickets
            </button>
          ) : null}
          {showRecord ? <ChallengeRecorder label={recordLabel as string} challenge={recordChallenge ?? null} /> : null}
        </div>
      ) : null}
    </div>
  );
}
