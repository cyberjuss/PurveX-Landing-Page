"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Flame, GripVertical, MessageCircle, RotateCcw } from "lucide-react";
import { useCoachMaybe } from "@/components/academy/coach-context";
import { confettiFrom } from "@/lib/confetti";
import { curlyQuotes } from "@/lib/typography";
import { dropLonePeriod } from "@/lib/lone-period";
import type { DeckActivity } from "@/lib/lesson-deck";

// Same shuffle on the server and in the browser, so the first paint matches
// and a refresh does not reshuffle the cards under the student's hand.
function seeded<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const MOVE_SLOP = 6;

// Pointer-driven drag, so it works with a mouse, a pen and a finger alike.
// Native HTML drag and drop does nothing on a phone. A press that barely
// moves counts as a click, which is how the keyboard and tap path works:
// pick a card, then pick where it goes.
function useDrag(
  onDrop: (id: string, x: number, y: number) => void,
  onHover?: (id: string, x: number, y: number) => void,
  /** Move the element with the pointer. Off for a list that reorders under it instead. */
  follow = true
) {
  const drag = useRef<{ id: string; el: HTMLElement; x: number; y: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const bind = (id: string) => ({
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      drag.current = { id, el: e.currentTarget, x: e.clientX, y: e.clientY, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < MOVE_SLOP) return;
      if (!d.moved) {
        d.moved = true;
        setDragging(id);
      }
      if (follow) d.el.style.transform = `translate(${dx}px, ${dy}px)`;
      onHover?.(id, e.clientX, e.clientY);
    },
    onPointerUp(e: React.PointerEvent<HTMLElement>) {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      d.el.style.transform = "";
      setDragging(null);
      if (d.moved) {
        // Keep the click that follows a real drag from also selecting the card.
        d.el.dataset.dragged = "1";
        onDrop(id, e.clientX, e.clientY);
      }
    },
    onPointerCancel() {
      if (drag.current) drag.current.el.style.transform = "";
      drag.current = null;
      setDragging(null);
    },
  });

  return { bind, dragging };
}

/** The slot under the pointer, found by a data attribute on it or an ancestor. */
function slotAt(x: number, y: number, attr: string): string | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const hit = (el as HTMLElement).closest?.(`[${attr}]`);
    if (hit) return hit.getAttribute(attr);
  }
  return null;
}

function SortActivity({ activity }: { activity: Extract<DeckActivity, { kind: "sort" }> }) {
  const cards = useMemo(
    () =>
      seeded(
        activity.buckets.flatMap((b, bi) => b.items.map((text, ii) => ({ id: `${bi}-${ii}`, text, bucket: bi }))),
        activity.prompt
      ),
    [activity]
  );
  const match = activity.layout === "match";
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [miss, setMiss] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [note, setNote] = useState("");
  const [lastWrong, setLastWrong] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const left = cards.filter((c) => placed[c.id] === undefined);
  const done = left.length === 0;

  function place(id: string, bucket: number) {
    const card = cards.find((c) => c.id === id);
    if (!card) return;
    setPicked(null);
    if (card.bucket === bucket) {
      const next = { ...placed, [id]: bucket };
      setPlaced(next);
      setStreak((n) => n + 1);
      setNote(match ? `Correct · That is ${card.text}` : `Correct · ${card.text} goes in ${activity.buckets[bucket].name}`);
      if (Object.keys(next).length === cards.length) window.setTimeout(() => confettiFrom(rootRef.current, 40), 120);
    } else {
      setMistakes((m) => m + 1);
      setStreak(0);
      setMiss(id);
      setLastWrong(match ? `"${card.text}" on the line "${activity.buckets[bucket].name}"` : `"${card.text}" in "${activity.buckets[bucket].name}"`);
      setNote(match ? `Not that one · ${card.text} belongs on another line` : `Not ${activity.buckets[bucket].name} · Try another`);
      window.setTimeout(() => setMiss((m) => (m === id ? null : m)), 450);
    }
  }

  const { bind, dragging } = useDrag(
    (id, x, y) => {
      setHover(null);
      const slot = slotAt(x, y, "data-bucket");
      if (slot !== null) place(id, Number(slot));
    },
    (_id, x, y) => {
      const slot = slotAt(x, y, "data-bucket");
      setHover(slot === null ? null : Number(slot));
    }
  );

  function reset() {
    setStreak(0);
    setPlaced({});
    setPicked(null);
    setMistakes(0);
    setNote("");
    setLastWrong(null);
  }

  return (
    <div className="lkd" ref={rootRef}>
      <p className="lkd__prompt">{curlyQuotes(dropLonePeriod(activity.prompt))}</p>
      <p className="lkd__how">
        {match ? "Drag each term onto the line it matches" : "Drag each card into a box"}
      </p>

      <div className={`lkd__pool${done ? " is-empty" : ""}`} aria-label="Cards to sort">
        {done ? (
          <span className="lkd__done">
            <Check className="h-4 w-4" /> {match ? "All matched" : "All sorted"}{mistakes ? `, ${mistakes} ${mistakes === 1 ? "miss" : "misses"} on the way` : " on the first try"}
          </span>
        ) : (
          left.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`lkd__card${picked === c.id ? " is-picked" : ""}${dragging === c.id ? " is-dragging" : ""}${miss === c.id ? " is-miss" : ""}`}
              aria-pressed={picked === c.id}
              {...bind(c.id)}
              onClick={(e) => {
                const el = e.currentTarget;
                if (el.dataset.dragged) {
                  delete el.dataset.dragged;
                  return;
                }
                setPicked(picked === c.id ? null : c.id);
              }}
            >
              <GripVertical className="lkd__grip" aria-hidden />
              {c.text}
            </button>
          ))
        )}
      </div>

      {match ? (
        // Match: one row per definition or scenario, with a slot for its term.
        <div className="lkd__rows">
          {activity.buckets.map((b, bi) => {
            const got = cards.find((c) => placed[c.id] === bi);
            return (
              <div
                key={b.name}
                data-bucket={bi}
                role="button"
                tabIndex={picked && !got ? 0 : -1}
                aria-label={got ? `${b.name}: ${got.text}` : picked ? `Match the card to: ${b.name}` : b.name}
                className={`lkd__row${hover === bi ? " is-over" : ""}${picked && !got ? " is-ready" : ""}${got ? " is-done" : ""}`}
                onClick={() => picked && !got && place(picked, bi)}
                onKeyDown={(e) => {
                  if (picked && !got && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    place(picked, bi);
                  }
                }}
              >
                <span className="lkd__rowtext">{b.name}</span>
                <span className="lkd__slot">
                  {got ? (
                    <span className="lkd__card lkd__card--in">
                      <Check className="h-3.5 w-3.5" aria-hidden />
                      {got.text}
                    </span>
                  ) : (
                    <span className="lkd__slotempty">Drop here</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
      <div className="lkd__buckets" style={{ ["--cols" as string]: activity.buckets.length === 4 ? 4 : Math.min(activity.buckets.length, 3) }}>
        {activity.buckets.map((b, bi) => (
          <div
            key={b.name}
            data-bucket={bi}
            role="button"
            tabIndex={picked ? 0 : -1}
            aria-label={picked ? `Put the card in ${b.name}` : b.name}
            className={`lkd__bucket${hover === bi ? " is-over" : ""}${picked ? " is-ready" : ""}`}
            onClick={() => picked && place(picked, bi)}
            onKeyDown={(e) => {
              if (picked && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                place(picked, bi);
              }
            }}
          >
            <span className="lkd__bucketname">{b.name}</span>
            <div className="lkd__placed">
              {cards
                .filter((c) => placed[c.id] === bi)
                .map((c) => (
                  <span key={c.id} className="lkd__card lkd__card--in">
                    <Check className="h-3.5 w-3.5" aria-hidden />
                    {c.text}
                  </span>
                ))}
            </div>
          </div>
        ))}
      </div>
      )}

      <div className="lkd__foot">
        <span className="lkd__note" aria-live="polite">
          {note}
        </span>
        <Streak count={streak} />
        {!done && <CoachNudge prompt={activity.prompt} wrong={lastWrong} />}
        {Object.keys(placed).length > 0 && (
          <button type="button" className="lkd__reset" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Start over
          </button>
        )}
      </div>
    </div>
  );
}

function OrderActivity({ activity }: { activity: Extract<DeckActivity, { kind: "order" }> }) {
  const start = useMemo(() => {
    const ids = activity.items.map((_, i) => i);
    const mixed = seeded(ids, activity.prompt);
    // Never hand over the answer: a shuffle that came out in order gets rotated.
    return mixed.every((v, i) => v === i) ? [...mixed.slice(1), mixed[0]] : mixed;
  }, [activity]);
  const [order, setOrder] = useState<number[]>(start);
  const [checked, setChecked] = useState(false);
  const [tries, setTries] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const right = order.every((v, i) => v === i);
  const solved = checked && right;

  function move(item: number, to: number) {
    setOrder((prev) => {
      const from = prev.indexOf(item);
      const clamped = Math.max(0, Math.min(prev.length - 1, to));
      if (from === clamped) return prev;
      const next = [...prev];
      next.splice(from, 1);
      next.splice(clamped, 0, item);
      return next;
    });
    setChecked(false);
  }

  const { bind, dragging } = useDrag(
    () => {},
    (id, x, y) => {
      const slot = slotAt(x, y, "data-slot");
      if (slot !== null) move(Number(id), Number(slot));
    },
    false
  );

  function check() {
    setChecked(true);
    setTries((t) => t + 1);
    if (right) window.setTimeout(() => confettiFrom(rootRef.current, 40), 120);
  }

  return (
    <div className="lkd" ref={rootRef}>
      <p className="lkd__prompt">{curlyQuotes(dropLonePeriod(activity.prompt))}</p>
      <p className="lkd__how">Drag the steps into order then check</p>
      <ol className="lkd__list">
        {order.map((item, pos) => {
          const state = checked ? (item === pos ? " is-right" : " is-wrong") : "";
          return (
            <li key={item} data-slot={pos} className={`lkd__step${state}${dragging === String(item) ? " is-dragging" : ""}`}>
              <span className="lkd__num">{pos + 1}</span>
              <span className="lkd__handle" {...bind(String(item))} aria-hidden>
                <GripVertical className="h-4 w-4" />
              </span>
              <span className="lkd__text">{activity.items[item]}</span>
              <span className="lkd__arrows">
                <button type="button" aria-label="Move up" disabled={pos === 0 || solved} onClick={() => move(item, pos - 1)}>
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  disabled={pos === order.length - 1 || solved}
                  onClick={() => move(item, pos + 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="lkd__foot">
        <span className="lkd__note" aria-live="polite">
          {solved
            ? tries === 1
              ? "In order on the first try"
              : "In order"
            : checked
              ? `${order.filter((v, i) => v === i).length} of ${order.length} in the right place. Move the red ones.`
              : ""}
        </span>
        {solved ? (
          <span className="lkd__done">
            <Check className="h-4 w-4" /> Done
          </span>
        ) : (
          <>
            {checked && !right && <CoachNudge prompt={activity.prompt} wrong="an order with some steps in the wrong place" />}
            <button type="button" className="rd-cta lkd__check" onClick={check}>
              Check order
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** A run of right answers, shown once it reaches three. */
export function Streak({ count }: { count: number }) {
  if (count < 3) return null;
  return (
    <span key={count} className="lkd__streak" aria-live="polite">
      <Flame className="h-4 w-4" aria-hidden /> {count} in a row
    </span>
  );
}

type Pt = { x: number; y: number };

// Connect the dots: concepts down the left, what they connect to down the
// right, shuffled. Drag a line from a concept's dot to its partner, or tap
// one and then the other. A right link stays drawn; a wrong one flashes red
// and fades, so the board ends up as a map of how the ideas join.
function ConnectActivity({ activity }: { activity: Extract<DeckActivity, { kind: "sort" }> }) {
  const terms = useMemo(() => seeded(activity.buckets.map((b, i) => ({ i, text: b.items[0] })), `${activity.prompt}:l`), [activity]);
  const defs = useMemo(() => seeded(activity.buckets.map((b, i) => ({ i, text: b.name })), `${activity.prompt}:r`), [activity]);
  const [links, setLinks] = useState<Set<number>>(() => new Set());
  const [picked, setPicked] = useState<number | null>(null);
  const [miss, setMiss] = useState<{ t: number; d: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [lastWrong, setLastWrong] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [drag, setDrag] = useState<{ t: number; at: Pt } | null>(null);
  const [geom, setGeom] = useState<{ l: Record<number, Pt>; r: Record<number, Pt> }>({ l: {}, r: {} });
  const boardRef = useRef<HTMLDivElement>(null);
  const done = links.size === activity.buckets.length;

  // Where each dot sits on the board, re-measured whenever the board resizes.
  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const measure = () => {
      const box = board.getBoundingClientRect();
      const at = (el: Element): Pt => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      };
      const l: Record<number, Pt> = {};
      const r: Record<number, Pt> = {};
      board.querySelectorAll("[data-ldot]").forEach((el) => (l[Number(el.getAttribute("data-ldot"))] = at(el)));
      board.querySelectorAll("[data-rdot]").forEach((el) => (r[Number(el.getAttribute("data-rdot"))] = at(el)));
      setGeom({ l, r });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(board);
    return () => ro.disconnect();
  }, [terms, defs]);

  function link(t: number, d: number) {
    setPicked(null);
    if (links.has(t)) return;
    if (t === d) {
      const next = new Set(links).add(t);
      setLinks(next);
      setStreak((s) => s + 1);
      if (next.size === activity.buckets.length) window.setTimeout(() => confettiFrom(boardRef.current, 50), 150);
    } else {
      setMistakes((m) => m + 1);
      setStreak(0);
      setMiss({ t, d });
      setLastWrong(`"${activity.buckets[t].items[0]}" to "${activity.buckets[d].name}"`);
      window.setTimeout(() => setMiss(null), 650);
    }
  }

  function onDown(t: number, e: React.PointerEvent<HTMLButtonElement>) {
    if (links.has(t) || e.button !== 0) return;
    const box = boardRef.current?.getBoundingClientRect();
    if (!box) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ t, at: { x: e.clientX - box.left, y: e.clientY - box.top } });
  }
  function onMove(e: React.PointerEvent) {
    if (!drag) return;
    const box = boardRef.current?.getBoundingClientRect();
    if (box) setDrag({ t: drag.t, at: { x: e.clientX - box.left, y: e.clientY - box.top } });
  }
  function onUp(t: number, e: React.PointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    const start = geom.l[t];
    const moved = start && Math.hypot(drag.at.x - start.x, drag.at.y - start.y) > 24;
    setDrag(null);
    if (!moved) {
      setPicked(picked === t ? null : t);
      return;
    }
    const target = slotAt(e.clientX, e.clientY, "data-def");
    if (target !== null) link(t, Number(target));
  }

  const curve = (a: Pt, b: Pt) => {
    const mid = (a.x + b.x) / 2;
    return `M${a.x} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`;
  };

  return (
    <div className="lkd">
      <p className="lkd__prompt">{curlyQuotes(dropLonePeriod(activity.prompt))}</p>
      <p className="lkd__how">Draw a line from each idea to what it connects to</p>
      <div className="lkn-board" ref={boardRef} onPointerMove={onMove}>
        <svg className="lkn-wires" aria-hidden>
          {[...links].map((i) =>
            geom.l[i] && geom.r[i] ? <path key={i} className="lkn-wire lkn-wire--ok" d={curve(geom.l[i], geom.r[i])} /> : null
          )}
          {miss && geom.l[miss.t] && geom.r[miss.d] && <path className="lkn-wire lkn-wire--bad" d={curve(geom.l[miss.t], geom.r[miss.d])} />}
          {drag && geom.l[drag.t] && <path className="lkn-wire lkn-wire--live" d={curve(geom.l[drag.t], drag.at)} />}
        </svg>
        <ul className="lkn-col">
          {terms.map(({ i, text }) => (
            <li key={i}>
              <button
                type="button"
                className={`lkn-node${picked === i ? " is-picked" : ""}${links.has(i) ? " is-linked" : ""}${miss?.t === i ? " is-miss" : ""}`}
                aria-pressed={picked === i}
                disabled={links.has(i)}
                onPointerDown={(e) => onDown(i, e)}
                onPointerUp={(e) => onUp(i, e)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setPicked(picked === i ? null : i);
                  }
                }}
              >
                <span>{text}</span>
                <i className="lkn-dot" data-ldot={i} />
              </button>
            </li>
          ))}
        </ul>
        <ul className="lkn-col lkn-col--r">
          {defs.map(({ i, text }) => {
            const linked = links.has(i);
            return (
              <li key={i}>
                <button
                  type="button"
                  data-def={i}
                  className={`lkn-node lkn-node--r${linked ? " is-linked" : ""}${miss?.d === i ? " is-miss" : ""}${picked !== null && !linked ? " is-ready" : ""}`}
                  disabled={linked}
                  onClick={() => picked !== null && link(picked, i)}
                >
                  <i className="lkn-dot" data-rdot={i} />
                  <span>{text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="lkd__foot">
        <span className="lkd__note" aria-live="polite">
          {done ? (
            <span className="lkd__done">
              <Check className="h-4 w-4" /> Every dot connected{mistakes ? `, ${mistakes} ${mistakes === 1 ? "miss" : "misses"} on the way` : " on the first try"}
            </span>
          ) : (
            `${links.size} of ${activity.buckets.length} connected`
          )}
        </span>
        <Streak count={streak} />
        {!done && <CoachNudge prompt={activity.prompt} wrong={lastWrong} />}
      </div>
    </div>
  );
}

/**
 * Shown once a student has placed something wrong. It hands Coach the
 * question and the mistake, and asks for a nudge rather than the answer, so
 * the student still does the thinking.
 */
function CoachNudge({ prompt, wrong }: { prompt: string; wrong: string | null }) {
  const coach = useCoachMaybe();
  if (!coach || !coach.enabled || !wrong) return null;
  return (
    <button
      type="button"
      className="lkd__coach"
      onClick={() =>
        coach.ask(
          `I'm working on a practice question in my lesson: "${prompt}". I got one wrong: I tried ${wrong}. Don't give me the answer. Give me a hint or ask me a question that helps me see why that doesn't fit, so I can work out the right one myself.`
        )
      }
    >
      <MessageCircle className="h-3.5 w-3.5" aria-hidden /> Ask Coach
    </button>
  );
}

// One question, a handful of answers. A check marks a wrong pick red, says
// why it does not fit and lets the student try again, because finding the
// right answer after a miss is what makes it stick. A predict asks before
// the lesson teaches the idea: the guess locks, nothing turns red, and the
// answer is shown as what the next slides explain. Guessing first, even
// wrongly, is what makes the explanation land.
function ChoiceActivity({ activity }: { activity: Extract<DeckActivity, { kind: "choice" }> }) {
  const options = useMemo(() => seeded(activity.options.map((o, i) => ({ ...o, i })), activity.prompt), [activity]);
  const [tried, setTried] = useState<number[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const predict = activity.mode === "predict";
  const last = tried.length ? activity.options[tried[tried.length - 1]] : null;
  const done = predict ? tried.length > 0 : Boolean(last?.correct);

  function pick(i: number) {
    if (done || tried.includes(i)) return;
    setTried((t) => [...t, i]);
    if (!predict && activity.options[i].correct && tried.length === 0) {
      window.setTimeout(() => confettiFrom(rootRef.current, 30), 120);
    }
  }

  const note = !last
    ? ""
    : predict
      ? last.correct
        ? ""
        : "Hold that thought · The next slides show why"
      : last.correct
        ? tried.length === 1
          ? "Right on the first try"
          : "That's the one"
        : "Not this one · Try another";

  return (
    <div className="lkd lkc" ref={rootRef}>
      <p className="lkd__prompt">{curlyQuotes(dropLonePeriod(activity.prompt))}</p>
      <p className="lkd__how">{predict ? "Make your best guess before you read on" : "Pick the best answer"}</p>
      <ul className="lkc__opts">
        {options.map((o, k) => {
          const picked = tried.includes(o.i);
          const state = !picked && !(done && o.correct)
            ? ""
            : o.correct
              ? " is-right"
              : predict
                ? " is-chosen"
                : " is-wrong";
          return (
            <li key={o.i}>
              <button
                type="button"
                className={`lkc__opt${state}`}
                onClick={() => pick(o.i)}
                aria-disabled={done || picked}
                aria-pressed={picked}
              >
                <span className="lkc__mark" aria-hidden>
                  {state === " is-right" ? <Check className="h-4 w-4" /> : state === " is-wrong" ? "✗" : String.fromCharCode(65 + k)}
                </span>
                <span className="lkc__label">
                  <span>{curlyQuotes(o.text)}</span>
                  {done && state === " is-right" ? (
                    <span className="lkc__tag">Correct</span>
                  ) : done && state === " is-chosen" ? (
                    <span className="lkc__tag">Your guess</span>
                  ) : state === " is-wrong" ? (
                    <span className="lkc__tag">Not it</span>
                  ) : null}
                </span>
              </button>
              {/* In predict mode the activity-level explanation below covers it,
                  so the per-option why is dropped to avoid saying it twice; in
                  check mode it stays as the "why that is wrong, try again" hint. */}
              {picked && o.why && !predict ? (
                <p className="lkc__why">{curlyQuotes(o.why)}</p>
              ) : null}
            </li>
          );
        })}
      </ul>
      {done && activity.why ? <p className="lkc__explain">{curlyQuotes(activity.why)}</p> : null}
      <div className="lkd__foot">
        <span className="lkd__note" aria-live="polite">{note}</span>
        {done ? (
          <span className="lkd__done">
            <Check className="h-4 w-4" /> {predict ? "Locked in" : "Done"}
          </span>
        ) : last && !predict ? (
          <CoachNudge prompt={activity.prompt} wrong={`"${last.text}"`} />
        ) : null}
      </div>
    </div>
  );
}

export function DragActivity({ activity }: { activity: DeckActivity }) {
  if (activity.kind === "choice") return <ChoiceActivity activity={activity} />;
  if (activity.kind === "order") return <OrderActivity activity={activity} />;
  return activity.layout === "connect" ? <ConnectActivity activity={activity} /> : <SortActivity activity={activity} />;
}
