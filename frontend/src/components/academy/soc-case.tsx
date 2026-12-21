"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  ArrowLeft, Bot, Check, ExternalLink, FileText, ListOrdered, Search, Shield, ShieldCheck, Siren, Target, type LucideIcon,
} from "lucide-react";
import { Markdown } from "@/lib/markdown";
import { HANDS_ON_CHALLENGES, type MissionCatalogEntry } from "@/lib/academy-missions";
import type { CaseStep, CaseTicket } from "@/lib/academy-case";
import { useAcademyTheme } from "@/lib/use-academy-theme";
import { MissionPager } from "./mission-pager";
import { useCoach } from "./coach-context";
import { useMounted } from "@/lib/use-mounted";
import "./soc-mission.css";

const STEPS: { id: CaseStep; title: string; icon: LucideIcon }[] = [
  { id: "hunt", title: "Hunt the evidence", icon: Search },
  { id: "triage", title: "Triage the incident", icon: Siren },
  { id: "report", title: "Write the report", icon: FileText },
];

/**
 * The SOC Center console for one week's case. The week keeps the briefing;
 * Open case lands here. The tickets are the week's own, drawn by MissionPager,
 * so answers, lab checks, progress and Coach work exactly as they do on the
 * week page. The rail groups them into the SOC steps and follows the pager.
 */
export function SocCase({
  weekHref,
  weekLabel,
  caseTitle,
  incident,
  ask,
  tickets,
  markdown,
  challenge,
  next,
}: {
  weekHref: string;
  weekLabel: string;
  caseTitle: string;
  incident: string;
  ask: string;
  tickets: CaseTicket[];
  markdown: string;
  challenge: MissionCatalogEntry["challenge"] | null;
  next: { label: string; href: string } | null;
}) {
  const router = useRouter();
  const theme = useAcademyTheme();
  const { setModalOpen, setPlace } = useCoach();
  const main = useRef<HTMLElement>(null);
  const mounted = useMounted();
  const [at, setAt] = useState(0);
  const [solved, setSolved] = useState<boolean[]>(() => tickets.map(() => false));

  useEffect(() => {
    setPlace({ kind: "challenge", title: caseTitle });
    return () => setPlace(null);
  }, [caseTitle, setPlace]);

  // The pager marks the open ticket and the solved ones with classes; the rail reads them.
  const read = useCallback(() => {
    const list = Array.from(main.current?.querySelectorAll<HTMLElement>(".ad-mission") ?? []);
    if (!list.length) return;
    const open = list.findIndex((m) => !m.classList.contains("ad-mission--off"));
    if (open >= 0) setAt((prev) => (prev === open ? prev : open));
    const marks = list.map((m) => m.classList.contains("ad-mission--solved"));
    setSolved((prev) => (prev.length === marks.length && prev.every((v, i) => v === marks[i]) ? prev : marks));
  }, []);
  useEffect(() => {
    const el = main.current;
    if (!el) return;
    // First read once the pager has drawn; after that, whenever a ticket changes.
    const frame = window.requestAnimationFrame(read);
    const obs = new MutationObserver(read);
    obs.observe(el, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
    return () => {
      window.cancelAnimationFrame(frame);
      obs.disconnect();
    };
  }, [read, mounted]);

  // A rail ticket opens through the pager's own strip, so the pager stays the one source of where you are.
  const open = (i: number) => {
    main.current?.querySelectorAll<HTMLButtonElement>(".ad-steps__chip")[i]?.click();
    main.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const done = solved.filter(Boolean).length;
  const total = tickets.length;
  const closed = total > 0 && done === total;

  // Drawn into the portal root, not the page: the page wrapper animates in
  // with a transform, which would trap a fixed console inside it. The root
  // keeps the console under .academy-bg, where the ticket styles live.
  const host = mounted ? document.querySelector<HTMLElement>(".academy-bg") : null;
  if (!host) return null;

  return createPortal(
    <div className="sm-app sm-app--case" data-academy-theme={theme}>
      <header className="sm-top">
        <Link href={weekHref} className="sm-back" aria-label={`Back to ${weekLabel}`} title={`Back to ${weekLabel}`}>
          <ArrowLeft size={17} />
        </Link>
        <div className="sm-top__text">
          <p className="sm-top__kicker">SOC Center · {weekLabel}</p>
          <p className="sm-top__name">{incident ? `${incident} · ` : ""}{caseTitle}</p>
        </div>
        <div className="sm-top__right">
          <span className="sm-status">
            <span className={`sm-dot${closed ? " sm-dot--good" : ""}`} />
            {closed ? "Case closed" : `${done} of ${total} solved`}
          </span>
          <a className="sm-btn sm-btn--sm sm-defender" href="https://security.microsoft.com" target="_blank" rel="noreferrer" title="Open Microsoft Defender in a new tab" aria-label="Open Microsoft Defender in a new tab">
            <Shield size={15} /><span>Defender</span><ExternalLink size={12} />
          </a>
          <button type="button" className="sm-btn sm-btn--sm sm-btn--coach" onClick={() => setModalOpen(true)}>
            <Bot size={15} /> Ask Coach
          </button>
        </div>
        <div className="sm-prog"><div className="sm-prog__fill" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
      </header>

      <div className="sm-body">
        <nav className="sm-rail" aria-label="Case tickets">
          {ask && (
            <div className="sm-caseask">
              <p className="sm-label"><Target size={13} aria-hidden /> The question</p>
              <p>{ask}</p>
            </div>
          )}
          <p className="sm-label"><ListOrdered size={13} aria-hidden /> Your case</p>
          {STEPS.map((s) => {
            const rows = tickets.map((t, i) => ({ t, i })).filter(({ t }) => t.step === s.id);
            if (!rows.length) return null;
            const stepDone = rows.every(({ i }) => solved[i]);
            const here = rows.some(({ i }) => i === at);
            return (
              <div key={s.id} className={`sm-casestep${here ? " is-here" : ""}${stepDone ? " is-done" : ""}`}>
                <p className="sm-casestep__h">
                  <span className="sm-step__num">{stepDone ? <Check size={14} strokeWidth={3} /> : <s.icon size={14} />}</span>
                  {s.title}
                </p>
                <ol className="sm-casetix">
                  {rows.map(({ t, i }) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        className={`sm-casetix__row${i === at ? " is-on" : ""}${solved[i] ? " is-done" : ""}`}
                        onClick={() => open(i)}
                        aria-current={i === at ? "step" : undefined}
                      >
                        <span className="sm-casetix__n">{solved[i] ? <Check size={12} strokeWidth={3} /> : String(i + 1).padStart(2, "0")}</span>
                        <span className="sm-casetix__t">{t.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
          <div className="sm-verified">
            <div className="sm-verified__row"><span><ShieldCheck size={14} /> Solved</span><b>{done} / {total}</b></div>
            <div className="sm-meter__bar" style={{ gridTemplateColumns: `repeat(${Math.max(total, 1)}, 1fr)` }}>{tickets.map((t, i) => <i key={t.id} className={solved[i] ? "on" : undefined} />)}</div>
            <p>Tickets marked by your lab are checked on your lab, not from your answer alone.</p>
          </div>
        </nav>

        <main className="sm-main" ref={main}>
          <div className="sm-main__inner">
            <MissionPager
              prevSection={{ label: "Back to the briefing", go: () => router.push(weekHref) }}
              nextSection={next ? { label: next.label, go: () => router.push(next.href) } : { label: "Back to the week", go: () => router.push(weekHref) }}
              recordLabel={challenge && HANDS_ON_CHALLENGES.has(challenge) ? caseTitle : undefined}
              recordChallenge={challenge}
            >
              <Markdown content={markdown} />
            </MissionPager>
          </div>
        </main>
      </div>
    </div>,
    host
  );
}
