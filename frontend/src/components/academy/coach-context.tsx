"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { StudentProfile } from "@/lib/academy-certs";
import { academyFetch, localDay, RESULTS_CHANGED_EVENT, RESULTS_UPDATED_EVENT } from "@/lib/academy-client";
import { DEFAULT_COACH_MODE, modeFromReport, type CoachMode, type CoachPlace } from "@/lib/academy-coach-mode";
import { COACH_SHOT_ASK, type CoachImage } from "@/lib/academy-coach-media";
import { loadResults } from "@/lib/academy-score";

export type FeedbackTag = "long" | "answer" | "wrong" | "lab" | "missed" | "vague";
export type TurnRating = { rating: "up" | "down"; tags: FeedbackTag[]; note: string | null };

export type CoachMessage = {
  role: "user" | "assistant";
  content: string;
  images?: CoachImage[];
  /** Assistant turns only: the sealed receipt that lets this reply be rated. */
  receipt?: string;
  /** Assistant turns only: how the student rated it, once they have. */
  rated?: TurnRating;
  /** Assistant turns only: follow-up questions the coach suggested for this reply. */
  followups?: string[];
};

type CoachState = {
  messages: CoachMessage[];
  busy: boolean;
  enabled: boolean;
  /** Coach exists and works, but this account is on Explore. Different from enabled:false, which means unconfigured. */
  locked: boolean;
  remaining: number | null;
  limit: number;
  bonus: number;
  error: string | null;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  mode: CoachMode;
  setMode: (mode: CoachMode) => void;
  // The lab or challenge tab on screen, so Coach can teach it Socratically.
  setPlace: (place: CoachPlace | null) => void;
  send: (text: string, images?: CoachImage[]) => void;
  clear: () => void;
  resetToday: () => Promise<void>;
  // Sends a question from anywhere in the Academy. It goes to the inline
  // coach panel when one is on the page, otherwise it opens the pop-up.
  ask: (text: string) => void;
  /** Thumbs a reply up or down. `i` is its index in `messages`. */
  rate: (i: number, rating: "up" | "down", detail?: { tags?: FeedbackTag[]; note?: string }) => void;
  registerInline: (el: HTMLElement | null) => void;
  // The intake answers, so a lab can phrase its objective for the student's role.
  profile: StudentProfile | null;
};

const CoachContext = createContext<CoachState | null>(null);

/** Where the student is inside a browser lab, read from the lab's own markup: the step, the card, and the task highlighted in the card. */
export function labSpot(): string | undefined {
  const lab = document.querySelector(".rt");
  if (!lab) return undefined;
  const text = (sel: string, attr?: string) => {
    const el = lab.querySelector(sel);
    return (attr ? el?.getAttribute(attr) : el?.textContent)?.replace(/\s+/g, " ").trim() || "";
  };
  const parts = [
    text(".rt-step[aria-current='step'] .rt-step__label") && `Step: ${text(".rt-step[aria-current='step'] .rt-step__label")}`,
    text(".rt-deck__dot.is-on", "aria-label") && `Card ${text(".rt-deck__dot.is-on", "aria-label")}`,
    text(".lk-guide > li[aria-current='step'] .lk-guide__body > b") && `Doing: ${text(".lk-guide > li[aria-current='step'] .lk-guide__body > b")}`,
    lab.querySelector(".rt-ticket.is-wrong") ? "Their last check on this card was wrong" : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ").slice(0, 200) : undefined;
}

/** For shared lab pieces that also render outside the Academy shell (previews, tests). */
export function useOptionalCoach() {
  return useContext(CoachContext);
}

/**
 * Lets something outside React ask the coach a question.
 *
 * The hint card is built from raw DOM by the shell, and the shell renders
 * CoachProvider rather than living inside it, so it cannot call ask()
 * itself. It fires an event; this is what hears it. Mounted inside the
 * provider, which is the only place ask() exists.
 */
export function AskCoachBridge() {
  const { ask } = useCoach();
  useEffect(() => {
    const onAsk = (e: Event) => {
      const question = (e as CustomEvent<{ question?: string }>).detail?.question;
      if (question) ask(question);
    };
    window.addEventListener("academy:ask-coach", onAsk);
    return () => window.removeEventListener("academy:ask-coach", onAsk);
  }, [ask]);
  return null;
}

export function useCoach() {
  const ctx = useContext(CoachContext);
  if (!ctx) throw new Error("useCoach must be used inside CoachProvider");
  return ctx;
}

/** The Coach when there is one, or null, for places that also render outside the academy shell. */
export function useCoachMaybe() {
  return useContext(CoachContext);
}

// profile: the intake answers. Sent along only as a fallback for the saved copy.
export function CoachProvider({ children, profile = null }: { children: React.ReactNode; profile?: StudentProfile | null }) {
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [locked, setLocked] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [limit, setLimit] = useState(25);
  const [bonus, setBonus] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setModeState] = useState<CoachMode>(DEFAULT_COACH_MODE);
  const inlineRef = useRef<HTMLElement | null>(null);
  const busyRef = useRef(false);
  const messagesRef = useRef<CoachMessage[]>([]);
  const pickedRef = useRef(false);
  const placeRef = useRef<CoachPlace | null>(null);
  const setPlace = useCallback((place: CoachPlace | null) => {
    placeRef.current = place;
  }, []);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const apply = () => {
      if (pickedRef.current) return;
      setModeState(modeFromReport(loadResults()));
    };
    apply();
    window.addEventListener(RESULTS_CHANGED_EVENT, apply);
    window.addEventListener(RESULTS_UPDATED_EVENT, apply);
    window.addEventListener("storage", apply);
    return () => {
      window.removeEventListener(RESULTS_CHANGED_EVENT, apply);
      window.removeEventListener(RESULTS_UPDATED_EVENT, apply);
      window.removeEventListener("storage", apply);
    };
  }, []);

  const setMode = useCallback((next: CoachMode) => {
    pickedRef.current = true;
    setModeState(next);
  }, []);

  // Load on mount and again each time the panel opens: a drill finished since then may have earned chats.
  useEffect(() => {
    academyFetch(`/academy/api/coach?day=${localDay()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setEnabled(data.enabled !== false);
        setLocked(data.locked === true);
        if (typeof data.limit === "number") setLimit(data.limit);
        if (typeof data.remaining === "number") setRemaining(Math.min(data.remaining, typeof data.limit === "number" ? data.limit : data.remaining));
        if (typeof data.bonus === "number") setBonus(data.bonus);
      })
      .catch(() => {});
  }, [modalOpen]);

  const send = useCallback(
    async (text: string, images?: CoachImage[]) => {
      const shots = images?.slice(0, 2) ?? [];
      const question = text.trim() || (shots.length ? COACH_SHOT_ASK : "");
      if (!question || busyRef.current) return;
      if (locked) return;
      if (remaining === 0) {
        setError(`All ${limit} coach questions used today · They reset tomorrow`);
        return;
      }
      busyRef.current = true;
      setBusy(true);
      setError(null);
      const history = messagesRef.current.map(({ role, content }) => ({ role, content }));
      const next = [...messagesRef.current, { role: "user" as const, content: question, images: shots.length ? shots : undefined }];
      setMessages(next);
      try {
        const res = await academyFetch("/academy/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: question,
            images: shots,
            history,
            results: loadResults(),
            profile,
            mode,
            place: placeRef.current?.lab ? { ...placeRef.current, at: labSpot() } : placeRef.current,
            day: localDay(),
          }),
          signal: AbortSignal.timeout(58_000),
        });
        const data = await res.json();
        if (typeof data.limit === "number") setLimit(data.limit);
        if (typeof data.remaining === "number") setRemaining(Math.min(data.remaining, typeof data.limit === "number" ? data.limit : data.remaining));
        if (typeof data.bonus === "number") setBonus(data.bonus);
        if (!res.ok || typeof data.reply !== "string" || !data.reply.trim()) {
          setError(typeof data.error === "string" && data.error ? data.error : "PurveX Coach is unavailable right now");
          return;
        }
        const followups = Array.isArray(data.followups)
          ? data.followups.filter((x: unknown): x is string => typeof x === "string" && x.trim().length > 0).slice(0, 4)
          : undefined;
        setMessages([
          ...next,
          {
            role: "assistant",
            content: data.reply,
            receipt: typeof data.receipt === "string" ? data.receipt : undefined,
            followups: followups && followups.length ? followups : undefined,
          },
        ]);
      } catch (err) {
        setError(err instanceof DOMException && err.name === "TimeoutError" ? "Coach took too long · Try again" : "Could not reach PurveX Coach");
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [remaining, limit, locked, mode, profile]
  );

  const ask = useCallback(
    (text: string) => {
      if (inlineRef.current) {
        inlineRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else {
        setModalOpen(true);
      }
      send(text);
    },
    [send]
  );

  // Marks the reply in the thread straight away and posts in the background.
  // A rating that fails to save is not worth an error in the student's face,
  // but it must not look saved either, so the mark is rolled back.
  const rate = useCallback((i: number, rating: "up" | "down", detail?: { tags?: FeedbackTag[]; note?: string }) => {
    const target = messagesRef.current[i];
    if (!target || target.role !== "assistant" || !target.receipt) return;
    const next: TurnRating = { rating, tags: detail?.tags ?? [], note: detail?.note?.trim() || null };
    const mark = (value: TurnRating | undefined) =>
      setMessages((prev) => prev.map((m, n) => (n === i ? { ...m, rated: value } : m)));
    const before = target.rated;
    mark(next);
    void academyFetch("/academy/api/coach/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receipt: target.receipt, turnId: `${target.receipt.slice(0, 32)}`, rating, tags: next.tags, note: next.note }),
    })
      .then((r) => {
        if (!r.ok) mark(before);
      })
      .catch(() => mark(before));
  }, []);

  const registerInline = useCallback((el: HTMLElement | null) => {
    inlineRef.current = el;
  }, []);

  const clear = useCallback(() => {
    if (busyRef.current) return;
    setMessages([]);
    setError(null);
  }, []);

  const resetToday = useCallback(async () => {
    const r = await academyFetch(`/academy/api/coach?reset=1&day=${localDay()}`);
    const data = r.ok ? await r.json() : null;
    if (typeof data?.limit === "number") setLimit(data.limit);
    if (typeof data?.remaining === "number") setRemaining(Math.min(data.remaining, typeof data.limit === "number" ? data.limit : data.remaining));
    setMessages([]);
    setError(null);
  }, []);

  return (
    <CoachContext.Provider
      value={{ messages, busy, enabled, locked, remaining, limit, bonus, error, modalOpen, setModalOpen, mode, setMode, setPlace, send, clear, resetToday, ask, rate, registerInline, profile }}
    >
      {children}
    </CoachContext.Provider>
  );
}
