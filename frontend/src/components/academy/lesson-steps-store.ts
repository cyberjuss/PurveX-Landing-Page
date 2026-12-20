"use client";

import { useSyncExternalStore } from "react";

// The open week's steps, published by SectionTabs for the course rail, which
// lists them under the week the way the SOC Center lists cases under its
// phase. One rail instead of the lesson keeping a second one of its own.

export type LessonStep = { label: string; kind: "section" | "quiz" | "challenge" | "troubleshooting"; done: boolean };
export type LessonSteps = { href: string; steps: LessonStep[]; active: number; fill: number; go: (i: number) => void };

let state: LessonSteps | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function setLessonSteps(next: LessonSteps) {
  state = next;
  emit();
}

/** Clears only this page's steps: the next page may already have published its own. */
export function clearLessonSteps(href: string) {
  if (state?.href !== href) return;
  state = null;
  emit();
}

export function useLessonSteps(): LessonSteps | null {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => state,
    () => null
  );
}
