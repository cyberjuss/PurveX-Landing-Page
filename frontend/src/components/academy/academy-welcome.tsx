"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { preferredFirstName, type AcademyStudent } from "./academy-account";
import { useMounted } from "@/lib/use-mounted";

const WELCOME_PENDING = "academy-welcome-pending";

export function markAcademyWelcome() {
  try {
    sessionStorage.setItem(WELCOME_PENDING, "1");
  } catch {}
}

export function takeAcademyWelcome() {
  try {
    if (sessionStorage.getItem(WELCOME_PENDING) !== "1") return false;
    sessionStorage.removeItem(WELCOME_PENDING);
    return true;
  } catch {
    return false;
  }
}

export function AcademyWelcome({
  student,
  callMe,
  onDone,
}: {
  student: AcademyStudent;
  /** What they asked to be called, so the splash agrees with the rest of
   *  the product rather than greeting them by the name they changed. */
  callMe?: string | null;
  onDone: () => void;
}) {
  const mounted = useMounted();
  const name = preferredFirstName(student, callMe ? { callMe } : null);

  useEffect(() => {
    const end = window.setTimeout(onDone, 3100);
    return () => window.clearTimeout(end);
  }, [onDone]);

  if (!mounted) return null;

  return createPortal(
    <div className="ax-hello" role="status" aria-live="polite">
      <div className="ax-hello__print" aria-hidden="true" />
      <div className="ax-hello__card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ax-hello__logo" src="/logo.png" alt="" width={52} height={52} />
        <p className="ax-hello__kicker">PurveX Range</p>
        <h2>{name ? `Welcome, ${name}` : "Welcome"}</h2>
        <p className="ax-hello__lead">The defense starts with you</p>
        {/* Fills while the portal opens behind it, so the wait reads as progress. */}
        <div className="ax-hello__bar" aria-hidden="true">
          <i />
        </div>
        <p className="ax-hello__status">Opening your desk</p>
      </div>
    </div>,
    document.body
  );
}
