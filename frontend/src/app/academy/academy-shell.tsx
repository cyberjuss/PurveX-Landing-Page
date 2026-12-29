"use client";

import { useEffect, useRef, useState, ViewTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Home, Loader2, Menu, Moon, Sun, X } from "lucide-react";
import type { PhaseDef } from "@/lib/academy-content";
import { AcademyAccountProvider, AcademyGoalsProvider, AcademyProfileMenu, accountFirstName, type AcademyStudent } from "@/components/academy/academy-account";
import { hasHostedLab, HostedLabButton, startHostedLabNow } from "@/components/academy/hosted-lab-button";
import { HelpDialog } from "@/components/academy/get-help";
import { AcademyIntake } from "@/components/academy/academy-intake";
import { AcademyProgressProvider } from "@/components/academy/academy-progress";
import { clearSavedLocal, forgetLocalUnless, getSaved, openSaved, SAVED_LOADED_EVENT, updateSaved } from "@/lib/academy-saved-client";
import { AcademySidebar } from "@/components/academy/academy-sidebar";
import { DRILL_PATH } from "@/components/academy/drill-card";
import { AcademySignIn } from "@/components/academy/academy-sign-in";
import { AcademyWelcome, takeAcademyWelcome } from "@/components/academy/academy-welcome";
import { UnlockForm } from "./unlock-form";
import { AskCoachBridge, CoachProvider } from "@/components/academy/coach-context";
import { GoalsPanel } from "@/components/academy/goals-panel";
import { ProofPrompt } from "@/components/academy/proof-prompt";
import { askToShareWin, ShareWinPrompt } from "@/components/academy/share-win-prompt";
import { PurvexCoach } from "@/components/academy/purvex-coach";
import { AcademyTour } from "@/components/academy/tour";
import { ROLE_BRIEFS } from "@/lib/academy-briefs";
import { askForProofShot, PROOF_TICKETS } from "@/lib/academy-proof";
import { examLinks, roleLabel, sanitizeProfile, type RoleId, type StudentProfile } from "@/lib/academy-certs";
import {
  academyFetch,
  DEV_PREVIEW,
  downloadLinkedBuildScript,
  loadCachedProfile,
  LINKED_SCRIPT_PATH,
  READINESS_PATH,
  recordLabResult,
  RESULTS_CHANGED_EVENT,
  RESULTS_OWNER_KEY,
  RESULTS_UPDATED_EVENT,
  saveCachedProfile,
} from "@/lib/academy-client";
import { clearResults, hasReadyBadge, loadResults, missesOf, READY_BADGE_ID, REVEAL_AFTER, saveResults, scorecardHtml, summarize, type MissionResult, type Results } from "@/lib/academy-score";
import { LabSetupScreen } from "@/components/academy/lab-setup-screen";
import { confettiFrom } from "@/lib/confetti";
import { signOut } from "@/lib/portal-auth";
import { supabase } from "@/lib/supabase";

const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

type Student = AcademyStudent;

const PREVIEW_STUDENT: Student = { id: "dev-preview", email: "preview@localhost", name: "Preview" };
/** What the server says about a submitted answer. blocked: the lab does not show the change yet. */
type AnswerReply = {
  correct?: boolean;
  blocked?: boolean;
  result?: MissionResult;
  reveal?: string | null;
  feedback?: string | null;
  /** Set on a student's first finished challenge, when they have not opted in to #wins. */
  shareWin?: { challenge: string; title: string };
};

// The top bar names where you are, as the SOC Center's does: a quiet trail
// over the page's own name. The course home keeps the course's title.
const PAGE_NAMES: Record<string, string> = {
  readiness: "Readiness",
  drill: "The Desk",
  portfolio: "Portfolio",
  shift: "Shift",
  instructor: "Instructor",
};
function crumbFor(pathname: string, phases: PhaseDef[]): { kicker: string; name: string } {
  const parts = pathname.replace(/^\/range\/?/, "").split("/").filter(Boolean);
  const phase = parts[0] ? phases.find((p) => p.slug === parts[0]) : undefined;
  if (phase) {
    const entry = parts[1] ? [...phase.weeks, ...(phase.homeLabs ?? [])].find((e) => e.slug === parts[1]) : undefined;
    if (entry) return { kicker: `Range · ${phase.label} · ${phase.title}`, name: entry.title.replace(/^Home Lab\s*[—-]\s*/, "") };
    return { kicker: `Range · ${phase.label}`, name: phase.title };
  }
  if (parts[0] && PAGE_NAMES[parts[0]]) return { kicker: "Range · 101", name: PAGE_NAMES[parts[0]] };
  return { kicker: "Range · 101", name: "Think Like a SOC Analyst" };
}

export function AcademyShell({ phases, children, unlocked }: { phases: PhaseDef[]; children: React.ReactNode; unlocked: boolean }) {
  const pathname = usePathname();
  // The course sidebar is itself a "pick a phase, then a week" nav -- on the
  // course overview page, that's exactly what the phase cards in the main
  // content already are. Showing it there duplicated the one thing that
  // page does. It reappears everywhere else, once you're actually inside a
  // phase or a lesson, where it's a real jump-around tool rather than a
  // second copy of the page you're looking at.
  const isReadiness = pathname === READINESS_PATH;
  const isDrill = pathname === DRILL_PATH;
  const isHome = pathname === "/range";
  // A week's page: /range/phase-1/week-2 and the like, not the section index.
  const isLesson = /^\/range\/[^/]+\/[^/]+$/.test(pathname);
  const isPortfolio = pathname.startsWith("/range/portfolio");
  const isShift = pathname.startsWith("/range/shift");
  // A Phase 2 case in the SOC Center console: a workspace of its own, like the Shift.
  const isCaseConsole = /^\/range\/[^/]+\/[^/]+\/case$/.test(pathname);
  // Everywhere but the home page, whose own path list already is the course
  // map, the Desk and the Shift, workspaces of their own that need the
  // width, and Readiness and Portfolio, which are about the student, not the
  // course (the user's call on all five).
  const showSidebar = !isHome && !isDrill && !isShift && !isReadiness && !isPortfolio && !isCaseConsole;
  const crumb = crumbFor(pathname, phases);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  // undefined while the stored Supabase session is still being read.
  const [student, setStudent] = useState<Student | null | undefined>(
    DEV_PREVIEW ? PREVIEW_STUDENT : supabase ? undefined : null
  );
  const [hello, setHello] = useState(false);
  // The intake answers. undefined while loading, null until the student has answered.
  const [profile, setProfileState] = useState<StudentProfile | null | undefined>(undefined);
  const [editingGoals, setEditingGoals] = useState(false);
  // The mission handlers below read the profile outside React, so it is kept in a ref too, set at the same moment.
  const profileRef = useRef<StudentProfile | null>(null);
  // Whether this student may see the Discord. Class students may not. Hidden until the server says.
  const [discordOk, setDiscordOkState] = useState(false);
  const discordOkRef = useRef(false);
  const setDiscordOk = (ok: boolean) => {
    discordOkRef.current = ok;
    setDiscordOkState(ok);
  };
  const setProfile = (next: StudentProfile | null | undefined) => {
    profileRef.current = next ?? null;
    setProfileState(next);
  };

  // Height of the sticky header, published as --ax-chrome so the sidebar, the
  // lesson tab bar and the reference filter bar all park directly underneath
  // it. Measured rather than written down: the bar is a different height on a
  // phone than on a desktop, and the three separate copies of "65px" it
  // replaced were already wrong on both.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const write = () =>
      document.documentElement.style.setProperty("--ax-chrome", `${Math.round(el.getBoundingClientRect().height)}px`);
    write();
    const ro = new ResizeObserver(write);
    ro.observe(el);
    return () => ro.disconnect();
    // The header only renders past the sign-in and passcode gates, so the
    // effect has to run again once those clear and the ref is finally set.
  }, [student, unlocked]);

  useEffect(() => {
    // No client means no session to wait for. Settle on signed-out so the
    // sign-in screen can say so, rather than spinning for ever. Except in
    // local preview, where no client is the whole point: the state above
    // already seeded the stand-in student, and clearing it here put the
    // sign-in screen in front of a portal nobody can sign in to.
    if (!supabase) {
      if (!DEV_PREVIEW) setStudent(null);
      return;
    }
    const toStudent = (
      u: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined
    ): Student | null => {
      if (!u) return null;
      const meta = u.user_metadata ?? {};
      const name = [meta.full_name, meta.name, meta.given_name].find((v) => typeof v === "string" && v.trim()) as
        | string
        | undefined;
      return { id: u.id, email: u.email ?? null, name: name?.trim() ?? null };
    };
    supabase.auth.getSession().then(({ data }) => setStudent(toStudent(data.session?.user)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setStudent((prev) => {
        const next = toStudent(session?.user);
        return prev?.id === next?.id && prev?.email === next?.email && prev?.name === next?.name ? prev : next;
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Local results belong to one account. A different student on this
  // browser starts clean; then the account's saved results are pulled from
  // the server, or local results are pushed up if the server has none.
  const studentId = student?.id;
  useEffect(() => {
    if (!studentId) return;
    if (takeAcademyWelcome()) setHello(true);
  }, [studentId]);
  useEffect(() => {
    if (!studentId) return;
    try {
      const owner = window.localStorage.getItem(RESULTS_OWNER_KEY);
      if (owner && owner !== studentId) clearResults();
      forgetLocalUnless(studentId);
      window.localStorage.setItem(RESULTS_OWNER_KEY, studentId);
    } catch {}
    // Typed challenge answers and quiz picks saved to the account (academy-saved-client.ts).
    void openSaved(studentId);
    let cancelled = false;
    academyFetch("/academy/api/progress")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const server: Results = data.results || {};
        if (Object.keys(server).length > 0) {
          saveResults(server);
          window.dispatchEvent(new Event(RESULTS_CHANGED_EVENT));
        } else {
          const local = loadResults();
          if (Object.keys(local).length > 0) {
            academyFetch("/academy/api/progress", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ results: local }),
            }).catch(() => {});
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [studentId]);

  // The intake is required. The server copy wins; a local copy covers a slow or
  // failing server and is pushed back up so Coach and the drills see it too.
  // Only the server saying "no answers yet" shows the questions. A request that
  // fails (a new device, a cold start, a dropped connection) is retried, so a
  // student who already answered is never asked again over a hiccup.
  useEffect(() => {
    if (!studentId) return;
    let cancelled = false;
    let timer: number | undefined;
    const cached = loadCachedProfile(studentId);
    setProfile(cached ?? undefined);
    const attempt = (n: number) => {
      academyFetch("/academy/api/profile")
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((data: { profile?: unknown; discord?: boolean }) => {
          if (cancelled) return;
          setDiscordOk(data.discord === true);
          const server = sanitizeProfile(data.profile);
          if (server) {
            saveCachedProfile(studentId, server);
            setProfile(server);
            return;
          }
          setProfile(cached);
          if (cached) {
            academyFetch("/academy/api/profile", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ profile: cached }),
            }).catch(() => {});
          }
        })
        .catch(() => {
          if (cancelled) return;
          if (cached) {
            setProfile(cached);
            return;
          }
          // Keep waiting rather than asking: 1s, 2s, 4s, 8s, 15s. Only a server
          // that stays down for all of that falls back to the questions.
          if (n >= 5) {
            setProfile(null);
            return;
          }
          timer = window.setTimeout(() => attempt(n + 1), Math.min(15000, 1000 * 2 ** n));
        });
    };
    attempt(0);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [studentId]);

  function goalsSaved(next: StudentProfile) {
    if (studentId) saveCachedProfile(studentId, next);
    setProfile(next);
    setEditingGoals(false);
    window.scrollTo({ top: 0 });
  }

  async function handleSignOut() {
    await clearSavedLocal();
    clearResults();
    try {
      window.localStorage.removeItem(RESULTS_OWNER_KEY);
    } catch {}
    await signOut().catch(() => {});
    setStudent(null);
  }

  // Dark mode is scoped to the academy on purpose. The class-based .dark on
  // <html> leaks to the light-only marketing site, so this uses its own
  // attribute on the academy root and its own storage key.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("academy-theme");
      if (stored === "dark" || stored === "light") setTheme(stored);
      else if (window.matchMedia("(prefers-color-scheme: dark)").matches) setTheme("dark");
    } catch {}
  }, []);

  useEffect(() => {
    document.body.style.backgroundColor = theme === "dark" ? "#000000" : "";
    document.documentElement.dataset.academyTheme = theme;
    document.querySelector(".ad-hint-card")?.setAttribute("data-academy-theme", theme);
    return () => {
      document.body.style.backgroundColor = "";
      delete document.documentElement.dataset.academyTheme;
    };
  }, [theme]);

  function toggleTheme() {
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem("academy-theme", next);
      } catch {}
      return next;
    });
  }

  // Mobile course drawer: lock the page behind it and let Escape close it.
  useEffect(() => {
    if (!sidebarOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // CTF-style flag checker for challenge lessons (e.g. Operation Day One),
  // plus the copy-to-clipboard buttons on downloadable scripts. Those
  // lessons are markdown rendered through dangerouslySetInnerHTML, so a
  // <script> tag inside them would never execute -- the browser silently
  // ignores scripts inserted that way. This used to work around that with
  // a plain onclick="" attribute on each button, calling a function
  // defined here on window. That's exactly what the production CSP's
  // "script-src-attr 'none'" exists to block (inline event-handler
  // attributes are a classic XSS vector), so every onclick in that
  // markdown was silently a no-op in production while looking fine in
  // dev, where the CSP is relaxed. Delegated listeners attached here
  // achieve the same thing without any inline handler in the HTML: one
  // click/keydown listener on the document, matched by class name.
  // Attempt count and solved state still live on the mission's own
  // data-* attributes -- there's no server, so "state" is just the DOM.
  useEffect(() => {
    const updateProgress = () => {
      const bar = document.querySelector<HTMLElement>("#ad-progress-bar");
      const label = document.querySelector<HTMLElement>("#ad-progress-label");
      if (!bar || !label) return;
      const missions = document.querySelectorAll(".ad-mission");
      const solved = document.querySelectorAll(".ad-mission--solved").length;
      const total = missions.length;
      bar.style.width = total ? `${(solved / total) * 100}%` : "0%";
      const text = `${solved} / ${total} solved`;
      if (label.textContent !== text) label.textContent = text;
    };

    // Readiness score: every answer is stored by mission id, then the
    // scorecard is redrawn from what is stored.
    const renderScore = () => {
      const results = loadResults();
      const summary = summarize(results);
      // Reached Ready just now: pin it, so later course growth (new
      // challenges land in MISSION_SKILLS often) can never quietly pull this
      // student back out of a level they already earned. See READY_BADGE_ID.
      if (summary.level === "ready" && !hasReadyBadge(results)) recordLabResult(READY_BADGE_ID, true, 100);
      const el = document.querySelector<HTMLElement>("#ad-scorecard");
      if (!el) return;
      const html = scorecardHtml(summary);
      if (el.dataset.sig !== html) {
        el.innerHTML = html;
        el.dataset.sig = html;
      }
    };

    const syncProgress = (all: Results) => {
      academyFetch("/academy/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ results: all }),
      }).catch(() => {});
    };

    const recordResult = (wrap: Element, patch: Partial<MissionResult>) => {
      const id = wrap.getAttribute("data-id");
      if (!id) return;
      const all = loadResults();
      const base: MissionResult = all[id] ?? { solved: false, wrong: 0, hint: false };
      const next: MissionResult = { ...base, ...patch, at: new Date().toISOString() };
      if (next.solved || !next.flagged) delete next.flagged;
      all[id] = next;
      saveResults(all);
      syncProgress(all);
      renderScore();
      window.dispatchEvent(new Event(RESULTS_UPDATED_EVENT));
    };

    // A result the server already recorded. Kept locally so the page and the
    // score update without saving it again.
    const storeResult = (id: string, row: MissionResult) => {
      const all = loadResults();
      all[id] = row;
      saveResults(all);
      renderScore();
      window.dispatchEvent(new Event(RESULTS_UPDATED_EVENT));
    };

    // The Answer/Problem/Solution box arrives from the server once earned.
    // Missions restored on load ask for theirs in one request.
    const revealCache = new Map<string, string>();
    const wantReveal = new Set<string>();
    let revealTimer = 0;
    const fillReveal = (wrap: Element, html: string | null | undefined) => {
      const box = wrap.querySelector<HTMLElement>(".ad-flag");
      if (!box || !html || box.innerHTML.trim()) return;
      box.innerHTML = html;
      // The reveal explains the answer once. A student who is still unclear
      // why, not just what, can ask the coach to go deeper on this exact
      // ticket rather than describing it from memory in the general chat.
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ad-flag__coach";
      btn.textContent = "Ask AI to explain";
      box.appendChild(btn);
    };
    const showReveal = (wrap: Element, id: string) => {
      const cached = revealCache.get(id);
      if (cached) return fillReveal(wrap, cached);
      wantReveal.add(id);
      if (revealTimer) return;
      revealTimer = window.setTimeout(() => {
        revealTimer = 0;
        const ids = [...wantReveal];
        wantReveal.clear();
        academyFetch(`/academy/api/mission-answer?ids=${encodeURIComponent(ids.join(","))}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { reveals?: Record<string, string | null> } | null) => {
            for (const [rid, html] of Object.entries(data?.reveals ?? {})) {
              if (!html) continue;
              revealCache.set(rid, html);
              const w = document.querySelector(`.ad-mission[data-id="${CSS.escape(rid)}"]`);
              if (w) fillReveal(w, html);
            }
          })
          .catch(() => {});
      }, 50);
    };

    // Lesson content is re-rendered when you switch tabs, so a mission comes
    // back blank. Put back what was stored for it.
    const hideLine = (feedback: HTMLElement) => {
      feedback.textContent = "";
      feedback.className = "ad-guess__feedback";
      feedback.style.setProperty("display", "none", "important");
    };

    const flashMiss = (guess: HTMLElement, input: HTMLElement, feedback: HTMLElement) => {
      hideLine(feedback);
      guess.querySelector(".ad-guess__miss")?.remove();
      const mark = document.createElement("span");
      mark.className = "ad-guess__miss";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = "\u2715";
      input.after(mark);
      guess.classList.add("ad-guess--miss");
      input.classList.remove("ad-guess__input--shake");
      void input.offsetWidth;
      input.classList.add("ad-guess__input--shake");
      window.setTimeout(() => {
        guess.classList.remove("ad-guess--miss");
        mark.remove();
        input.classList.remove("ad-guess__input--shake");
      }, 720);
    };

    const placeMiss = (wrap: Element) => {
      const feedback = wrap.querySelector<HTMLElement>(".ad-guess__feedback");
      if (!feedback) return;
      const win = feedback.classList.contains("ad-guess__feedback--ok");
      feedback.style.setProperty("display", feedback.textContent || feedback.children.length ? (win ? "flex" : "block") : "none", "important");
      if (win) {
        feedback.style.removeProperty("font-size");
        feedback.style.removeProperty("font-weight");
        feedback.style.removeProperty("line-height");
        feedback.style.removeProperty("margin");
        return;
      }
      const tip = feedback.classList.contains("ad-guess__feedback--tip");
      feedback.style.setProperty("font-size", tip ? "0.8rem" : "0.68rem", "important");
      feedback.style.setProperty("font-weight", tip ? "500" : "600", "important");
      feedback.style.setProperty("line-height", "1.4", "important");
      feedback.style.setProperty("margin", "1.25rem 0 0", "important");
    };

    const flipGuess = (wrap: Element, animate: boolean) => {
      const guess = wrap.querySelector<HTMLElement>(".ad-guess");
      if (!guess) return;
      if (guess.querySelector(".ad-guess__win")) {
        guess.classList.add("ad-guess--win");
        return;
      }
      const input = guess.querySelector<HTMLInputElement>(".ad-guess__input");
      const face = document.createElement("div");
      face.className = "ad-guess__win";
      // A drawn check rather than a glyph, so a live solve can draw it in.
      face.innerHTML =
        '<span class="ad-guess__mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.25 4.25L18.5 8"/></svg></span> Answered right';
      const motion = animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // Only a solve that just happened plays the moment. A solve restored on
      // page load lands already drawn.
      if (motion) face.classList.add("ad-guess__win--live");
      let landed = false;
      const land = () => {
        if (landed) return;
        landed = true;
        if (input?.parentElement) input.replaceWith(face);
        else if (!guess.querySelector(".ad-guess__win")) guess.prepend(face);
        guess.classList.add("ad-guess--win");
      };
      if (input && motion) {
        input.classList.add("ad-guess__input--out");
        input.addEventListener("animationend", land, { once: true });
        window.setTimeout(land, 420);
      } else {
        land();
      }
    };

    const markClosed = (wrap: Element, feedback: HTMLElement, animate = false) => {
      wrap.classList.add("ad-mission--solved");
      const reveal = wrap.querySelector<HTMLElement>(".ad-flag");
      let box = wrap.querySelector<HTMLElement>(".ad-close");
      if (!box) {
        box = document.createElement("div");
        box.className = "ad-close";
        (feedback.parentElement === wrap ? feedback : reveal ?? feedback).after(box);
      }
      feedback.remove();
      wrap.querySelectorAll(".ad-win__copy").forEach((el) => el.remove());
      if (reveal && reveal.parentElement !== box) box.appendChild(reveal);
      // Which exam areas this ticket just practiced. Shown after the answer, never before.
      const missionId = wrap.getAttribute("data-id");
      const links = missionId ? examLinks({ mission: missionId }, profileRef.current) : [];
      if (links.length && !box.querySelector(".ad-close__exam")) {
        const exam = document.createElement("p");
        exam.className = "ad-close__exam";
        exam.textContent = `Exam practice: ${links.join(", ")}`;
        box.appendChild(exam);
      }
      flipGuess(wrap, animate);
    };

    const parkFeedback = (wrap: HTMLElement) => {
      placeMiss(wrap);
    };

    // A branching-decision mission (.ad-branch, no .ad-guess) grades itself
    // client-side: every path ships openly, since there is no single hidden
    // answer to protect the way a typed guess has. A reload always reopens
    // at the start node unmarked, or shows the good ending once solved --
    // there is no saved mid-tree position, which is an acceptable loss for
    // the rare reload mid-scenario.
    const restoreBranch = (wrap: HTMLElement) => {
      const branch = wrap.querySelector<HTMLElement>(".ad-branch");
      if (!branch) return;
      const id = wrap.getAttribute("data-id");
      const r = id ? loadResults()[id] : undefined;
      if (!r?.solved) return;
      wrap.classList.add("ad-mission--solved");
      branch.querySelectorAll<HTMLElement>(".ad-branch__node").forEach((n) => n.classList.remove("is-active"));
      branch.querySelector<HTMLElement>(".ad-branch__node--good")?.classList.add("is-active");
    };

    const branchChoice = (btn: HTMLButtonElement) => {
      const wrap = btn.closest<HTMLElement>(".ad-mission");
      const branch = btn.closest<HTMLElement>(".ad-branch");
      const node = btn.closest<HTMLElement>(".ad-branch__node");
      const goto = btn.dataset.goto;
      if (!wrap || !branch || !node || !goto) return;
      const target = branch.querySelector<HTMLElement>(`.ad-branch__node[data-node="${CSS.escape(goto)}"]`);
      if (!target) return;
      if (btn.dataset.best !== "true") {
        const missed = parseInt(branch.getAttribute("data-missed") || "0", 10) + 1;
        branch.setAttribute("data-missed", String(missed));
      }
      node.classList.remove("is-active");
      target.classList.add("is-active");
      target.scrollIntoView({ block: "nearest", behavior: "smooth" });
      if (!target.classList.contains("ad-branch__node--end")) return;
      if (!target.classList.contains("ad-branch__node--good")) return;
      wrap.classList.add("ad-mission--solved");
      const wrong = Math.min(3, parseInt(branch.getAttribute("data-missed") || "0", 10));
      recordResult(wrap, { solved: true, wrong });
      updateProgress();
      confettiFrom(target);
    };

    const restoreMission = (wrap: HTMLElement) => {
      wrap.setAttribute("data-restored", "1");
      restoreBranch(wrap);
      parkFeedback(wrap);
      const id = wrap.getAttribute("data-id");
      // What the student last typed here, saved to their account as they typed.
      const box = wrap.querySelector<HTMLInputElement>(".ad-guess__input");
      const draft = id ? getSaved().drafts[id] : undefined;
      if (box && draft && !box.value) box.value = draft;
      const r = id ? loadResults()[id] : undefined;
      if (!r) {
        labelHintButton(wrap, false);
        return;
      }
      wrap.setAttribute("data-attempts", String(Math.min(r.wrong, 3)));
      if (r.labOk) wrap.classList.add("ad-mission--labok");
      const input = wrap.querySelector<HTMLInputElement>(".ad-guess__input");
      const submit = wrap.querySelector<HTMLButtonElement>(".ad-guess__submit");
      const reveal = wrap.querySelector<HTMLElement>(".ad-flag");
      labelHintButton(wrap, false);
      // The answer box is shown once the ticket is solved, or after REVEAL_AFTER misses.
      const gaveUp = !r.solved && missesOf(r) >= REVEAL_AFTER;
      if (id && (r.solved || gaveUp)) showReveal(wrap, id);
      if (gaveUp) reveal?.classList.add("ad-flag--shown");
      if (r.solved) {
        if (input) input.disabled = true;
        if (submit) submit.disabled = true;
        reveal?.classList.add("ad-flag--shown");
        const feedback = wrap.querySelector<HTMLElement>(".ad-guess__feedback");
        if (feedback) markClosed(wrap, feedback);
        else wrap.classList.add("ad-mission--solved");
      }
    };

    // Every challenge needs the student's lab connected and live, and some
    // tickets need a real change in it. Ask the server. A failed request
    // never uses an attempt.
    const labGate = async (
      id: string
    ): Promise<{
      gated: boolean;
      passed?: boolean;
      noLab?: boolean;
      stale?: boolean;
      noTicketObjects?: boolean;
      results?: { label: string; ok: boolean }[];
      syncedAgo?: string;
    } | null> => {
      try {
        const res = await academyFetch("/academy/api/mission-check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
          signal: AbortSignal.timeout(8000),
        });
        return res.ok ? await res.json() : null;
      } catch {
        return null;
      }
    };

    // A hosted student's lab is off: say so, with a button that starts it.
    /**
     * A miss that cost nothing: one sentence, and the reassurance on its own.
     *
     * Every one of these carried "This does not use an attempt" inside the
     * sentence, so a line read in a glance ran to three. It is the same
     * sentence every time, which is exactly the kind of thing that belongs
     * beside the message rather than inside it.
     */
    const missNote = (feedback: HTMLElement, text: string) => {
      feedback.textContent = "";
      feedback.className = "ad-guess__feedback ad-guess__feedback--err";
      feedback.append(text + " · ");
      const note = document.createElement("span");
      note.className = "ad-guess__free";
      note.textContent = "No attempt used";
      feedback.appendChild(note);
    };

    const labOffNote = (feedback: HTMLElement, text: string) => {
      feedback.textContent = `${text} · `;
      feedback.className = "ad-guess__feedback ad-guess__feedback--err";
      const start = document.createElement("button");
      start.type = "button";
      start.className = "ad-labstart";
      start.textContent = "Start my lab";
      start.addEventListener("click", () => {
        start.disabled = true;
        start.textContent = "Starting";
        void startHostedLabNow();
      });
      feedback.appendChild(start);
    };

    // The server checks the answer and records the result. Format does not
    // matter: case, spaces, dots and the gtf{} wrapper are all ignored there.
    const sendAnswer = async (id: string, guess: string): Promise<AnswerReply | null> => {
      try {
        const res = await academyFetch("/academy/api/mission-answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, guess }),
          signal: AbortSignal.timeout(10000),
        });
        return res.ok ? await res.json() : null;
      } catch {
        return null;
      }
    };

    const checkFlag = async (btn: HTMLButtonElement) => {
      const wrap = btn.closest(".ad-mission");
      if (!wrap) return;
      const input = wrap.querySelector<HTMLInputElement>(".ad-guess__input");
      const feedback = wrap.querySelector<HTMLElement>(".ad-guess__feedback");
      const reveal = wrap.querySelector<HTMLElement>(".ad-flag");
      if (!input || !feedback || !reveal) return;
      const guess = input.value.trim();

      if (!guess) {
        const row = wrap.querySelector<HTMLElement>(".ad-guess");
        if (row) flashMiss(row, input, feedback);
        else hideLine(feedback);
        input.focus();
        return;
      }

      const missionId = wrap.getAttribute("data-id") || "";
      // Busy, not broken. Checking a lab asks the pod for a fresh snapshot
      // and waits for the change to appear in it, which can run to the best
      // part of a minute. A greyed-out button is what a dead one looks like
      // too, so it says what it is doing and spins while it does it.
      const label = btn.textContent;
      btn.disabled = true;
      btn.classList.add("ad-guess__submit--busy");
      btn.textContent = "Checking";
      feedback.textContent = "Checking your lab…";
      feedback.className = "ad-guess__feedback";
      let gate: Awaited<ReturnType<typeof labGate>> = null;
      let reply: AnswerReply | null = null;
      try {
        gate = await labGate(missionId);
        // Give a lab that is waking up 20 seconds to report, and a live lab 45
        // seconds to show the change, before asking the student to try again.
        const waitStart = Date.now();
        while (gate && !gate.noLab && !gate.noTicketObjects && !gate.passed && Date.now() - waitStart < (gate.stale ? 20000 : 45000)) {
          const pause = gate.stale ? 2000 : 400;
          feedback.textContent = gate.stale ? "Waiting for your lab to connect…" : "Waiting for your lab to show the change…";
          await new Promise((resolve) => setTimeout(resolve, pause));
          gate = await labGate(missionId);
        }
        if (!gate) {
          missNote(feedback, "Could not check your lab · Submit again");
          placeMiss(wrap);
          return;
        }
        if ((gate.noLab || gate.stale) && hasHostedLab()) {
          labOffNote(feedback, "Lab is offline");
          placeMiss(wrap);
          return;
        }
        if (gate.noLab) {
          missNote(feedback, "No lab has reported yet · Run Build-Environment.ps1 as Administrator");
          placeMiss(wrap);
          return;
        }
        if (gate.stale) {
          missNote(
            feedback,
            `Your lab is not live${gate.syncedAgo ? ` (it last reported ${gate.syncedAgo})` : ""}, so turn the domain controller on and wait for the lab light to go green.`
          );
          placeMiss(wrap);
          return;
        }
        if (gate.noTicketObjects) {
          missNote(
            feedback,
            hasHostedLab()
              ? "Adding this ticket's objects to your lab · Give it half a minute"
              : "This ticket's objects are not in your lab · Run Build-Environment.ps1 again"
          );
          placeMiss(wrap);
          return;
        }
        if (!gate.passed) {
          const missing = (gate.results ?? []).filter((r) => !r.ok).map((r) => r.label).join("; ");
          // The checks already name what is missing, so the sentence does not
          // also have to say "make the change and submit again" -- that is the
          // only thing left to do.
          missNote(feedback, missing ? `Not in your lab yet · ${missing}` : "Your lab does not show this change yet");
          placeMiss(wrap);
          return;
        }
        if (gate.gated) wrap.classList.add("ad-mission--labok");
        feedback.textContent = "Checking your answer…";
        reply = await sendAnswer(missionId, guess);
        if (!reply || reply.blocked) {
          missNote(
            feedback,
            reply?.blocked ? "Your lab does not show this change yet" : "Could not check your answer · Submit again"
          );
          placeMiss(wrap);
          return;
        }
      } finally {
        btn.disabled = false;
        btn.classList.remove("ad-guess__submit--busy");
        if (label !== null) btn.textContent = label;
      }

      if (reply.result) storeResult(missionId, reply.result);
      if (reply.reveal) {
        revealCache.set(missionId, reply.reveal);
        fillReveal(wrap, reply.reveal);
      }
      if (reply.correct) {
        reveal.classList.add("ad-flag--shown");
        confettiFrom(wrap.querySelector(".ad-guess") ?? wrap);
        markClosed(wrap, feedback, true);
        input.disabled = true;
        btn.disabled = true;
        updateProgress();
        // A ticket the lab confirmed can go on the Proof Profile with a screenshot.
        const ticket = PROOF_TICKETS[missionId];
        if (ticket && (reply.result?.labOk || wrap.classList.contains("ad-mission--labok"))) askForProofShot(ticket.job, ticket.label);
        // Their first whole challenge: offer to share it in the Discord's #wins.
        // A moment late, so the screenshot prompt (which loads before it opens)
        // goes first, and this one waits for it to close.
        const shareWin = reply.shareWin;
        if (shareWin) setTimeout(() => askToShareWin(shareWin), 1500);
        return;
      }

      const attempts = reply.result?.wrong ?? parseInt(wrap.getAttribute("data-attempts") || "0", 10) + 1;
      wrap.setAttribute("data-attempts", String(attempts));
      labelHintButton(wrap, wrap.querySelector(".ad-hint__text")?.classList.contains("ad-hint__text--shown") ?? false);
      const row = wrap.querySelector<HTMLElement>(".ad-guess");
      if (row) flashMiss(row, input, feedback);
      else hideLine(feedback);
      // After REVEAL_AFTER misses the server sends the answer: show it, and say
      // so plainly. Entering it still closes the ticket, for no points.
      if (reply.reveal) {
        reveal.classList.add("ad-flag--shown");
        showTip(wrap, feedback, `Here is the answer after ${REVEAL_AFTER} tries · Enter it to close the ticket`);
      } else if (reply.feedback) showTip(wrap, feedback, reply.feedback);
      wrap.setAttribute("data-last-guess", input.value.trim().slice(0, 120));
    };

    const showTip = (wrap: Element, feedback: HTMLElement, text: string) => {
      feedback.textContent = "";
      const lead = document.createElement("strong");
      lead.textContent = "Not quite";
      feedback.append(lead, text);
      feedback.className = "ad-guess__feedback ad-guess__feedback--tip";
      feedback.setAttribute("role", "status");
      placeMiss(wrap);
    };

    // Hints are always available. A student who is stuck should be able to read
    // the hint whenever rather than having to spend two wrong tries first.
    // Opening one still records hint-used, so it carries its scoring cost.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const hintUnlocked = (_wrap: Element) => true;

    let openHintId: string | null = null;

    const hintTop = () => {
      const header = document.querySelector(".academy-bg > header");
      return header instanceof HTMLElement ? Math.round(header.getBoundingClientRect().bottom) : 64;
    };

    const missionById = (id: string | null) =>
      id ? document.querySelector<HTMLElement>(`.ad-mission[data-id="${CSS.escape(id)}"]`) : null;

    const academyTheme = () =>
      document.querySelector(".academy-bg")?.getAttribute("data-academy-theme") ||
      document.documentElement.dataset.academyTheme ||
      "light";

    const ensureHintCard = () => {
      let root = document.querySelector<HTMLElement>(".ad-hint-card");
      if (root) {
        root.dataset.academyTheme = academyTheme();
        return root;
      }
      root = document.createElement("div");
      root.className = "ad-hint-card";
      root.dataset.open = "false";
      root.dataset.academyTheme = academyTheme();
      root.innerHTML =
        '<button type="button" class="ad-hint-card__scrim" aria-label="Close hint"></button>' +
        '<aside class="ad-hint-card__panel" role="dialog" aria-label="Hint">' +
        '<div class="ad-hint-card__head"><span>Hint</span><button type="button" class="ad-hint-card__close">Close</button></div>' +
        '<p class="ad-hint-card__kicker"></p>' +
        '<div class="ad-hint-card__body"></div>' +
        // A hint says the same thing to everybody. Somebody still stuck after
        // reading it needs to ask about their own lab, and the way out was to
        // close this, find the coach and describe where they were from memory.
        '<div class="ad-hint-card__foot">' +
        '<button type="button" class="ad-hint-card__coach">Still stuck? Ask Coach</button>' +
        // The community, when there is one: other students in #ticket-help.
        (DISCORD_URL ? `<a class="ad-hint-card__discord" href="${DISCORD_URL.replace(/"/g, "&quot;")}" target="_blank" rel="noreferrer">Or ask in the Discord's #ticket-help</a>` : "") +
        "</div>" +
        "</aside>";
      document.body.appendChild(root);
      return root;
    };

    const labelHintButton = (wrap: Element, open: boolean) => {
      const btn = wrap.querySelector<HTMLButtonElement>(".ad-hint__btn");
      if (!btn) return;
      const unlocked = hintUnlocked(wrap);
      btn.disabled = !unlocked;
      btn.setAttribute("aria-expanded", unlocked && open ? "true" : "false");
      btn.textContent = !unlocked ? "Hint locked" : open ? "Hide hint" : "Hint";
    };

    // "Ask AI to explain" used to fire one fixed prompt and open the coach.
    // Instead it opens a small chooser: a few angles on this exact ticket, plus
    // a box to ask the student's own question. Every choice carries the ticket's
    // context (title, task, what was revealed) so the coach stays grounded.
    const COACH_ANGLES: { key: string; label: string; ask: string }[] = [
      { key: "why", label: "Why is this the answer?", ask: "Explain why this is the answer -- the reasoning, not just the result, with a concrete example if it helps." },
      { key: "spot", label: "How would I spot it on the job?", ask: "How would I spot this kind of thing on the job -- which logs, tools or signs would give it away?" },
      { key: "fix", label: "What do I do about it?", ask: "What should I actually do about this, step by step, and why does each step matter?" },
      { key: "impact", label: "Why does it matter?", ask: "What could an attacker do with this, and why does it matter to the business?" },
    ];
    const coachContext = (card: HTMLElement) => {
      const title = card.dataset.title || "this ticket";
      const task = card.dataset.task ? ` The task: "${card.dataset.task}".` : "";
      const reveal = card.dataset.reveal ? ` What was revealed: "${card.dataset.reveal}".` : "";
      return { title, tail: ` Context -- case "${title}".${task}${reveal}` };
    };
    const askCoach = (question: string) => {
      window.dispatchEvent(new CustomEvent("academy:ask-coach", { detail: { question } }));
    };
    const ensureCoachCard = () => {
      let root = document.querySelector<HTMLElement>(".ad-coach-card");
      if (root) {
        root.dataset.academyTheme = academyTheme();
        return root;
      }
      root = document.createElement("div");
      root.className = "ad-hint-card ad-coach-card";
      root.dataset.open = "false";
      root.dataset.academyTheme = academyTheme();
      root.innerHTML =
        '<button type="button" class="ad-hint-card__scrim ad-coach-card__scrim" aria-label="Close"></button>' +
        '<aside class="ad-hint-card__panel" role="dialog" aria-label="Ask AI about this ticket">' +
        '<div class="ad-hint-card__head"><span>Ask AI about this ticket</span><button type="button" class="ad-hint-card__close ad-coach-card__close">Close</button></div>' +
        '<p class="ad-hint-card__kicker ad-coach-card__title"></p>' +
        '<div class="ad-coach-card__opts">' +
        COACH_ANGLES.map((a) => `<button type="button" class="ad-coach-card__opt" data-angle="${a.key}">${a.label}</button>`).join("") +
        "</div>" +
        '<div class="ad-coach-card__ask">' +
        '<textarea class="ad-coach-card__input" rows="2" placeholder="Or ask your own about this incident…"></textarea>' +
        '<button type="button" class="ad-coach-card__send" aria-label="Ask" title="Ask">↑</button>' +
        "</div>" +
        "</aside>";
      document.body.appendChild(root);
      const input = root.querySelector<HTMLTextAreaElement>(".ad-coach-card__input");
      input?.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          root!.querySelector<HTMLButtonElement>(".ad-coach-card__send")?.click();
        }
      });
      return root;
    };
    const closeCoachCard = () => {
      document.querySelector(".ad-coach-card")?.setAttribute("data-open", "false");
    };
    const openCoachCard = (wrap: Element) => {
      const title = wrap.querySelector("h4")?.textContent?.trim() || "this ticket";
      const task = [...wrap.querySelectorAll(":scope > p")].find((p) => /^Task:/.test(p.textContent?.trim() || ""));
      const taskText = task?.textContent?.replace(/^Task:\s*/, "").replace(/\s+/g, " ").trim() || "";
      const reveal = wrap.querySelector<HTMLElement>(".ad-flag")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 600) || "";
      const root = ensureCoachCard();
      root.style.setProperty("--ad-hint-top", `${hintTop()}px`);
      root.dataset.title = title;
      root.dataset.task = taskText;
      root.dataset.reveal = reveal;
      const titleEl = root.querySelector(".ad-coach-card__title");
      if (titleEl) titleEl.textContent = title;
      const input = root.querySelector<HTMLTextAreaElement>(".ad-coach-card__input");
      if (input) input.value = "";
      root.dataset.open = "true";
      window.setTimeout(() => input?.focus(), 60);
    };

    const closeHintCard = () => {
      document.querySelector(".ad-hint-card")?.setAttribute("data-open", "false");
      const wrap = missionById(openHintId);
      openHintId = null;
      if (wrap) labelHintButton(wrap, false);
    };

    const openHintCard = (wrap: Element) => {
      const id = wrap.getAttribute("data-id");
      if (openHintId && openHintId !== id) {
        const prev = missionById(openHintId);
        if (prev) labelHintButton(prev, false);
      }
      const src = wrap.querySelector<HTMLElement>(".ad-hint__text");
      const root = ensureHintCard();
      root.style.setProperty("--ad-hint-top", `${hintTop()}px`);
      const kicker = root.querySelector(".ad-hint-card__kicker");
      const body = root.querySelector(".ad-hint-card__body");
      if (kicker) kicker.textContent = wrap.querySelector("h4")?.textContent?.trim() || "Hint";
      if (body) {
        body.innerHTML = src?.innerHTML ?? "";
        wireCommandCopy(body);
        wireBlockCopy(body);
      }
      root.querySelector(".ad-hint-card__discord")?.toggleAttribute("hidden", !discordOkRef.current);
      root.dataset.open = "true";
      // The coach button needs the ticket's name, and the card outlives the
      // element it was opened from.
      root.dataset.mission = wrap.querySelector("h4")?.textContent?.trim() || "";
      const task = [...wrap.querySelectorAll(":scope > p")].find((p) => /^Task:/.test(p.textContent?.trim() || ""));
      root.dataset.task = task?.textContent?.replace(/^Task:\s*/, "").replace(/\s+/g, " ").trim() || "";
      // What the student last got wrong, so Coach can aim its nudge at the
      // mistake. A letter on a multiple-choice ticket is sent with the
      // option it stands for, since "B" alone means nothing to Coach. A
      // solved ticket has no mistake left to talk about.
      const choice = /type its letter/i.test(root.dataset.task);
      const attempts = parseInt(wrap.getAttribute("data-attempts") || "0", 10);
      const typed = wrap.querySelector<HTMLInputElement>(".ad-guess__input")?.value.trim() || "";
      const last = wrap.classList.contains("ad-mission--solved") ? "" : wrap.getAttribute("data-last-guess") || (attempts > 0 ? typed : "");
      let said = last;
      if (choice && /^[a-z]$/i.test(last)) {
        const letter = [...wrap.querySelectorAll(":scope > p strong")].find((b) => b.textContent?.trim() === last.toUpperCase());
        let text = "";
        for (let n = letter?.nextSibling; n && n.nodeName !== "BR"; n = n.nextSibling) text += n.textContent ?? "";
        said = text.trim() ? `${last.toUpperCase()}, "${text.replace(/\s+/g, " ").trim()}"` : last.toUpperCase();
      }
      root.dataset.guess = said;
      root.dataset.choice = choice ? "1" : "";
      // "Type its letter" tells Coach nothing. For a choice, send the
      // situation and its options instead, which is what it needs to reason.
      if (choice) {
        const scene = wrap.querySelector(":scope > h4 ~ p");
        // Line breaks separate the sender and each option, so keep them as gaps.
        const text = scene ? [...scene.childNodes].map((n) => (n.nodeName === "BR" ? " / " : n.textContent ?? "")).join("") : "";
        root.dataset.task = text.replace(/\s+/g, " ").trim().slice(0, 900) || root.dataset.task;
      }
      openHintId = id;
      labelHintButton(wrap, true);
    };

    // The hint slides in as a card from the right. Toggle closes it. Opening
    // once still records hint-used.
    const toggleHint = (btn: HTMLButtonElement) => {
      const wrap = btn.closest(".ad-mission");
      const id = wrap?.getAttribute("data-id");
      if (!wrap || !id || !hintUnlocked(wrap)) return;
      if (openHintId === id) {
        closeHintCard();
        return;
      }
      // Opening the hint after a solve costs nothing: those points are earned.
      if (!loadResults()[id]?.solved) recordResult(wrap, { hint: true });
      openHintCard(wrap);
    };

    const isCommandLine = (text: string) => {
      const t = text.trim();
      if (t.length > 40) return true;
      if (/[|]/.test(t)) return true;
      return /^(Get|Set|New|Remove|Add|Enable|Disable|Search|Unlock|Move)-/i.test(t);
    };

    const COPY_ICON =
      `<svg class="ad-cmd__i" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
      `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    const TICK_ICON =
      `<svg class="ad-cmd__i ad-cmd__i--done" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
      `<path d="M20 6 9 17l-5-5"/></svg>`;

    const wireCommandCopy = (root: Element) => {
      root.querySelectorAll("p, li").forEach((el) => {
        const code = el.querySelector(":scope > code");
        if (!code) return;
        const onlyCode = [...el.childNodes].every(
          (n) => n === code || (n.nodeType === Node.TEXT_NODE && !n.textContent?.trim()),
        );
        if (!onlyCode && !el.classList.contains("ad-cmd")) return;
        if (!el.classList.contains("ad-cmd") && !isCommandLine(code.textContent || "")) return;
        el.classList.add("ad-cmd");
        if (el.querySelector(".ad-cmd__copy")) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ad-cmd__copy";
        // An icon, not the word. The word needed four and a half rems held
        // clear of a command that is already long enough to wrap, and it was
        // the biggest thing in the box.
        btn.setAttribute("aria-label", "Copy command");
        btn.innerHTML = COPY_ICON + TICK_ICON;
        el.appendChild(btn);
      });
    };

    // Fenced blocks are the other half of this. A URL to open, a script to
    // paste, a filter to type: half of what a lab hands a student arrives in
    // one of these, and only the single-line form could be copied.
    const wireBlockCopy = (root: Element) => {
      root.querySelectorAll("pre").forEach((pre) => {
        if (!pre.querySelector("code") || pre.querySelector(".ad-cmd__copy")) return;
        pre.classList.add("ad-pre");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ad-cmd__copy";
        // The same icon as a command: the word did not fit the square and
        // spilled out of it.
        btn.setAttribute("aria-label", "Copy code");
        btn.innerHTML = COPY_ICON + TICK_ICON;
        pre.appendChild(btn);
      });
    };

    const copyCode = (btn: HTMLButtonElement) => {
      const code =
        btn.closest(".ad-code")?.querySelector("code")?.innerText ||
        btn.closest(".ad-pre")?.querySelector("code")?.innerText ||
        btn.closest(".ad-cmd")?.querySelector("code")?.innerText;
      if (!code) return;
      navigator.clipboard.writeText(code);
      // The command button says it with a tick; the block buttons still have
      // room for the word.
      if (btn.classList.contains("ad-cmd__copy")) {
        btn.classList.add("is-copied");
        const label = btn.getAttribute("aria-label") || "Copy command";
        btn.setAttribute("aria-label", "Copied");
        setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.setAttribute("aria-label", label);
        }, 1500);
        return;
      }
      const original = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => {
        btn.textContent = original || "Copy";
      }, 1500);
    };

    // Screenshots open full size in a modal dialog. The dialog handles
    // Escape and focus on its own; any click inside it closes it.
    const ZOOM_IMG =
      ".academy-prose .ad-shot img, .academy-prose .ad-trouble__img, .academy-prose .ax-figure img, .academy-prose .ax-gallery img";

    const wireZoom = (root: Element) => {
      root
        .querySelectorAll<HTMLImageElement>(".ad-shot img, .ad-trouble__img, .ax-figure img, .ax-gallery img")
        .forEach((img) => {
          if (img.dataset.zoom) return;
          img.dataset.zoom = "1";
          img.tabIndex = 0;
          img.setAttribute("role", "button");
          const kind = img.closest(".ax-figure, .ax-gallery") ? "image" : "screenshot";
          img.setAttribute("aria-label", `Expand ${kind}: ${img.alt}`);
        });
    };

    const makeButton = (className: string, label: string, text: string) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = className;
      btn.setAttribute("aria-label", label);
      btn.textContent = text;
      return btn;
    };

    // Screenshots from one step sit in an .ad-shots row. The row scrolls
    // sideways (swipe, trackpad, or the arrow buttons) when it overflows.
    const wireGallery = (root: Element) => {
      root.querySelectorAll<HTMLElement>(".ad-shots:not([data-wired])").forEach((row) => {
        row.dataset.wired = "1";
        const shots = row.querySelectorAll(".ad-shot");
        const nav = document.createElement("div");
        nav.className = "ad-shots__nav";
        const prev = makeButton("ad-shots__btn", "Previous screenshot", "‹");
        const next = makeButton("ad-shots__btn", "Next screenshot", "›");
        const count = document.createElement("span");
        count.className = "ad-shots__count";
        nav.append(prev, count, next);
        row.after(nav);
        const step = () => (shots[0] as HTMLElement | undefined)?.offsetWidth ?? row.clientWidth;
        const update = () => {
          const overflow = row.scrollWidth > row.clientWidth + 4;
          nav.hidden = !overflow;
          if (!overflow) return;
          const i = Math.min(shots.length - 1, Math.round(row.scrollLeft / (step() + 14)));
          count.textContent = `${i + 1} / ${shots.length}`;
          prev.disabled = row.scrollLeft <= 2;
          next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
        };
        prev.addEventListener("click", () => row.scrollBy({ left: -(step() + 14), behavior: "smooth" }));
        next.addEventListener("click", () => row.scrollBy({ left: step() + 14, behavior: "smooth" }));
        row.addEventListener("scroll", update, { passive: true });
        new ResizeObserver(update).observe(row);
        update();
      });
    };

    // Opens the clicked screenshot. Inside a gallery row, arrows, the
    // arrow keys, and a swipe move through the rest of that step.
    const openZoom = (img: HTMLImageElement) => {
      // A screenshot step (.ad-shots) and an exhibit gallery (.ax-gallery) are
      // both sets you can arrow through; a lone .ax-figure opens on its own.
      const row = img.closest(".ad-shots, .ax-gallery");
      const inGallery = row?.classList.contains("ax-gallery");
      const set = row
        ? [...row.querySelectorAll<HTMLImageElement>(inGallery ? "figure img" : ".ad-shot img")]
        : [img];
      let index = Math.max(0, set.indexOf(img));

      const dialog = document.createElement("dialog");
      dialog.className = "ad-zoom";
      const close = makeButton("ad-zoom__close", "Close", "×");
      const big = document.createElement("img");
      const cap = document.createElement("p");
      cap.className = "ad-zoom__cap";
      dialog.append(close, big, cap);

      // An exhibit caption carries its credit in a .cred chip. Keep the
      // sentence and the credit apart rather than letting textContent run
      // them together; a plain screenshot caption has neither and falls back
      // to its text.
      const captionFor = (shot: HTMLImageElement) => {
        const fig = shot.closest("figure")?.querySelector("figcaption");
        if (!fig) return "";
        const cred = fig.querySelector(".cred")?.textContent?.trim();
        if (cred) {
          const main = [...fig.childNodes]
            .filter((n) => !(n instanceof HTMLElement && n.classList.contains("cred")))
            .map((n) => n.textContent ?? "")
            .join("")
            .trim();
          return main ? `${main}  ·  ${cred}` : cred;
        }
        return fig.textContent?.trim() ?? "";
      };

      const show = (i: number) => {
        index = (i + set.length) % set.length;
        const shot = set[index];
        big.src = shot.currentSrc || shot.src;
        big.alt = shot.alt;
        dialog.setAttribute("aria-label", shot.alt || "Image");
        const caption = captionFor(shot);
        cap.textContent = set.length > 1 ? `${index + 1} / ${set.length}  ·  ${caption}` : caption;
        cap.hidden = !cap.textContent;
      };

      if (set.length > 1) {
        const prev = makeButton("ad-zoom__arrow ad-zoom__arrow--prev", "Previous screenshot", "‹");
        const next = makeButton("ad-zoom__arrow ad-zoom__arrow--next", "Next screenshot", "›");
        prev.addEventListener("click", (e) => { e.stopPropagation(); show(index - 1); });
        next.addEventListener("click", (e) => { e.stopPropagation(); show(index + 1); });
        dialog.append(prev, next);
        dialog.addEventListener("keydown", (e) => {
          if (e.key === "ArrowLeft") show(index - 1);
          else if (e.key === "ArrowRight") show(index + 1);
        });
        let startX: number | null = null;
        dialog.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
        dialog.addEventListener("touchend", (e) => {
          if (startX === null) return;
          const dx = e.changedTouches[0].clientX - startX;
          startX = null;
          if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
        });
      }

      show(index);
      dialog.addEventListener("click", () => dialog.close());
      dialog.addEventListener("close", () => {
        dialog.remove();
        set[index].focus();
      });
      document.body.append(dialog);
      dialog.showModal();
    };

    // The brief for one intake role, in the same markup as the lesson's own.
    const roleBrief = (role: RoleId) => {
      const b = ROLE_BRIEFS[role];
      const el = (tag: string, className?: string, text?: string) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
      };
      const out = el("div", "ad-goals");
      const head = el("div", "ad-goals__head");
      head.append(el("span", "ad-goals__role", roleLabel(role)), el("span", "ad-goals__scope", "purvexfinancial.local"));
      const checks = el("ol", "ad-goals__checks");
      b.checks.forEach((c) => checks.append(el("li", undefined, c)));
      const goal = el("p", "ad-goals__goal");
      goal.append(el("span", "ad-goals__label", "The goal"), `${b.goal[0]} `, el("strong", undefined, b.goal[1]), ".");
      out.append(head, el("p", "ad-goals__lede", b.lede), checks, goal);
      return out;
    };

    // Slides the Analyst Brief in from the right, like the Coach. It is
    // written for the role the student picked at intake; with no role on
    // file it falls back to the lesson's own general brief.
    const openBrief = (trigger: HTMLElement) => {
      const brief = trigger.closest(".academy-prose")?.querySelector(".ad-goals");
      if (!brief || document.querySelector(".ad-drawer-root")) return;
      const root = document.querySelector(".academy-bg");
      const header = root?.querySelector("header");
      const roles = profileRef.current?.roles ?? [];
      const title = roles.length ? ROLE_BRIEFS[roles[0]].title : brief.querySelector(".ad-goals__kicker")?.textContent || "Brief";

      const wrap = document.createElement("div");
      wrap.className = "ad-drawer-root";
      wrap.dataset.academyTheme = root?.getAttribute("data-academy-theme") === "dark" ? "dark" : "light";
      wrap.style.setProperty("--dr-top", `${header ? Math.round(header.getBoundingClientRect().bottom) : 0}px`);
      const backdrop = document.createElement("div");
      backdrop.className = "ad-drawer__backdrop";
      const panel = document.createElement("aside");
      panel.className = "ad-drawer";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-label", title);
      const head = document.createElement("div");
      head.className = "ad-drawer__head";
      const heading = document.createElement("span");
      heading.className = "ad-drawer__title";
      heading.textContent = title;
      const close = makeButton("ad-drawer__close", "Close", "×");
      head.append(heading, close);
      const body = document.createElement("div");
      body.className = "ad-drawer__body";
      if (roles.length > 1) {
        // Two roles picked: a switch between their briefs.
        const tabs = document.createElement("div");
        tabs.className = "ad-drawer__roles";
        tabs.setAttribute("role", "tablist");
        const show = (i: number) => {
          heading.textContent = ROLE_BRIEFS[roles[i]].title;
          panel.setAttribute("aria-label", heading.textContent);
          tabs.querySelectorAll("button").forEach((t, j) => t.setAttribute("aria-selected", String(i === j)));
          body.querySelector(".ad-goals")?.remove();
          body.append(roleBrief(roles[i]));
        };
        roles.forEach((role, i) => {
          const tab = makeButton("ad-drawer__role", roleLabel(role), ROLE_BRIEFS[role].title.replace(/ Brief$/, ""));
          tab.setAttribute("role", "tab");
          tab.addEventListener("click", () => show(i));
          tabs.append(tab);
        });
        body.append(tabs);
        show(0);
      } else if (roles.length === 1) {
        body.append(roleBrief(roles[0]));
      } else {
        const copy = brief.cloneNode(true) as HTMLElement;
        copy.hidden = false;
        body.append(copy);
      }
      panel.append(head, body);
      wrap.append(backdrop, panel);

      // Lock scrolling on <html> only. Hiding overflow on <body> as well
      // makes it a scroll box, and the sticky header scrolls out of view.
      const prevHtml = document.documentElement.style.overflow;
      const shut = () => {
        wrap.remove();
        document.documentElement.style.overflow = prevHtml;
        document.removeEventListener("keydown", onKey, true);
        trigger.focus();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") { e.stopPropagation(); shut(); }
      };
      close.addEventListener("click", shut);
      backdrop.addEventListener("click", shut);
      document.addEventListener("keydown", onKey, true);
      document.documentElement.style.overflow = "hidden";
      document.body.append(wrap);
      close.focus();
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(".ad-zoom")) return;
      const briefBtn = target.closest<HTMLElement>(".ad-goals-open");
      if (briefBtn) return openBrief(briefBtn);
      const shot = target.closest<HTMLImageElement>(ZOOM_IMG);
      if (shot) return openZoom(shot);
      const scriptLink = target.closest<HTMLAnchorElement>("a[href]");
      if (scriptLink && new URL(scriptLink.href).pathname === LINKED_SCRIPT_PATH) {
        e.preventDefault();
        // Never fall back to the plain file: an unlinked copy builds the lab but never reports it.
        downloadLinkedBuildScript().then(
          () => scriptLink.parentElement?.querySelector(".ad-linkerr")?.remove(),
          (err: unknown) => {
            let note = scriptLink.parentElement?.querySelector<HTMLElement>(".ad-linkerr");
            if (!note) {
              note = document.createElement("span");
              note.className = "ad-linkerr";
              note.style.cssText = "display:block;margin-top:6px;color:#d92d20;font-size:.85rem";
              scriptLink.insertAdjacentElement("afterend", note);
            }
            const why = err instanceof Error && err.message ? err.message : "Could not link the script to your account";
            note.textContent = `${why} Sign in again, then use this link once more. A plain copy will not report your lab.`;
          },
        );
        return;
      }
      const submitBtn = target.closest<HTMLButtonElement>(".ad-guess__submit");
      if (submitBtn) return checkFlag(submitBtn);
      const branchBtn = target.closest<HTMLButtonElement>(".ad-branch__choice");
      if (branchBtn) return branchChoice(branchBtn);
      if (target.closest(".ad-score__reset")) {
        clearResults();
        // A reset starts every challenge over, so its boxes start empty too.
        updateSaved({ drafts: Object.fromEntries(Object.keys(getSaved().drafts).map((k) => [k, null])) });
        academyFetch("/academy/api/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ results: {}, reset: "all" }),
        })
          .catch(() => {})
          .finally(() => window.location.reload());
        return;
      }
      if (target.closest(".ad-hint-card__coach")) {
        // The shell renders CoachProvider rather than living inside it, so it
        // cannot call the coach directly. AskCoachBridge is listening.
        const card = document.querySelector<HTMLElement>(".ad-hint-card");
        const title = card?.dataset.mission || "this ticket";
        const task = card?.dataset.task ? ` ${card.dataset.choice === "1" ? "The situation and options" : "The task"}: "${card.dataset.task}"` : "";
        const said = card?.dataset.guess || "";
        const choice = card?.dataset.choice === "1";
        const tried = said ? ` I answered ${choice ? said : `"${said}"`} and it was wrong.` : "";
        // A judgement question has no tool to teach, so it gets reasoning
        // instead. Either way, the answer itself stays with the student.
        const ask = choice
          ? `${tried ? " Help me see what's wrong with that choice." : ""} Walk me through how to reason about this kind of decision on the job, without telling me which option is right.`
          : `${tried ? " Help me see where I went wrong." : ""} Explain which tool to use and the general steps for this kind of job, and why each one matters, without telling me the answer.`;
        closeHintCard();
        window.dispatchEvent(
          new CustomEvent("academy:ask-coach", {
            detail: {
              question: `I'm working on the case "${title}".${task}${tried}${ask}`,
            },
          })
        );
        return;
      }
      if (target.closest(".ad-hint-card__close") || target.closest(".ad-hint-card__scrim")) {
        return closeHintCard();
      }
      const coachBtn = target.closest<HTMLButtonElement>(".ad-flag__coach");
      if (coachBtn) {
        const wrap = coachBtn.closest(".ad-mission");
        if (wrap) openCoachCard(wrap);
        return;
      }
      if (target.closest(".ad-coach-card__close") || target.closest(".ad-coach-card__scrim")) {
        return closeCoachCard();
      }
      const angleBtn = target.closest<HTMLButtonElement>(".ad-coach-card__opt");
      if (angleBtn) {
        const card = angleBtn.closest<HTMLElement>(".ad-coach-card");
        const angle = COACH_ANGLES.find((a) => a.key === angleBtn.dataset.angle);
        if (card && angle) {
          askCoach(angle.ask + coachContext(card).tail);
          closeCoachCard();
        }
        return;
      }
      const sendBtn = target.closest<HTMLButtonElement>(".ad-coach-card__send");
      if (sendBtn) {
        const card = sendBtn.closest<HTMLElement>(".ad-coach-card");
        const input = card?.querySelector<HTMLTextAreaElement>(".ad-coach-card__input");
        const own = input?.value.replace(/\s+/g, " ").trim() || "";
        if (card && own) {
          askCoach(own + coachContext(card).tail);
          closeCoachCard();
        } else {
          input?.focus();
        }
        return;
      }
      const hintBtn = target.closest<HTMLButtonElement>(".ad-hint__btn");
      if (hintBtn) return toggleHint(hintBtn);
      const copyBtn = target.closest<HTMLButtonElement>(".ad-code__copy, .ad-cmd__copy");
      if (copyBtn) return copyCode(copyBtn);
    };

    // Every keystroke in a challenge box is kept, so leaving the page never loses an answer.
    const onInput = (e: Event) => {
      const input = e.target instanceof HTMLInputElement && e.target.classList.contains("ad-guess__input") ? e.target : null;
      const id = input?.closest(".ad-mission[data-id]")?.getAttribute("data-id");
      if (input && id) updateSaved({ drafts: { [id]: input.value || null } });
    };

    // Reaching for the answer box is the earliest honest sign that a submit is
    // coming. One check now gives a lab that has stopped reporting a head start
    // on waking up, so the student does not spend that wait watching a spinner.
    // Once per mission: a gate that is already live needs nothing, and a dead
    // one is nudged by the check itself.
    const warmed = new Set<string>();
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.matches?.(".ad-guess__input")) return;
      const id = target.closest(".ad-mission")?.getAttribute("data-id") || "";
      if (!id || warmed.has(id)) return;
      warmed.add(id);
      void labGate(id);
    };

    // Enter in the answer field submits, same as clicking the button next
    // to it -- .click() still dispatches a real, bubbling click event, so
    // it's caught by the same delegated onClick above.
    const onKeydown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if ((e.key === "Enter" || e.key === " ") && target.matches(ZOOM_IMG)) {
        e.preventDefault();
        openZoom(target as HTMLImageElement);
        return;
      }
      if (e.key === "Escape" && openHintId) {
        e.preventDefault();
        closeHintCard();
        return;
      }
      if (e.key !== "Enter" || !target.matches(".ad-guess__input")) return;
      e.preventDefault();
      target.closest(".ad-guess")?.querySelector<HTMLButtonElement>(".ad-guess__submit")?.click();
    };

    // Gently fade lesson blocks up as they scroll into view. Only blocks that
    // start below the fold animate, so above-fold content never flashes and this
    // never fights the tab-entrance. Off entirely for reduced motion.
    const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const revealIO =
      reduceMotion || typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries, obs) => {
              for (const e of entries) {
                if (e.isIntersecting) {
                  e.target.classList.add("ax-reveal--in");
                  obs.unobserve(e.target);
                }
              }
            },
            { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
          );
    const wireReveal = (root: Element) => {
      if (!revealIO || root.getAttribute("data-reveal")) return;
      root.setAttribute("data-reveal", "1");
      const fold = window.innerHeight * 0.92;
      Array.from(root.children).forEach((el) => {
        if (el.getBoundingClientRect().top > fold) {
          el.classList.add("ax-reveal");
          revealIO.observe(el);
        }
      });
    };

    let frame = 0;
    const sync = () => {
      frame = 0;
      document.querySelectorAll<HTMLElement>(".ad-mission[data-id]:not([data-restored])").forEach(restoreMission);
      document.querySelectorAll(".academy-prose").forEach((root) => {
        wireCommandCopy(root);
        wireBlockCopy(root);
        wireZoom(root);
        wireGallery(root);
        wireReveal(root);
      });
      if (openHintId) {
        const live = missionById(openHintId);
        if (live) labelHintButton(live, true);
        else closeHintCard();
      }
      renderScore();
      updateProgress();
    };
    const observer = new MutationObserver(() => {
      if (!frame) frame = window.requestAnimationFrame(sync);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("input", onInput);
    document.addEventListener("focusin", onFocusIn);
    sync();

    // Results were replaced from the server: re-apply them to missions that
    // were already restored from the older local copy.
    const onResultsChanged = () => {
      document.querySelectorAll(".ad-mission[data-restored]").forEach((el) => el.removeAttribute("data-restored"));
      sync();
    };
    window.addEventListener(RESULTS_CHANGED_EVENT, onResultsChanged);
    // The account's saved boxes arrive after the page draws. Fill in any still empty.
    window.addEventListener(SAVED_LOADED_EVENT, onResultsChanged);

    return () => {
      observer.disconnect();
      revealIO?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(revealTimer);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeydown);
      document.removeEventListener("input", onInput);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener(RESULTS_CHANGED_EVENT, onResultsChanged);
      window.removeEventListener(SAVED_LOADED_EVENT, onResultsChanged);
      document.querySelector(".ad-hint-card")?.remove();
      document.querySelector(".ad-zoom")?.remove();
      document.querySelector(".ad-drawer-root")?.remove();
    };
  }, []);

  if (student === undefined) {
    return (
      <div className="academy-bg ax-boot" data-academy-theme={theme} role="status" aria-live="polite">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <span>Opening Range</span>
      </div>
    );
  }

  if (student === null) {
    return <AcademySignIn configured={Boolean(supabase)} />;
  }

  // Signed in but no class passcode yet: now ask for it. A student who arrived
  // from a join link is already unlocked and skips this.
  if (!unlocked && !DEV_PREVIEW) {
    return <UnlockForm />;
  }

  // Only a first-time student gets the step-by-step intake. Editing opens the goals panel.
  const asking = profile === null;

  return (
    <AcademyProgressProvider phases={phases}>
      <AcademyAccountProvider student={student}>
      <AcademyGoalsProvider value={{ profile: profile ?? null, editGoals: () => setEditingGoals(true) }}>
      <CoachProvider profile={profile ?? null}>
        <AskCoachBridge />
      <div className="academy-bg min-h-dvh" data-academy-theme={theme} data-rail={collapsed ? "closed" : "open"}>
        <header
          ref={headerRef}
          className={`sticky top-0 z-40 overflow-visible border-b bg-white transition-shadow ${
            scrolled ? "border-[var(--pvrx-border-light)] shadow-[0_1px_0_rgba(16,25,46,0.03),0_8px_24px_-16px_rgba(16,25,46,0.12)]" : "border-[var(--pvrx-border-light)]"
          }`}
        >
          <div className="flex items-center justify-between px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              {showSidebar && !asking && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--pvrx-border-light)] text-slate-600 transition hover:bg-slate-50 lg:hidden"
                  aria-label="Open course menu"
                  aria-expanded={sidebarOpen}
                  data-tour="menu"
                >
                  <Menu className="h-[18px] w-[18px]" />
                </button>
              )}
              {/* The SOC Center's mark and two-line title (see range-theme.css). */}
              <Link href="/range" className="ax-brand">
                {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG mark, nothing to optimize */}
                <img className="ax-brand__logo" src="/purvex-favicon.svg?v=3" alt="" width={36} height={36} />
                <span className="ax-brand__text">
                  <span className="ax-brand__kicker">{crumb.kicker}</span>
                  <span className="ax-brand__name">{crumb.name}</span>
                </span>
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <HostedLabButton />
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                title={theme === "dark" ? "Light mode" : "Dark mode"}
                data-tour="theme"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--pvrx-border-light)] bg-white text-slate-500 transition hover:border-[rgba(106,92,255,0.35)] hover:text-[#5546e0]"
              >
                {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
              </button>
              <Link
                href="/range"
                aria-label="Range home"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--pvrx-border-light)] bg-white text-slate-500 transition hover:border-[rgba(106,92,255,0.35)] hover:text-[#5546e0]"
              >
                <Home className="h-[18px] w-[18px]" />
              </Link>
              <AcademyProfileMenu onSignOut={handleSignOut} />
            </div>
          </div>
        </header>

        {profile === undefined ? (
          <div className="ax-boot ax-boot--inline" role="status" aria-live="polite">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            <span>Loading your progress</span>
          </div>
        ) : asking ? (
          <main className="px-4 py-8 sm:px-6 sm:py-12">
            <AcademyIntake initial={null} onSaved={goalsSaved} />
          </main>
        ) : (
        <div className="mx-auto flex max-w-7xl">
          {/* Desktop sidebar -- always mounted, width-animated to 0 rather
              than conditionally rendered, so going from the home page (no
              sidebar) into a phase reads as a slide-open instead of an
              instant layout jump. Same width transition the manual
              collapse toggle already uses, just driven by route too. */}
          <aside
            data-tour="menu-desktop"
            aria-hidden={!showSidebar}
            className={`hidden shrink-0 overflow-hidden bg-white transition-[width] duration-300 ease-[cubic-bezier(.16,1,.3,1)] lg:sticky lg:top-[var(--ax-chrome,69px)] lg:block lg:h-[calc(100vh-var(--ax-chrome,69px))] ${
              showSidebar ? "border-r border-[var(--pvrx-border-light)]" : "border-r-0"
            } ${!showSidebar ? "lg:w-0" : collapsed ? "lg:w-14" : "lg:w-[19rem]"}`}
          >
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-expanded={!collapsed}
              tabIndex={showSidebar ? 0 : -1}
              title={collapsed ? "Expand course menu" : "Collapse course menu"}
              className="flex h-11 w-full items-center justify-center border-b border-[var(--pvrx-border-light)] text-[var(--rd-ink-3)] transition hover:bg-slate-50 hover:text-[var(--rd-accent)]"
            >
              <ChevronLeft className={`h-4 w-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
            </button>
            <div className={`h-[calc(100%-45px)] transition-opacity duration-200 ${collapsed ? "pointer-events-none opacity-0" : "opacity-100"}`}>
              <AcademySidebar phases={phases} discord={discordOk} />
            </div>
          </aside>

          <main className={`min-w-0 flex-1 px-4 sm:px-6 lg:px-10 ${isHome ? "pt-5 pb-20" : "pt-6 pb-16"}`}>
            {/* A lesson is wider than the rest: it carries an "On this page"
                rail beside the reading column, and 4xl left no room for it. */}
            {/* Route changes run as a view transition: the page leaving lifts
                away fast and the next one rises in, while the header and the
                course menu stay put (see .ax-page-in / .ax-page-out). */}
            <ViewTransition key={pathname} enter="ax-page-in" exit="ax-page-out" default="none">
              <div className={`ax-page mx-auto ${isReadiness || isDrill || isLesson ? "max-w-6xl" : "max-w-4xl"}`}>
                {children}
              </div>
            </ViewTransition>
          </main>
        </div>
        )}
        {/* Mobile drawer */}
        {showSidebar && sidebarOpen && (
          <div className="ax-drawer fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Course menu">
            <div className="ax-drawer__scrim absolute inset-0 bg-slate-900/30" onClick={() => setSidebarOpen(false)} />
            <div className="ax-drawer__panel absolute left-0 top-0 h-full w-80 max-w-[85vw] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[var(--pvrx-border-light)] px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
                <span className="font-display text-sm font-semibold">Course menu</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Close course menu"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>
              <div className="ax-scroll h-[calc(100%-65px)] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
                <AcademySidebar phases={phases} discord={discordOk} onNavigate={() => setSidebarOpen(false)} />
              </div>
            </div>
          </div>
        )}
        {!asking && profile !== undefined && <PurvexCoach />}
        {!asking && profile !== undefined && <AcademyTour />}
        {!asking && profile !== undefined && <ProofPrompt />}
        {!asking && profile !== undefined && <ShareWinPrompt />}
        <HelpDialog email={student?.email ?? null} />
        {editingGoals && profile && (
          <GoalsPanel
            profile={profile}
            accountName={accountFirstName(student)}
            discord={discordOk}
            onClose={() => setEditingGoals(false)}
            onSaved={(next) => {
              if (studentId) saveCachedProfile(studentId, next);
              setProfile(next);
              setEditingGoals(false);
            }}
          />
        )}
        {hello && <AcademyWelcome student={student} callMe={profile?.callMe ?? null} onDone={() => setHello(false)} />}
        <LabSetupScreen />
      </div>
      </CoachProvider>
      </AcademyGoalsProvider>
      </AcademyAccountProvider>
    </AcademyProgressProvider>
  );
}
