"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, X, type LucideIcon } from "lucide-react";
import "./side-panel.css";

// One side panel for the portfolio editor's longer tools, so the page itself
// stays a short list of cards. Same geometry as Coach and Goals: under the
// header on desktop, a full-screen sheet on phones.

function readChrome() {
  const root = document.querySelector(".academy-bg");
  const header = root?.querySelector("header");
  return {
    theme: root?.getAttribute("data-academy-theme") === "dark" ? "dark" : "light",
    top: header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0,
  };
}

/**
 * The top of a panel: an icon, what the panel is, the numbers that matter and
 * one line on what to do. Every side panel opens with one, so they read alike.
 */
export function PanelHero({ icon: Icon, kicker, title, sub, stats = [] }: { icon: LucideIcon; kicker: string; title: string; sub: string; stats?: { value: ReactNode; label: string; tone?: "good" | "warn" }[] }) {
  return (
    <div className="sp-hero">
      <span className="sp-hero__icon" aria-hidden>
        <Icon className="h-6 w-6" />
      </span>
      <div className="sp-hero__text">
        <span className="sp-hero__kicker">{kicker}</span>
        <b className="sp-hero__title">{title}</b>
        <p>{sub}</p>
      </div>
      {stats.length > 0 && (
        <dl className="sp-hero__stats">
          {stats.map((s) => (
            <div key={s.label} className={s.tone ? `is-${s.tone}` : undefined}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** A short card that stands in for a section: icon, title, one line, and Open. */
export function PanelCard({ icon: Icon, title, sub, count, onOpen }: { icon: LucideIcon; title: string; sub: string; count?: number; onOpen: () => void }) {
  return (
    <div className="sp-card">
      <span className="sp-card__icon" aria-hidden>
        <Icon className="h-5 w-5" />
      </span>
      <div className="sp-card__text">
        <b>
          {title}
          {count !== undefined && <span className="sp-card__count">{count}</span>}
        </b>
        <small>{sub}</small>
      </div>
      <button type="button" className="pf-btn pf-btn--primary" onClick={onOpen} aria-label={`Open ${title}`}>
        Open <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

function Panel({ open, title, wide, onClose, children }: { open: boolean; title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  // Read once, when the panel first opens on the client.
  const [chrome] = useState(readChrome);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // Lock <html> only, as the Coach and Goals do, so the sticky header stays put.
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return createPortal(
    <div className="ad-drawer-root sp-root rd" data-academy-theme={chrome.theme} hidden={!open} style={{ ["--dr-top"]: `${chrome.top}px` } as CSSProperties}>
      <div className="ad-drawer__backdrop" onClick={onClose} />
      <aside className={`ad-drawer sp-panel${wide ? " sp-panel--wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="ad-drawer__head">
          <span className="ad-drawer__title">{title}</span>
          <button ref={closeRef} type="button" className="ad-drawer__close" aria-label="Close" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="ad-drawer__body sp-body">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}

/**
 * The panel itself. It mounts on first open and then stays, hidden while
 * closed, so whatever the student did inside it survives closing it.
 */
export function SidePanel(props: { open: boolean; title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  if (props.open && !mounted) setMounted(true);
  return mounted ? <Panel {...props} /> : null;
}
