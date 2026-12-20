"use client";

// Phase 2 SOC Center, as the student meets it in Range: the mission map (seven
// cases, one per kill chain stage, then Solo Cases), the one-time
// setup that connects their lab to their own Sentinel workspace, and the
// mission console itself. Demo data only, like soc-mission.tsx; in the portal
// the map lives inside the academy shell and the sidebar is AcademySidebar.

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Anchor, ArrowRight, Cable, Check, ChevronDown, Database, ExternalLink, Flame, KeyRound, Loader2, Lock,
  Moon, Network, Radar, Search, Server, Shield, Sparkles, Sun, Swords, Terminal, TrendingUp, Trophy, Upload, type LucideIcon,
} from "lucide-react";
import { useAcademyTheme } from "@/lib/use-academy-theme";
import { SocMission } from "./soc-mission";
import { PhaseNotify } from "./phase-notify";
import "./soc-mission.css";
import "./soc-center.css";
import { socCaseHash } from "./soc-outline";

type Case = { n: number; stage: string; tactic: string; icon: LucideIcon; incident: string; title: string; teaser: string };

/** One intrusion, told in seven cases: what a student finds in one case matters in the next. */
const CASES: Case[] = [
  { n: 1, stage: "Reconnaissance", tactic: "TA0007", icon: Search, incident: "INC-1201", title: "Domain discovery from a finance account", teaser: "A finance account maps the domain from a domain controller in under two minutes. Find out who, and whether they're alone." },
  { n: 2, stage: "Credential access", tactic: "TA0006", icon: KeyRound, incident: "INC-1214", title: "A password spray across the finance team", teaser: "Dozens of failed sign-ins, one password, many accounts. One of them succeeds." },
  { n: 3, stage: "Privilege escalation", tactic: "TA0004", icon: TrendingUp, incident: "INC-1222", title: "A new member of Domain Admins", teaser: "Nobody approved the change, and the account that made it signed in for the first time yesterday." },
  { n: 4, stage: "Lateral movement", tactic: "TA0008", icon: Network, incident: "INC-1235", title: "One account, five servers, ten minutes", teaser: "Remote sessions fan out from the domain controller. Trace the path before it reaches the file server." },
  { n: 5, stage: "Persistence", tactic: "TA0003", icon: Anchor, incident: "INC-1240", title: "A scheduled task nobody created", teaser: "Something runs at 03:00 every night under SYSTEM. Find it, and find who put it there." },
  { n: 6, stage: "Exfiltration", tactic: "TA0010", icon: Upload, incident: "INC-1251", title: "A large archive leaves the file server", teaser: "A compressed folder, an unfamiliar destination and an upload outside working hours." },
  { n: 7, stage: "Impact", tactic: "TA0040", icon: Flame, incident: "INC-1263", title: "Shadow copies deleted on DC01", teaser: "The last step before ransomware. Contain it, and write the report that closes the intrusion." },
];

const WORKSPACE = "ws-soc-4821";
const HOST = "DC01";

/** The one-time setup. Range does the first four on its own; the last needs the student in Defender. */
const SETUP: { icon: LucideIcon; title: string; done: string; doing: string }[] = [
  { icon: Database, title: "Create your Sentinel workspace", doing: "Creating a workspace for you…", done: `${WORKSPACE} is ready, with Microsoft Sentinel turned on.` },
  { icon: Server, title: `Connect ${HOST} to Azure`, doing: `Installing the Azure Arc agent on ${HOST}…`, done: `${HOST} appears in Azure as a connected server.` },
  { icon: Cable, title: "Start sending logs", doing: "Installing the monitoring agent and the collection rule…", done: "Sysmon and Windows Security events are being collected." },
  { icon: Radar, title: "Confirm events arrive", doing: `Running a test command on ${HOST} and waiting for it in Sentinel…`, done: "The test event reached your workspace." },
];

type View = "map" | "setup" | "mission";

/**
 * demo: the design review at /dev/soc-center. preview: the live portal at
 * /range/phase-2 while the Sentinel back end is being built: Case 1 plays on
 * sample data, setup and Cases 2 to 7 say they open with Phase 2, and the
 * student can ask to be emailed when it does.
 */
export function SocCenter({ demo = false, preview = false }: { demo?: boolean; preview?: boolean }) {
  // In the portal (preview) the SOC Center sits inside the portal's own frame:
  // its top bar and course rail, no second set of its own.
  return <SocCenterView demo={demo} preview={preview} embedded={preview} />;
}

const noSubscribe = () => () => {};

function SocCenterView({ demo, preview, embedded = false }: { demo: boolean; preview: boolean; embedded?: boolean }) {
  const onClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  const theme = useAcademyTheme();
  const [view, setView] = useState<View>("map");
  const [connected, setConnected] = useState(false);
  const [closed, setClosed] = useState(0);
  // setup: how many of the automatic steps are done, then the student's first query
  const [setupIdx, setSetupIdx] = useState(0);
  const [setupRunning, setSetupRunning] = useState(false);
  const [queried, setQueried] = useState(false);
  const [phaseOpen, setPhaseOpen] = useState(true);

  // Each automatic step waits on Azure in production; here they tick over on a timer.
  useEffect(() => {
    if (!setupRunning || setupIdx >= SETUP.length) return;
    const t = setTimeout(() => {
      setSetupIdx(setupIdx + 1);
      if (setupIdx + 1 >= SETUP.length) setSetupRunning(false);
    }, 1100);
    return () => clearTimeout(t);
  }, [setupRunning, setupIdx]);

  useEffect(() => {
    if (embedded) window.scrollTo({ top: 0, behavior: "instant" });
    else document.querySelector(".sc-app .sm-main")?.scrollTo({ top: 0 });
  }, [view, embedded]);

  // The rail links to a case by hash (/range/phase-2#case-1).
  useEffect(() => {
    if (!embedded) return;
    const read = () => {
      if (window.location.hash === `#${socCaseHash(1)}`) setView("mission");
    };
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener("purvex:locationchange", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("purvex:locationchange", read);
    };
  }, [embedded]);
  const leaveCase = () => {
    if (embedded && window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    setView("map");
  };

  const toggleTheme = () => {
    document.documentElement.dataset.academyTheme = theme === "dark" ? "light" : "dark";
  };

  const caseState = (c: Case): "closed" | "open" | "locked" => {
    if (preview) return c.n === 1 ? "open" : "locked";
    return c.n <= closed ? "closed" : c.n === closed + 1 && connected ? "open" : "locked";
  };
  const lockedWhy = (c: Case) => (preview ? "Opens with Phase 2" : !connected && c.n === 1 ? "Connect your lab first" : `Unlocks when Case ${c.n - 1} is closed`);
  const challengeOpen = closed >= CASES.length;
  const openCase = (c: Case) => caseState(c) === "open" && setView("mission");

  if (view === "mission") {
    const mission = (
      <SocMission
        demo={demo}
        preview={preview}
        onExit={leaveCase}
        onNext={() => {
          if (!preview) setClosed((n) => Math.max(n, 1));
          leaveCase();
        }}
      />
    );
    // A case is a full-screen console. In the portal the page sits inside the
    // shell's page-transition wrapper, whose transform would trap a fixed
    // layer, so it goes on <body>.
    if (!embedded) return mission;
    return onClient ? createPortal(mission, document.body) : null;
  }

  const setupDone = setupIdx >= SETUP.length && queried;

  return (
    <div className={`sm-app sc-app${embedded ? " sc-app--embedded" : ""}`} data-academy-theme={theme}>
      {!embedded && (
      <header className="sm-top">
        {preview ? <Link href="/range" className="sm-logo" aria-label="Range home"><img src="/purvex-favicon.svg?v=3" alt="" width={34} height={34} /></Link> : <div className="sm-logo" aria-hidden><img src="/purvex-favicon.svg?v=3" alt="" width={34} height={34} /></div>}
        <div className="sm-top__text">
          <p className="sm-top__kicker">Range · Phase 2 · Threat Detection &amp; Log Analysis</p>
          <p className="sm-top__name">SOC Center</p>
        </div>
        <div className="sm-top__right">
          {preview ? (
            <span className="sm-status sm-status--preview"><span className="sm-dot" />Preview · sample data</span>
          ) : connected ? (
            <span className="sm-status" title={`Lab ${HOST} and Sentinel workspace ${WORKSPACE}`}><span className="sm-dot sm-dot--good" />Lab and Sentinel connected</span>
          ) : (
            <span className="sm-status sc-status--off"><span className="sm-dot" />Sentinel not connected</span>
          )}
          <a className="sm-btn sm-btn--sm sm-defender" href="https://security.microsoft.com" target="_blank" rel="noreferrer" title="Open Microsoft Defender in a new tab" aria-label="Open Microsoft Defender in a new tab">
            <Shield size={15} /><span>Defender</span><ExternalLink size={12} />
          </a>
          {demo && (
            <button type="button" className="sm-btn sm-btn--sm" onClick={toggleTheme} aria-label="Switch theme">
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          )}
        </div>
      </header>
      )}

      <div className="sm-body">
        {/* Stand-in for AcademySidebar: Phase 2 lists its cases the way Phase 1 lists its weeks. */}
        {!embedded && (
        <nav className="sm-rail sc-rail" aria-label="Range">
          <p className="sm-label">Your training</p>
          {preview ? (
            <Link href="/range/phase-1" className="sc-phase sc-phase--link">Phase 1 · Fundamentals</Link>
          ) : (
            <div className="sc-phase sc-phase--done"><Check size={13} strokeWidth={3} /> Phase 1 · Fundamentals</div>
          )}
          <button type="button" className="sc-phase sc-phase--on" onClick={() => setPhaseOpen((o) => !o)} aria-expanded={phaseOpen}>
            <ChevronDown size={14} className={phaseOpen ? undefined : "sc-rot"} /> Phase 2 · Threat Detection &amp; Log Analysis
          </button>
          {phaseOpen && (
            <ul className="sc-nav">
              <li>
                <button type="button" className={view === "setup" ? "sc-nav__item is-on" : "sc-nav__item"} onClick={() => setView("setup")} disabled={preview} title={preview ? "Opens with Phase 2" : undefined}>
                  <span className={connected ? "sc-nav__ic is-done" : "sc-nav__ic"}>{connected ? <Check size={12} strokeWidth={3} /> : preview ? <Lock size={11} /> : <Cable size={12} />}</span>
                  Connect your lab
                </button>
              </li>
              <li>
                <button type="button" className={view === "map" ? "sc-nav__item is-on" : "sc-nav__item"} onClick={() => setView("map")}>
                  <span className="sc-nav__ic"><Swords size={12} /></span>
                  SOC Center
                </button>
              </li>
              {CASES.map((c) => {
                const st = caseState(c);
                return (
                  <li key={c.n}>
                    <button type="button" className={`sc-nav__item sc-nav__item--case is-${st}`} onClick={() => openCase(c)} disabled={st === "locked"} title={st === "locked" ? lockedWhy(c) : undefined}>
                      <span className={st === "closed" ? "sc-nav__ic is-done" : "sc-nav__ic"}>{st === "closed" ? <Check size={12} strokeWidth={3} /> : st === "locked" ? <Lock size={11} /> : <c.icon size={12} />}</span>
                      Case {c.n} · {c.stage}
                    </button>
                  </li>
                );
              })}
              <li>
                <button type="button" className={`sc-nav__item sc-nav__item--case ${challengeOpen ? "is-open" : "is-locked"}`} disabled={!challengeOpen}>
                  <span className="sc-nav__ic">{challengeOpen ? <Trophy size={12} /> : <Lock size={11} />}</span>
                  Solo Cases
                </button>
              </li>
            </ul>
          )}
          {preview ? (
            <Link href="/range/phase-3" className="sc-phase sc-phase--locked sc-phase--link"><Lock size={12} /> Phase 3 · Coming soon</Link>
          ) : (
            <div className="sc-phase sc-phase--locked"><Lock size={12} /> Phase 3 · Coming soon</div>
          )}
        </nav>
        )}

        <main className="sm-main">
          <div className="sm-main__inner sm-enter" key={view}>
            {view === "map" && (
              <section>
                {embedded && preview ? (
                  <header className="sc-hero">
                    <Radar className="sc-hero__glyph" aria-hidden />
                    <div className="sc-hero__chips">
                      <span className="sc-chip sc-chip--live"><span className="sm-dot" />Preview · sample data</span>
                      <span className="sc-chip">{CASES.length} cases</span>
                      <span className="sc-chip">Microsoft Sentinel</span>
                    </div>
                    <h1 className="sc-hero__h">SOC Center</h1>
                    <p className="sc-hero__lead">Seven cases follow one intrusion from the first look around to the final damage, one stage of the kill chain at a time. Each case runs on your own lab and Sentinel workspace, and closing one opens the next.</p>
                    <div className="sc-hero__actions">
                      <button type="button" className="sm-btn sm-btn--prim" onClick={() => setView("mission")} data-tour="soc-try">Try Case 1 <ArrowRight size={16} /></button>
                      <a className="sm-btn sm-defender" href="https://security.microsoft.com" target="_blank" rel="noreferrer" title="Open Microsoft Defender in a new tab">
                        <Shield size={15} /><span>Defender</span><ExternalLink size={12} />
                      </a>
                      <div className="sc-hero__notify" data-tour="soc-notify"><PhaseNotify phase="phase-2" /></div>
                    </div>
                    <p className="sc-hero__note"><Sparkles size={13} aria-hidden /> Case 1 plays now on sample data. Your own lab, and Cases 2 to 7, open when Phase 2 launches.</p>
                  </header>
                ) : (
                  <>
                    <p className="sm-eyebrow">Phase 2</p>
                    <h1 className="sm-h">SOC Center</h1>
                    <p className="sm-lead">Seven cases follow one intrusion from the first look around to the final damage, one stage of the kill chain at a time. Each case runs on your own lab and Sentinel workspace, and closing one opens the next.</p>
                  </>
                )}

                {embedded && preview ? null : preview ? (
                  <div className="sm-card sc-setup-cta sc-preview">
                    <span className="sc-setup-cta__ic"><Sparkles size={20} /></span>
                    <span className="sc-setup-cta__t">
                      <strong>Phase 2 is in preview</strong>
                      <span>Try Case 1 now on sample data. Connecting your own lab to Sentinel, and Cases 2 to 7, open when Phase 2 launches.</span>
                    </span>
                    <button type="button" className="sm-btn sm-btn--prim" onClick={() => setView("mission")}>Try Case 1 <ArrowRight size={16} /></button>
                    <div className="sc-preview__notify"><PhaseNotify phase="phase-2" /></div>
                  </div>
                ) : !connected ? (
                  <div className="sm-card sc-setup-cta">
                    <span className="sc-setup-cta__ic"><Cable size={20} /></span>
                    <span className="sc-setup-cta__t">
                      <strong>Before your first case, connect your lab to Sentinel</strong>
                      <span>A one-time setup. Range creates your workspace and connects {HOST}; you finish by running one query in Defender. About five minutes.</span>
                    </span>
                    <button type="button" className="sm-btn sm-btn--prim" onClick={() => setView("setup")}>Connect my lab <ArrowRight size={16} /></button>
                  </div>
                ) : (
                  <div className="sc-conn">
                    <span className="sm-dot sm-dot--good" />
                    <span><strong>Connected</strong> · {HOST} sends its logs to <span className="sm-mono">{WORKSPACE}</span></span>
                    <a href="https://security.microsoft.com" target="_blank" rel="noreferrer">Open Defender <ExternalLink size={12} /></a>
                  </div>
                )}

                {embedded && (
                  <div className="sc-kc" data-tour="soc-chain" aria-label={`Kill chain: ${closed} of ${CASES.length} cases closed`}>
                    <div className="sc-kc__row"><h2>The kill chain</h2><span>{closed} of {CASES.length} cases closed</span></div>
                    <ol>
                      {CASES.map((c) => {
                        const st = caseState(c);
                        return (
                          <li key={c.n} className={`is-${st}`}>
                            <span className="sc-kc__n">{st === "closed" ? <Check size={13} strokeWidth={3} /> : st === "open" ? <c.icon size={14} /> : c.n}</span>
                            <span className="sc-kc__t">{c.stage}</span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
                {!embedded && (
                <div className="sc-chain" aria-label={`${closed} of ${CASES.length} cases closed`}>
                  <div className="sc-chain__row"><span>Kill chain</span><b>{closed} of {CASES.length} cases closed</b></div>
                  <div className="sc-chain__bar">
                    {CASES.map((c) => <i key={c.n} title={c.stage} className={c.n <= closed ? "on" : c.n === closed + 1 && (connected || preview) ? "now" : undefined} />)}
                  </div>
                </div>
                )}

                <ol className="sc-cases" data-tour="soc-cases">
                  {CASES.map((c, i) => {
                    const st = caseState(c);
                    return (
                      <li key={c.n} className={`sc-case is-${st}`} style={{ "--i": i } as CSSProperties}>
                        <span className="sc-case__node">{st === "closed" ? <Check size={16} strokeWidth={3} /> : st === "locked" ? <Lock size={14} /> : <c.icon size={17} />}</span>
                        <div className="sc-case__card">
                          <div className="sc-case__top">
                            <span className="sc-case__stage">Case {c.n} · {c.stage}</span>
                            <a className="sc-case__tactic" href={`https://attack.mitre.org/tactics/${c.tactic}/`} target="_blank" rel="noreferrer">{c.tactic} <ExternalLink size={10} /></a>
                          </div>
                          <p className="sc-case__title">{c.title}</p>
                          {st !== "locked" && <p className="sc-case__teaser">{c.teaser}</p>}
                          <div className="sc-case__foot">
                            {st === "open" && <button type="button" className="sm-btn sm-btn--prim sm-btn--sm" onClick={() => openCase(c)}>Open the case <ArrowRight size={14} /></button>}
                            {st === "open" && <span className="sc-case__meta"><span className="sm-mono">{c.incident}</span> · about 45 minutes{preview ? " · preview on sample data" : ""}</span>}
                            {st === "closed" && <span className="sc-case__meta sc-case__meta--ok"><Check size={12} strokeWidth={3} /> Closed · Verified by Range</span>}
                            {st === "locked" && <span className="sc-case__meta"><Lock size={11} /> {lockedWhy(c)}</span>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                  <li className={challengeOpen ? "sc-case sc-case--cc is-open" : "sc-case sc-case--cc is-locked"} style={{ "--i": CASES.length } as CSSProperties}>
                    <span className="sc-case__node">{challengeOpen ? <Trophy size={17} /> : <Lock size={14} />}</span>
                    <div className="sc-case__card sc-cc">
                      <p className="sc-cc__k">After the seventh case</p>
                      <p className="sc-cc__t">Solo Cases</p>
                      <p className="sc-cc__s">Cases with the guidance removed. An alert arrives and nothing else: no briefing from Noor, no steps, attacks that cross several stages, and hints that cost you. This is where you show you can work a case on your own.</p>
                      <ul className="sc-cc__tags">
                        <li>Alert only</li><li>Multi-stage attacks</li><li>Limited Coach</li><li>Ranked</li>
                      </ul>
                      {challengeOpen ? (
                        <button type="button" className="sm-btn sm-btn--sm sc-cc__go">Start a solo case <ArrowRight size={14} /></button>
                      ) : (
                        <span className="sc-case__meta"><Lock size={11} /> Unlocks when all seven cases are closed</span>
                      )}
                    </div>
                  </li>
                </ol>

                {demo && (
                  <div className="sm-actions">
                    {!connected && <button type="button" className="sm-btn sm-btn--demo" onClick={() => { setConnected(true); setSetupIdx(SETUP.length); setQueried(true); }}>Demo: skip setup</button>}
                    <button type="button" className="sm-btn sm-btn--demo" onClick={() => { setConnected(true); setClosed(CASES.length); }}>Demo: close all seven cases</button>
                    {closed > 0 && <button type="button" className="sm-btn sm-btn--demo" onClick={() => setClosed(0)}>Demo: reset progress</button>}
                  </div>
                )}
              </section>
            )}

            {view === "setup" && (
              <section>
                <p className="sm-eyebrow">One-time setup</p>
                <h1 className="sm-h">Connect your lab to Sentinel</h1>
                <p className="sm-lead">Every case in the SOC Center is investigated in your own Microsoft Sentinel workspace, fed by your own {HOST}. Range sets it up for you; you finish by confirming you can query it.</p>

                <ol className="sc-kc">
                  {SETUP.map((s, i) => {
                    const st = i < setupIdx ? "done" : setupRunning && i === setupIdx ? "run" : "wait";
                    return (
                      <li key={s.title} className={`sc-step is-${st}`}>
                        <span className="sc-step__ic">{st === "done" ? <Check size={16} strokeWidth={3} /> : st === "run" ? <Loader2 size={16} className="sm-spin" /> : <s.icon size={16} />}</span>
                        <span className="sc-step__t">
                          <strong>{s.title}</strong>
                          <span>{st === "done" ? s.done : st === "run" ? s.doing : "Range does this for you."}</span>
                        </span>
                        <span className="sc-step__by">Range</span>
                      </li>
                    );
                  })}
                  <li className={`sc-step sc-step--you is-${queried ? "done" : setupIdx >= SETUP.length ? "now" : "wait"}`}>
                    <span className="sc-step__ic">{queried ? <Check size={16} strokeWidth={3} /> : <Terminal size={16} />}</span>
                    <span className="sc-step__t">
                      <strong>Run your first query</strong>
                      {queried ? (
                        <span>Range saw your query in {WORKSPACE}. You have access.</span>
                      ) : (
                        <span>Open Defender, go to <b>Investigation &amp; response › Hunting › Advanced hunting</b>, choose <span className="sm-mono">{WORKSPACE}</span> and run the query below. Range checks your workspace query log.</span>
                      )}
                      {!queried && setupIdx >= SETUP.length && (
                        <span className="sc-step__code">
                          <code>Event | where Computer startswith &quot;{HOST}&quot; | take 10</code>
                          <a className="sm-btn sm-btn--sm" href="https://security.microsoft.com" target="_blank" rel="noreferrer"><Shield size={14} /> Open Defender <ExternalLink size={12} /></a>
                        </span>
                      )}
                    </span>
                    <span className="sc-step__by">You</span>
                  </li>
                </ol>

                {setupDone ? (
                  <div className="sm-pass sc-ready">
                    <span className="sm-seal"><Check size={28} strokeWidth={3} /></span>
                    <div><p className="sm-pass__t">Your lab is connected</p><p className="sm-pass__s">{HOST} sends its logs to {WORKSPACE}. Noor has your first case waiting.</p></div>
                  </div>
                ) : null}

                <div className="sm-actions">
                  {setupIdx === 0 && !setupRunning && <button type="button" className="sm-btn sm-btn--prim" onClick={() => setSetupRunning(true)}>Start setup</button>}
                  {setupIdx >= SETUP.length && !queried && demo && <button type="button" className="sm-btn sm-btn--demo" onClick={() => setQueried(true)}>Demo: I ran the query</button>}
                  {setupDone && (
                    <button type="button" className="sm-btn sm-btn--prim" onClick={() => { setConnected(true); setView("mission"); }}>Open Case 1 <ArrowRight size={16} /></button>
                  )}
                  {setupDone && <button type="button" className="sm-btn" onClick={() => { setConnected(true); setView("map"); }}>Back to the SOC Center</button>}
                  {!setupDone && <span className="sm-actions__note">{setupRunning ? "This takes a few minutes in production. You can leave this page; Range keeps going." : setupIdx >= SETUP.length ? "Waiting for your first query." : "Nothing to install on your side."}</span>}
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
