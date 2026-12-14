"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Gauge, X } from "lucide-react";
import type { RoleId } from "@/lib/academy-certs";
import { CareerCheck } from "@/components/academy/career-check";

// The resume check lives in a side panel. A floating button keeps it one click
// away anywhere on the portfolio editor, and a short card in the page says
// what it is. The panel stays mounted once opened, so closing it to edit a
// bullet does not throw away the grade or the job list.

type Props = {
  role: RoleId | null;
  hasResume: boolean;
  /** Saves a PDF as the portfolio resume, the same as Your details does. */
  onSaveResume?: (file: File) => Promise<boolean>;
};

const noop = () => () => {};
const onClient = () => true;
const onServer = () => false;

function readChrome() {
  const root = document.querySelector(".academy-bg");
  const header = root?.querySelector("header");
  return {
    theme: root?.getAttribute("data-academy-theme") === "dark" ? "dark" : "light",
    top: header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0,
  };
}

export function CareerPanel({ role, hasResume, onSaveResume }: Props) {
  const [open, setOpen] = useState(false);
  // Mounted after the first open and kept, so the results survive a close.
  const [mounted, setMounted] = useState(false);
  const [chrome, setChrome] = useState<{ theme: string; top: number }>({ theme: "light", top: 0 });
  const closeRef = useRef<HTMLButtonElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  // document.body exists only after the first render in the browser.
  const ready = useSyncExternalStore(noop, onClient, onServer);

  function show() {
    setChrome(readChrome());
    setMounted(true);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    // Lock <html> only, as the Coach and Goals do, so the sticky header stays put.
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    setOpen(false);
    fabRef.current?.focus();
  }

  return (
    <>
      <div className="cc-launch">
        <span className="cc-launch__icon" aria-hidden>
          <Gauge className="h-5 w-5" />
        </span>
        <div className="cc-launch__text">
          <b>Resume check and job match</b>
          <small>Upload your resume, get a grade and fixes, then find fresh roles that fit</small>
        </div>
        <button type="button" className="pf-btn pf-btn--primary" onClick={show}>
          Open <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {/* On <body>, so no transformed ancestor in the editor can pull it off the corner. */}
      {ready &&
        createPortal(
          <button ref={fabRef} type="button" className={`cc-fab${open ? " is-hidden" : ""}`} onClick={show} aria-label="Open resume check and job match" title="Resume check and job match">
            <Gauge className="h-5 w-5" aria-hidden />
            <span className="cc-fab__label">Resume check</span>
          </button>,
          document.body,
        )}

      {mounted &&
        createPortal(
          <div className="ad-drawer-root cc-drawer-root rd" data-academy-theme={chrome.theme} hidden={!open} style={{ ["--dr-top"]: `${chrome.top}px` } as CSSProperties}>
            <div className="ad-drawer__backdrop" onClick={close} />
            <aside className="ad-drawer cc-drawer" role="dialog" aria-modal="true" aria-label="Resume check and job match">
              <div className="ad-drawer__head">
                <span className="ad-drawer__title">Resume check</span>
                <button ref={closeRef} type="button" className="ad-drawer__close" aria-label="Close" onClick={close}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="ad-drawer__body cc-drawer__body">
                <p className="cc-drawer__lede">Grade your resume the way recruiters screen it, fix what matters most, then find open roles that fit.</p>
                <CareerCheck role={role} hasResume={hasResume} onSaveResume={onSaveResume} />
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
